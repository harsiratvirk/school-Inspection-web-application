import { useDataQuery } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useSchoolInspections } from '../hooks/useSchoolInspections.js'
import SchoolsPage from './SchoolsPage.jsx'
import StartInspectionPage from './StartInspectionPage.jsx'

jest.mock('@dhis2/app-runtime', () => ({ useDataQuery: jest.fn() }))
jest.mock('react-router', () => ({
    useLocation: jest.fn(),
    useNavigate: jest.fn(),
    useSearchParams: jest.fn(),
}))
jest.mock('../hooks/useSchoolInspections.js', () => ({
    useSchoolInspections: jest.fn(),
}))
jest.mock('@dhis2/d2-i18n', () => ({
    language: 'en-GB',
    addResources: jest.fn(),
    t: (text, values = {}) =>
        text.replace(/{{(\w+)}}/g, (_, key) => values[key]),
}))
// Use real DHIS2 controls, without importing unrelated app-shell services.
jest.mock('@dhis2/ui', () => ({
    ...jest.requireActual('@dhis2-ui/button'),
    ...jest.requireActual('@dhis2-ui/card'),
    ...jest.requireActual('@dhis2-ui/tag'),
    ...jest.requireActual('@dhis2-ui/tab'),
    ...jest.requireActual('@dhis2-ui/input'),
    ...jest.requireActual('@dhis2-ui/select'),
    ...jest.requireActual('@dhis2-ui/loader'),
    ...jest.requireActual('@dhis2-ui/notice-box'),
    ...jest.requireActual('@dhis2-ui/pagination'),
    ...jest.requireActual('@dhis2-ui/radio'),
    ...jest.requireActual('@dhis2-ui/help'),
    ...jest.requireActual('@dhis2/ui-icons'),
}))

let container
let root
let navigate

beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    navigate = jest.fn()
    useNavigate.mockReturnValue(navigate)
    useSearchParams.mockReturnValue([new URLSearchParams('schoolId=one')])
    useLocation.mockReturnValue({ state: null })
    useSchoolInspections.mockReturnValue({ state: 'ready', events: [] })
    useDataQuery.mockReturnValue({
        loading: false,
        data: {
            me: {
                organisationUnits: [
                    {
                        id: 'district',
                        displayName: 'Banjul',
                        level: 3,
                        children: [
                            { id: 'one', displayName: 'Selected school' },
                            { id: 'two', displayName: 'Other school' },
                        ],
                    },
                ],
            },
            inspectionProgram: { organisationUnits: [{ id: 'one' }] },
        },
    })
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
})

afterEach(() => {
    act(() => root.unmount())
    container.remove()
    delete global.IS_REACT_ACT_ENVIRONMENT
})

const clickButton = (text) => {
    const button = [...container.querySelectorAll('button')].find(
        (button) => button.textContent === text
    )
    expect(button).toBeDefined()
    act(() => button.click())
}

const selectSchool = () => {
    act(() => root.render(<SchoolsPage />))
    clickButton('Start Inspection')
    const [path, options] = navigate.mock.calls[0]
    expect(path).toBe('/inspection/start?schoolId=one')
    expect(options.state.school.inspectionReady).toBe(true)
    useLocation.mockReturnValue(options)
    navigate.mockClear()
    act(() => root.render(<StartInspectionPage />))
}

test('preserves school-selection tabs and prevents starting from Other schools', () => {
    act(() => root.render(<SchoolsPage />))
    expect(container.querySelector('[role="tab"]').textContent).toBe(
        'Available for inspection'
    )
    expect(
        container.querySelector('[role="tab"]').getAttribute('aria-selected')
    ).toBe('true')
    clickButton('Other schools')
    expect(container.querySelector('.schools-page-list').textContent).toContain(
        'Other school'
    )
    expect(container.querySelector('.schools-page-list button')).toBeNull()
})

test('passes the school to setup and supports routine inspection without previous history', () => {
    selectSchool()
    expect(container.querySelector('h1').textContent).toBe('Selected school')
    expect(container.textContent).toContain('Banjul')
    expect(container.textContent).toContain('No recorded inspection')
    expect(container.querySelector('input[value="follow-up"]').disabled).toBe(
        true
    )
    expect(container.querySelector('input[type="date"]').readOnly).toBe(true)
    clickButton('Start routine inspection')
    expect(navigate).toHaveBeenCalledWith('/inspection/form?schoolId=one', {
        state: {
            school: expect.objectContaining({ id: 'one' }),
            inspectionType: 'routine',
        },
    })
})

test('allows follow-up for recorded history without applying a six-month restriction', () => {
    useSchoolInspections.mockReturnValue({
        state: 'ready',
        events: [
            {
                event: 'event1',
                orgUnit: 'one',
                status: 'COMPLETED',
                occurredAt: '2020-01-01',
            },
        ],
    })
    selectSchool()
    const followUp = container.querySelector('input[value="follow-up"]')
    expect(followUp.disabled).toBe(false)
    act(() => followUp.closest('label').click())
    clickButton('Start follow-up inspection')
    expect(navigate).toHaveBeenCalledWith(
        '/inspection/follow-up?schoolId=one',
        {
            state: {
                school: expect.objectContaining({ id: 'one' }),
                inspectionType: 'follow-up',
            },
        }
    )
})
