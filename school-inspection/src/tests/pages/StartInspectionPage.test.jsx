// Check visit dates, type selection and preserving the draft when returning.
import { useDataEngine } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../api/config.js'
import StartInspectionPage from '../../pages/StartInspectionPage.jsx'

jest.mock('@dhis2/app-runtime', () => ({ useDataEngine: jest.fn() }))
jest.mock('react-router', () => ({
    useLocation: jest.fn(),
    useNavigate: jest.fn(),
    useSearchParams: jest.fn(),
}))
const school = {
    id: 'Shc3qNhrPAz',
    displayName: 'Albion LBS',
    districtName: 'Banjul',
    inspectionReady: true,
}
const event = (id, occurredAt) => ({
    event: id,
    occurredAt,
    orgUnit: school.id,
    program: SCHOOL_INSPECTION_PROGRAM,
    programStage: SCHOOL_INSPECTION_STAGE,
    status: 'COMPLETED',
    dataValues: [],
})
let root, container, query, navigate
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    jest.useFakeTimers('modern')
    jest.setSystemTime(new Date(2026, 10, 17, 12))
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    query = jest.fn().mockResolvedValue({
        inspections: {
            events: [
                event('recent', '2026-09-15'),
                event('older', '2025-12-15'),
            ],
        },
    })
    navigate = jest.fn()
    useDataEngine.mockReturnValue({ query })
    useNavigate.mockReturnValue(navigate)
    useLocation.mockReturnValue({ state: { school } })
    useSearchParams.mockReturnValue([
        new URLSearchParams(`schoolId=${school.id}`),
    ])
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
    jest.useRealTimers()
    jest.clearAllMocks()
})
const render = async () => act(async () => root.render(<StartInspectionPage />))
const date = () => container.querySelector('input[type="date"]')
const followUp = () => container.querySelector('input[value="follow-up"]')
const start = () =>
    [...container.querySelectorAll('button')].find((b) =>
        b.textContent.startsWith('Start ')
    )

test('real setup still loads history and defaults to eligible follow-up', async () => {
    await render()
    expect(query).toHaveBeenCalled()
    expect(followUp().checked).toBe(true)
    expect(container.textContent).not.toContain('Previous recommendations')
    expect(query.mock.calls.every(([request]) => !request.report)).toBe(true)
    expect(date().value).toBe('2026-11-17')
    await act(async () => start().click())
    expect(navigate.mock.calls[0][0]).toBe(
        `/inspection/follow-up?schoolId=${school.id}`
    )
    expect(navigate.mock.calls[0][1].state.inspectionDraft.occurredAt).toBe(
        '2026-11-17'
    )
})

test('backdating still changes eligibility and preserves the draft answers', async () => {
    useLocation.mockReturnValue({
        state: {
            school,
            inspectionDraft: {
                schoolId: school.id,
                school,
                occurredAt: '2026-11-17',
                values: { count: '4' },
                resourceValues: { books: '10' },
            },
        },
    })
    await render()
    await act(async () =>
        Simulate.change(date(), { target: { value: '2026-07-15' } })
    )
    expect(container.querySelector('input[value="routine"]').checked).toBe(true)
    expect(container.textContent).toContain(
        'No completed inspection was found within six months'
    )
    expect(followUp().disabled).toBe(true)
    expect(container.textContent).not.toContain('does not follow')
    await act(async () => start().click())
    expect(navigate.mock.calls[0][0]).toBe(
        `/inspection/form?schoolId=${school.id}`
    )
    expect(navigate.mock.calls[0][1].state.inspectionDraft).toMatchObject({
        occurredAt: '2026-07-15',
        values: { count: '4' },
        resourceValues: { books: '10' },
    })
})

test('a fictional school cannot enter the real setup route or trigger an API request', async () => {
    const fictional = { id: 'demo-old-inspection', inspectionReady: true }
    useLocation.mockReturnValue({ state: { school: fictional } })
    useSearchParams.mockReturnValue([
        new URLSearchParams('schoolId=demo-old-inspection'),
    ])
    await render()
    expect(container.textContent).toContain('Select a school before starting')
    expect(query).not.toHaveBeenCalled()
    expect(start()).toBeUndefined()
})

// A new inspection (no draft yet) must not reuse numbers typed in an earlier resource count.
test('starting a new inspection clears the typed resource numbers, but going back does not', async () => {
    window.sessionStorage.setItem('resource-count-draft:a:2026-11-17', '{}')
    useLocation.mockReturnValue({
        state: {
            school,
            inspectionDraft: {
                schoolId: school.id,
                school,
                occurredAt: '2026-11-17',
                values: {},
            },
        },
    })
    await render()
    expect(
        window.sessionStorage.getItem('resource-count-draft:a:2026-11-17')
    ).not.toBeNull()
    act(() => root.unmount())
    root = createRoot(container)
    useLocation.mockReturnValue({ state: { school } })
    await render()
    expect(
        window.sessionStorage.getItem('resource-count-draft:a:2026-11-17')
    ).toBeNull()
})

