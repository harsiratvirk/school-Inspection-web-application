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
        'Follow-up requires a completed inspection within six months'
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
