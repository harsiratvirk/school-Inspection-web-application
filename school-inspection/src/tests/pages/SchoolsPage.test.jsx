import { useDataEngine, useDataQuery } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import { useNavigate } from 'react-router'
import SchoolsPage from '../../pages/SchoolsPage.jsx'

jest.mock('@dhis2/app-runtime', () => ({
    useDataEngine: jest.fn(),
    useDataQuery: jest.fn(),
}))
jest.mock('react-router', () => ({ useNavigate: jest.fn() }))
let container, root, query, navigate
const schoolId = 'Shc3qNhrPAz'
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    query = jest.fn().mockResolvedValue({ inspections: { events: [] } })
    navigate = jest.fn()
    useDataEngine.mockReturnValue({ query })
    useNavigate.mockReturnValue(navigate)
    useDataQuery.mockReturnValue({
        loading: false,
        data: {
            me: {
                organisationUnits: [
                    {
                        id: 'RlPlK44dtoo',
                        displayName: 'Banjul',
                        level: 3,
                        children: [
                            { id: schoolId, displayName: 'Albion LBS' },
                            {
                                id: 'RVonF1pqAyH',
                                displayName: 'Atta Awun Islamic LBS',
                            },
                            {
                                id: 'UHeYtNeR3CM',
                                displayName: 'Unassigned school',
                            },
                        ],
                    },
                ],
            },
            inspectionProgram: {
                organisationUnits: [{ id: schoolId }, { id: 'RVonF1pqAyH' }],
            },
        },
    })
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
    jest.clearAllMocks()
})
const button = (label) =>
    [...container.querySelectorAll('button')].find(
        (b) => b.textContent === label
    )
const clickTab = async (label) => act(async () => button(label).click())

test('keeps real-school search separate and resumes it after an offline demonstration', async () => {
    await act(async () => root.render(<SchoolsPage />))
    expect(container.textContent).toContain('2 schools')
    expect(container.textContent).not.toContain('Demo school —')
    expect(container.textContent).not.toContain('Unassigned school')
    await act(async () =>
        Simulate.change(container.querySelector('input'), {
            target: { value: 'Albion' },
        })
    )
    expect(container.textContent).toContain('1 school')
    const callsBeforeDemo = query.mock.calls.length
    await clickTab('Demo scenarios')
    const dataCallsAfterSwitch = useDataQuery.mock.calls.length
    expect(container.textContent).not.toContain('Albion LBS')
    await act(async () => button('Explore scenario').click())
    expect(container.textContent).toContain('Local demonstration')
    expect(query).toHaveBeenCalledTimes(callsBeforeDemo)
    expect(useDataQuery).toHaveBeenCalledTimes(dataCallsAfterSwitch)
    expect(navigate).not.toHaveBeenCalled()
    await clickTab('Inspection schools')
    expect(container.querySelector('input').value).toBe('Albion')
    expect(container.textContent).toContain('1 school')
    await act(async () => button('Select school').click())
    expect(navigate.mock.calls[0][0]).toBe(
        `/inspection/start?schoolId=${schoolId}`
    )
    expect(navigate.mock.calls[0][1].state.school.id).toBe(schoolId)
})

test('the local demonstration is available even when real school loading fails', async () => {
    useDataQuery.mockReturnValue({
        loading: false,
        error: new Error('offline'),
    })
    await act(async () => root.render(<SchoolsPage />))
    expect(container.textContent).toContain('Could not load schools')
    await clickTab('Demo scenarios')
    await act(async () => button('Explore scenario').click())
    expect(container.querySelector('input[type="date"]')).not.toBeNull()
    expect(query).not.toHaveBeenCalled()
})