// A recent follow-up must not introduce a waiting period or force Routine.
test('recent consecutive visits still recommend follow-up and allow Routine', async () => {
    query.mockResolvedValue({
        inspections: {
            events: [
                event('first', '2026-09-01'),
                event('second', '2026-10-01'),
            ],
        },
    })
    await render()
    expect(followUp().checked).toBe(true)
    await act(async () =>
        container.querySelector('input[value="routine"]').click()
    )
    expect(container.textContent).not.toContain(
        'does not follow the inspection cycle'
    )
    await act(async () => start().click())
    expect(navigate.mock.calls[0][0]).toBe(
        `/inspection/form?schoolId=${school.id}`
    )
    expect(
        navigate.mock.calls[0][1].state.inspectionDraft.referenceEventId
    ).toBe('second')
})

test('a school without completed visits starts Routine', async () => {
    query.mockResolvedValue({ inspections: { events: [] } })
    await render()
    expect(followUp().disabled).toBe(true)
    await act(async () => start().click())
    expect(navigate.mock.calls[0][0]).toBe(
        `/inspection/form?schoolId=${school.id}`
    )
})

// A seven-day warning helps avoid duplicate entries without blocking a new visit.
test.each([
    ['2026-11-17', true],
    ['2026-11-16', true],
    ['2026-11-10', true],
    ['2026-11-09', false],
])('recent-visit warning for %s is visible: %s', async (day, visible) => {
    query.mockResolvedValue({ inspections: { events: [event('recent', day)] } })
    await render()
    expect(
        container.textContent.includes('This school was already inspected on')
    ).toBe(visible)
    expect(start().disabled).toBe(false)
    if (visible) {
        const warning = container.querySelector(
            '[data-test="dhis2-uicore-noticebox"]'
        )
        expect(warning.textContent).toMatch(/You can (still )?continue/)
        expect(warning.textContent).toContain(
            day === '2026-11-17'
                ? 'Check whether this visit has already been recorded.'
                : 'Check whether this visit has already been recorded.'
        )
        expect(
            warning.compareDocumentPosition(date()) &
                Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy()
        const view = [...container.querySelectorAll('button')].find(
            (button) => button.textContent === 'View previous inspection'
        )
        await act(async () => view.click())
        expect(navigate).toHaveBeenCalledWith(
            `/previous-inspections?schoolId=${school.id}&eventId=recent`
        )
    }
    navigate.mockClear()
    await act(async () => start().click())
    expect(navigate.mock.calls[0][0]).toBe(
        `/inspection/follow-up?schoolId=${school.id}`
    )
})

test('the warning follows the selected visit date and is shown for Routine too', async () => {
    query.mockResolvedValue({
        inspections: { events: [event('recent', '2026-11-10')] },
    })
    await render()
    expect(container.textContent).toContain(
        'This school was already inspected on 10 Nov 2026.'
    )
    await act(async () =>
        container.querySelector('input[value="routine"]').click()
    )
    expect(container.textContent).toContain(
        'This school was already inspected on'
    )
    expect(start().disabled).toBe(false)
    await act(async () =>
        Simulate.change(date(), { target: { value: '2026-11-09' } })
    )
    expect(container.textContent).not.toContain(
        'This school was already inspected on'
    )
    await act(async () => Simulate.change(date(), { target: { value: '' } }))
    expect(container.textContent).not.toContain(
        'This school was already inspected on'
    )
})

test('the warning links to the newest matching completed inspection on the same date', async () => {
    query.mockResolvedValue({
        inspections: {
            events: [
                {
                    ...event('older', '2026-11-17'),
                    createdAt: '2026-11-17T08:00:00Z',
                },
                {
                    ...event('newer', '2026-11-17'),
                    createdAt: '2026-11-17T12:00:00Z',
                },
                { ...event('active', '2026-11-17'), status: 'ACTIVE' },
                {
                    ...event('other-school', '2026-11-17'),
                    orgUnit: 'AnotherSchool',
                },
            ],
        },
    })
    await render()
    const view = [...container.querySelectorAll('button')].find(
        (button) => button.textContent === 'View previous inspection'
    )
    await act(async () => view.click())
    expect(navigate).toHaveBeenCalledWith(
        `/previous-inspections?schoolId=${school.id}&eventId=newer`
    )
    expect(query).toHaveBeenCalledTimes(1)
})
