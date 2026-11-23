// Check earlier improvements, saved confirmations and carrying an action into this visit.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import FollowUpImprovements from '../../../components/inspectionSetup/FollowUpImprovements.jsx'
import SavedInspectionReport from '../../../components/previousInspections/SavedInspectionReport.jsx'
import { useFollowUpImprovements } from '../../../hooks/useFollowUpImprovements.js'
import { carryForwardImprovement } from '../../../utils/inspectionReview/carryForwardImprovement.js'
import { createReportDetails } from '../../../utils/inspectionReview/inspectionReport.js'

const schoolId = 'Shc3qNhrPAz'
const sourceEventId = 'b1234567890'
const original = {
    schemaVersion: 1,
    eventId: sourceEventId,
    schoolId,
    inspectionType: 'routine',
    improvements: [
        {
            id: 1,
            description: 'Repair the doors',
            dueDate: '',
        },
        {
            id: 2,
            description: 'Check the toilets',
            dueDate: '',
        },
    ],
    approval: {
        approved: true,
        headTeacherName: 'A. Teacher',
        approvedAt: '2026-11-18T12:00:00Z',
    },
}
const inspection = {
    state: 'recorded',
    event: { event: sourceEventId, occurredAt: '2026-11-18' },
}
let root, container, snapshot
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
})
const Harness = (props) => {
    const followUp = useFollowUpImprovements({
        schoolId,
        inspection,
        visitDate: '2026-11-19',
        inspectionType: 'follow-up',
        ...props,
    })
    snapshot = followUp.review
    return (
        <FollowUpImprovements review={snapshot} onChange={followUp.onChange} />
    )
}
const render = (props = {}, response = original) =>
    act(async () => {
        root.render(
            <CustomDataProvider
                data={{
                    'dataStore/school-inspection-reports': (type, query) => {
                        expect(type).toBe('read')
                        if (query.id !== sourceEventId) {
                            throw new Error('Unknown report')
                        }
                        return typeof response === 'function'
                            ? response(type, query)
                            : response
                    },
                    [`dataStore/school-inspection-reports/${sourceEventId}`]:
                        response,
                }}
            >
                <Harness {...props} />
            </CustomDataProvider>
        )
    })

// After saving visit B, its carried action is available when starting visit C.
test('loads a carried improvement from the new report at the next follow-up', async () => {
    const review = {
        sourceEventId: 'a1234567890',
        sourceVisitDate: '2026-11-18',
        visitDate: '2026-11-19',
        items: [
            { id: 1, description: 'Repair the doors', confirmedDone: false },
        ],
    }
    const plan = carryForwardImprovement(
        { improvements: [], headTeacherName: 'A. Teacher' },
        review,
        1
    )
    const savedReport = {
        ...createReportDetails({
            schoolId,
            inspectionType: 'follow-up',
            occurredAt: review.visitDate,
            followUpReview: review,
            plan: {
                ...plan,
                approved: true,
                approvedAt: '2026-11-19T12:00:00Z',
            },
        }),
        eventId: sourceEventId,
    }
    await render(
        {
            inspection: {
                ...inspection,
                event: { event: sourceEventId, occurredAt: '2026-11-19' },
            },
            visitDate: '2026-11-20',
        },
        savedReport
    )
    expect(snapshot.items).toEqual([
        { id: 1, description: 'Repair the doors', confirmedDone: false },
    ])
    expect(container.querySelector('input[type="checkbox"]').checked).toBe(
        false
    )
    expect(savedReport.followUpReview.items[0].confirmedDone).toBe(false)
})

test('checks improvements locally and restores them when returning to the same visit', async () => {
    const originalCopy = JSON.stringify(original)
    await render()
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(2)
    await act(async () => container.querySelector('input').click())
    expect(snapshot.items.map((item) => item.confirmedDone)).toEqual([
        true,
        false,
    ])
    const saved = snapshot
    act(() => root.unmount())
    root = createRoot(container)
    await render({ initial: saved })
    expect(container.querySelector('input').checked).toBe(true)
    expect(JSON.stringify(original)).toBe(originalCopy)
})

test('keeps confirmations when the visit date changes, but never reuses another source report', async () => {
    await render()
    await act(async () => container.querySelector('input').click())
    await render({ visitDate: '2026-11-20' })
    expect(snapshot.items.map((item) => item.confirmedDone)).toEqual([
        true,
        false,
    ])
    expect(snapshot.visitDate).toBe('2026-11-20')
    await render({
        inspection: {
            ...inspection,
            event: { ...inspection.event, event: 'c1234567890' },
        },
    })
    expect(snapshot).toBeNull()
})

test.each([
    { inspectionType: 'routine' },
    { inspection: { state: 'none', event: null } },
    { inspection: { state: 'error' } },
])(
    'offers no checklist for routine or when the latest inspection is unavailable: %j',
    async (props) => {
        await render(props)
        expect(snapshot).toBeNull()
        expect(container.querySelector('input')).toBeNull()
    }
)

// The date-based loader supplies the reference; the checklist uses that same source.
test.each(['2026-11-18', '2026-11-19'])(
    'offers checkboxes for follow-up on %s, for the selected reference',
    async (visitDate) => {
        await render({ visitDate })
        expect(
            container.querySelectorAll('input[type="checkbox"]')
        ).toHaveLength(2)
        await act(async () => container.querySelector('input').click())
        expect(snapshot.sourceEventId).toBe(sourceEventId)
        expect(snapshot.sourceVisitDate).toBe('2026-11-18')
        expect(snapshot.visitDate).toBe(visitDate)
        expect(snapshot.items[0].confirmedDone).toBe(true)
    }
)

test('a missing report does not invent improvements or confirmations', async () => {
    await render({}, () => {
        throw Object.assign(new Error('Missing'), {
            details: { httpStatusCode: 404 },
        })
    })
    expect(snapshot).toBeNull()
})

test('saved reports show both statuses as read-only and retain the original agreed improvements', async () => {
    const followUpReview = {
        sourceEventId,
        sourceVisitDate: '2026-11-18',
        visitDate: '2026-11-19',
        items: [
            { id: 1, description: 'Repair the doors', confirmedDone: true },
            { id: 2, description: 'Check the toilets', confirmedDone: false },
        ],
    }
    await act(async () =>
        root.render(
            <SavedInspectionReport
                result={{
                    state: 'ready',
                    report: { ...original, improvements: [], followUpReview },
                }}
            />
        )
    )
    expect(container.textContent).toContain('Confirmed done')
    expect(container.textContent).toContain('Not confirmed')
    expect(container.querySelector('input')).toBeNull()
    await act(async () =>
        root.render(
            <SavedInspectionReport
                result={{ state: 'ready', report: original }}
            />
        )
    )
    expect(container.textContent).toContain('Repair the doors')
    expect(container.textContent).not.toContain('Confirmed done')
})
