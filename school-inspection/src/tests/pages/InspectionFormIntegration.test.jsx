// Check shared form navigation, draft values and the follow-up reference visit.
import { useDataEngine } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../api/config.js'
import { SECTIONS } from '../../api/fields.js'
import FollowUpPage from '../../pages/FollowUpPage.jsx'
import InspectionFormPage from '../../pages/InspectionFormPage.jsx'

// Resolve the existing aliases without replacing the validation or form controls.
jest.mock('@/api/fields', () => jest.requireActual('../../api/fields.js'), {
    virtual: true,
})
jest.mock(
    '@/utils/toNumber',
    () => jest.requireActual('../../utils/toNumber.js'),
    { virtual: true }
)
jest.mock('@dhis2/app-runtime', () => ({ useDataEngine: jest.fn() }))
jest.mock('react-router', () => ({
    useLocation: jest.fn(),
    useNavigate: jest.fn(),
    useSearchParams: jest.fn(),
}))
const school = {
    id: 'Shc3qNhrPAz',
    displayName: 'Albion LBS',
    inspectionReady: true,
}
const answers = Object.fromEntries(
    SECTIONS.flatMap(({ fields }) =>
        fields.flatMap((field) => [
            [field.id, field.type === 'number' ? '6' : 'true'],
            ...(field.conditionId ? [[field.conditionId, '3']] : []),
        ])
    )
)
const event = (id, date, extras = {}) => ({
    event: id,
    orgUnit: school.id,
    program: SCHOOL_INSPECTION_PROGRAM,
    programStage: SCHOOL_INSPECTION_STAGE,
    status: 'COMPLETED',
    occurredAt: date,
    dataValues: [
        { dataElement: 'I13NTyLrHBm', value: '8' },
        { dataElement: 'IVFiIObhvFO', value: '2' },
    ],
    notes: [{ value: 'Repair the toilets.' }],
    ...extras,
})
let root, container, query, navigate, state
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    jest.useFakeTimers('modern')
    jest.setSystemTime(new Date(2026, 10, 18, 12))
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    state = {
        school,
        inspectionType: 'routine',
        inspectionDraft: {
            schoolId: school.id,
            school,
            occurredAt: '2026-03-10',
            values: answers,
            observations: 'Existing notes',
            resourceValues: { books: '100' },
        },
    }
    query = jest.fn().mockResolvedValue({
        inspections: {
            events: [
                event('newer', '2026-09-15'),
                event('earlier', '2025-12-15'),
                event('active', '2026-03-01', { status: 'ACTIVE' }),
            ],
        },
    })
    navigate = jest.fn()
    useDataEngine.mockReturnValue({ query })
    useNavigate.mockReturnValue(navigate)
    useLocation.mockImplementation(() => ({ state }))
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
const button = (text) =>
    [...container.querySelectorAll('button')].find(
        (b) => b.textContent === text
    )
const render = async (ui) => act(async () => root.render(ui))

test('routine keeps observations, selected school and date without querying or submitting history', async () => {
    await render(<InspectionFormPage />)
    expect(query).not.toHaveBeenCalled()
    expect(button('Show previous answers')).toBeUndefined()
    expect(container.textContent).not.toContain('Last visit:')
    expect(container.querySelector('h1').textContent).toBe(
        'Routine inspection form'
    )
    expect(container.querySelector('textarea').value).toBe('Existing notes')
    await act(async () =>
        Simulate.change(container.querySelector('textarea'), {
            target: { value: 'New recommendations' },
        })
    )
    await act(async () => button('Continue to resource count').click())
    const [path, { state: next }] = navigate.mock.calls[0]
    expect(path).toBe(`/inspection/resource-count?schoolId=${school.id}`)
    expect(next.inspectionDraft).toMatchObject({
        schoolId: school.id,
        occurredAt: '2026-03-10',
        observations: 'New recommendations',
        resourceValues: { books: '100' },
        values: answers,
    })
    expect(button('Send inspection')).toBeUndefined()
})

test('follow-up shows the completed visit before the selected date, including conditions and recommendations', async () => {
    state.inspectionType = 'follow-up'
    await render(<FollowUpPage />)
    expect(container.querySelector('h1').textContent).toBe(
        'Follow-up inspection form'
    )
    expect(container.querySelector('[id="I13NTyLrHBm"]').textContent).toContain(
        'Previous inspection: 8 · Needs improvement'
    )
    expect(query.mock.calls[0][1].variables).toMatchObject({
        schoolId: school.id,
        day: '2026-03-11',
    })
    await act(async () => button('Continue to resource count').click())
    expect(navigate.mock.calls[0][1].state.inspectionDraft.inspectionType).toBe(
        'follow-up'
    )
    expect(navigate.mock.calls[0][1].state.inspectionType).toBe('follow-up')
})

test('follow-up cannot continue without a previous inspection', async () => {
    query.mockResolvedValue({ inspections: { events: [] } })
    await render(<FollowUpPage />)
    expect(button('Continue to resource count').disabled).toBe(true)
    await act(async () => button('Back to visit details').click())
    expect(navigate.mock.calls[0][1].state.inspectionDraft.observations).toBe(
        'Existing notes'
    )
})

test('follow-up cannot continue with an inspection older than six months', async () => {
    query.mockResolvedValue({
        inspections: { events: [event('old', '2025-01-01')] },
    })
    await render(<FollowUpPage />)
    expect(button('Continue to resource count').disabled).toBe(true)
    expect(container.textContent).toContain(
        'Follow-up is unavailable for this visit date'
    )
})

test('a failed history request remains visible and blocks follow-up continuation', async () => {
    query.mockRejectedValue(new Error('Unavailable'))
    await render(<FollowUpPage />)
    expect(container.textContent).toContain('Could not load the last visit')
    expect(button('Continue to resource count').disabled).toBe(true)
})
