// Check that a new inspection starts with the selected school and a fresh draft.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { useNavigate } from 'react-router'
import SchoolInspectionHistory from '../../../components/previousInspections/SchoolInspectionHistory.jsx'

jest.mock('react-router', () => ({ useNavigate: jest.fn() }))

// A new inspection must use the selected school, without an old visit or draft.
test('starts a fresh inspection for the selected program-assigned school', async () => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    const navigate = jest.fn()
    useNavigate.mockReturnValue(navigate)
    const school = {
        id: 'Shc3qNhrPAz',
        displayName: 'Albion LBS',
        districtName: 'Banjul',
        inspectionReady: true,
    }
    const onChangeSchool = jest.fn()
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    const render = (selectedSchool) =>
        root.render(
            <SchoolInspectionHistory
                school={selectedSchool}
                history={{ state: 'ready', events: [] }}
                onChangeSchool={onChangeSchool}
            />
        )
    try {
        await act(async () => render(school))
        const buttons = [...container.querySelectorAll('button')]
        await act(async () =>
            buttons
                .find((button) => button.textContent === 'New inspection')
                .click()
        )
        expect(navigate).toHaveBeenCalledWith(
            '/inspection/start?schoolId=Shc3qNhrPAz',
            { state: { school } }
        )
        await act(async () =>
            buttons
                .find((button) => button.textContent === 'Change school')
                .click()
        )
        expect(onChangeSchool).toHaveBeenCalledTimes(1)

        // Schools without confirmed program assignment must not start this flow.
        await act(async () => render({ ...school, inspectionReady: false }))
        expect(container.textContent).not.toContain('New inspection')
    } finally {
        await act(async () => root.unmount())
        container.remove()
    }
})
