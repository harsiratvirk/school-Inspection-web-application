import { useDataEngine, useDataMutation } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { SECTIONS } from '../../../api/fields.js'
import SubmitInspectionButton from '../../../components/form/SubmitInspectionButton.jsx'

jest.mock('@dhis2/app-runtime', () => ({
    ...jest.requireActual('@dhis2/app-runtime'),
    useDataEngine: jest.fn(),
    useDataMutation: jest.fn(),
}))

test('shows sending feedback and prevents another click while saving', async () => {
    const submit = jest.fn()
    useDataEngine.mockReturnValue({})
    const values = Object.fromEntries(
        SECTIONS.flatMap(({ fields }) =>
            fields.map((field) => [
                field.id,
                field.type === 'number' ? '0' : 'false',
            ])
        )
    )
    const container = document.createElement('div')
    const root = createRoot(container)
    const previousActEnvironment = global.IS_REACT_ACT_ENVIRONMENT
    global.IS_REACT_ACT_ENVIRONMENT = true
    const render = () =>
        root.render(
            <SubmitInspectionButton
                school={{ id: 'Shc3qNhrPAz', inspectionReady: true }}
                values={values}
                occurredAt="2025-01-15"
            />
        )
    try {
        useDataMutation.mockReturnValue([
            submit,
            { loading: true, error: null },
        ])
        await act(async () => render())
        expect(container.querySelector('button').disabled).toBe(true)
        expect(container.textContent).toContain('Sending inspection…')
        expect(
            container.querySelector('[role="status"]').textContent
        ).toContain('Keep this page open')
        await act(async () => container.querySelector('button').click())
        expect(submit).not.toHaveBeenCalled()

        // A failed request must remove the waiting message and allow another try.
        useDataMutation.mockReturnValue([
            submit,
            { loading: false, error: new Error('Connection lost') },
        ])
        await act(async () => render())
        expect(container.querySelector('[role="status"]').textContent).toBe('')
        expect(container.textContent).toContain('Connection lost')
        expect(container.querySelector('button').disabled).toBe(false)
    } finally {
        await act(async () => root.unmount())
        global.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment
        jest.clearAllMocks()
    }
})
