// Check that setup, follow-up and review use the same reference inspection.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../api/config.js'
import {
    loadInspectionSetupHistory,
    loadDraftInspectionReview,
    loadPreviousInspection,
    previousInspectionsQuery,
} from '../../api/loadInspectionReview.js'
import { usePreviousInspection } from '../../api/previousInspection.js'

const school = { id: 'Shc3qNhrPAz', inspectionReady: true }
const current = {
    orgUnit: school.id,
    program: SCHOOL_INSPECTION_PROGRAM,
    programStage: SCHOOL_INSPECTION_STAGE,
    occurredAt: '2026-11-19',
}
const visit = (event, occurredAt, { createdAt, value }) => ({
    ...current,
    event,
    occurredAt,
    createdAt,
    status: 'COMPLETED',
    dataValues: [{ dataElement: 'I13NTyLrHBm', value }],
})
const earlier = visit('z1234567890', '2026-11-18', {
    createdAt: '2026-11-19T16:00:00Z',
    value: '2',
})
const morning = visit('y1234567890', '2026-11-19', {
    createdAt: '2026-11-19T08:00:00Z',
    value: '10',
})
const latest = visit('a1234567890', '2026-11-19', {
    createdAt: '2026-11-19T12:00:00Z',
    value: '23',
})
const future = visit('x1234567890', '2026-11-20', {
    createdAt: '2026-11-19T13:00:00Z',
    value: '100',
})

test('reads every page and chooses the most recently registered same-day inspection', async () => {
    const engine = {
        query: jest
            .fn()
            .mockResolvedValueOnce({
                inspections: {
                    events: [earlier, morning],
                    pager: { pageCount: 2 },
                },
            })
            .mockResolvedValueOnce({
                inspections: {
                    events: [latest, future],
                    pager: { pageCount: 2 },
                },
            }),
    }
    const result = await loadInspectionSetupHistory(engine, current)
    expect(result.previous).toEqual(latest)
    expect(engine.query).toHaveBeenCalledTimes(2)
    expect(engine.query.mock.calls[0][1].variables.day).toBe('2026-11-20')
    expect(engine.query.mock.calls[1][1].variables.page).toBe(2)
    expect(
        previousInspectionsQuery.inspections.params({
            schoolId: school.id,
            day: '2026-11-20',
            page: 1,
        }).fields
    ).toContain('createdAt')
})

test('backdated visits exclude later visits and saved Review still excludes its current event', async () => {
    const events = [
        earlier,
        morning,
        latest,
        future,
        { ...latest, event: 'otherSchool', orgUnit: 'other' },
        { ...latest, event: 'active', status: 'ACTIVE' },
    ]
    const engine = {
        query: jest.fn().mockResolvedValue({ inspections: { events } }),
    }
    expect(
        (
            await loadInspectionSetupHistory(engine, {
                ...current,
                occurredAt: '2026-11-18',
            })
        ).previous
    ).toEqual(earlier)
    expect(
        await loadPreviousInspection(engine, {
            ...current,
            ...latest,
        })
    ).toEqual(morning)
})

// Use the real hook and SDK: these are the values FieldRow receives in Follow-up.
test('the form receives today’s saved answers instead of the older counts', async () => {
    jest.useFakeTimers('modern')
    jest.setSystemTime(new Date(2026, 10, 19, 14))
    global.IS_REACT_ACT_ENVIRONMENT = true
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    let result
    const FormReference = ({ day }) => {
        result = usePreviousInspection({
            school,
            visitDate: day,
            isFollowUp: true,
        })
        return <span>{result.previous?.values.I13NTyLrHBm}</span>
    }
    const query = jest
        .fn()
        .mockReturnValue({ events: [morning, earlier, latest, future] })
    const render = (day) =>
        act(async () =>
            root.render(
                <CustomDataProvider data={{ 'tracker/events': query }}>
                    <FormReference day={day} />
                </CustomDataProvider>
            )
        )
    try {
        await render('2026-11-19')
        expect(container.textContent).toBe('23')
        expect(result.followUpPossible).toBe(true)
        expect(result.previous.date).toBe('2026-11-19')
        await render('2026-11-18')
        expect(container.textContent).toBe('2')
        expect(result.previous.date).toBe('2026-11-18')
    } finally {
        act(() => root.unmount())
        container.remove()
        jest.useRealTimers()
    }
})

// Review must not choose a new source if another inspection was saved while filling in the form.
test('draft Review reads the pinned source and keeps a known empty history empty', async () => {
    const draft = {
        schoolId: school.id,
        school: { ...school, districtName: 'Banjul' },
        occurredAt: '2026-11-19',
        values: { I13NTyLrHBm: '30' },
        referenceEventId: morning.event,
    }
    const engine = {
        query: jest.fn().mockResolvedValue({ inspection: morning }),
    }
    const result = await loadDraftInspectionReview(engine, draft)
    expect(result.previous).toEqual(morning)
    expect(result.historyState).toBe('ready')
    expect(engine.query).toHaveBeenCalledTimes(1)
    expect(engine.query.mock.calls[0][1].variables.eventId).toBe(morning.event)
    engine.query.mockClear()
    const empty = await loadDraftInspectionReview(engine, {
        ...draft,
        referenceEventId: null,
    })
    expect(empty.previous).toBeNull()
    expect(empty.historyState).toBe('ready')
    expect(engine.query).not.toHaveBeenCalled()
})

test('Review shows unavailable history instead of substituting another pinned visit', async () => {
    const engine = {
        query: jest.fn().mockRejectedValue(new Error('Missing source')),
    }
    const result = await loadDraftInspectionReview(engine, {
        schoolId: school.id,
        school,
        occurredAt: '2026-11-19',
        values: {},
        referenceEventId: latest.event,
    })
    expect(result.historyState).toBe('error')
    expect(result.previous).toBeNull()
    expect(engine.query).toHaveBeenCalledTimes(1)
})

// Six months limits Follow-up, not how far back Routine can compare answers.
test('Routine Review can still compare an inspection older than six months', async () => {
    const oldVisit = visit('z1234567890', '2025-01-10', {
        createdAt: '2025-01-10T12:00:00Z',
        value: '8',
    })
    const engine = {
        query: jest.fn().mockResolvedValue({ inspection: oldVisit }),
    }
    const result = await loadDraftInspectionReview(engine, {
        schoolId: school.id,
        school,
        occurredAt: '2026-11-19',
        inspectionType: 'routine',
        values: { I13NTyLrHBm: '10' },
        referenceEventId: oldVisit.event,
    })
    expect(result.previous).toEqual(oldVisit)
    expect(result.historyState).toBe('ready')
})
