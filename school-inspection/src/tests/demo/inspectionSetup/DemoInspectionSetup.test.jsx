import {
    useDataEngine,
    useDataMutation,
    useDataQuery,
} from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import DemoInspectionSetup from '../../../demo/inspectionSetup/DemoInspectionSetup.jsx'

jest.mock('@dhis2/app-runtime', () => ({
    ...jest.requireActual('@dhis2/app-runtime'),
    useDataEngine: jest.fn(() => {
        throw new Error('Demo must not use the API')
    }),
    useDataQuery: jest.fn(() => {
        throw new Error('Demo must not use the API')
    }),
    useDataMutation: jest.fn(() => {
        throw new Error('Demo must not save data')
    }),
}))

test('shows only the no-history school and reuses the compact routine setup without API calls', async () => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    const onBackToSchools = jest.fn()
    const button = (text) =>
        [...container.querySelectorAll('button')].find(
            (item) => item.textContent === text
        )
    try {
        await act(async () =>
            root.render(
                <DemoInspectionSetup onBackToSchools={onBackToSchools} />
            )
        )
        expect(container.querySelectorAll('li')).toHaveLength(1)
        expect(container.textContent).toContain(
            'Demo school — no recorded inspection'
        )
        expect(container.textContent).not.toContain('older inspection')
        await act(async () => button('Explore scenario').click())
        expect(container.textContent).toContain('Date of visit')
        expect(container.textContent).toContain('Routine inspection')
        expect(container.textContent).toContain(
            'There is no previous inspection, so a routine inspection is recommended.'
        )
        expect(button('Change')).toBeUndefined()
        expect(container.querySelector('[value="routine"]').checked).toBe(true)
        expect(container.querySelector('[value="follow-up"]').disabled).toBe(
            true
        )
        expect(container.querySelector('[type="checkbox"]')).toBeNull()
        expect(button('Send inspection')).toBeUndefined()
        const input = container.querySelector('[name="visitDate"]')
        expect(input.max).toBe(input.value)
        // A different valid date still cannot create history or allow follow-up.
        await act(async () => {
            Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                'value'
            ).set.call(input, '2020-01-01')
            input.dispatchEvent(new Event('change', { bubbles: true }))
        })
        expect(input.value).toBe('2020-01-01')
        expect(container.textContent).toContain(
            'a routine inspection is recommended.'
        )
        await act(async () => button('Back to school selection').click())
        expect(onBackToSchools).toHaveBeenCalledTimes(1)
        expect(useDataEngine).not.toHaveBeenCalled()
        expect(useDataQuery).not.toHaveBeenCalled()
        expect(useDataMutation).not.toHaveBeenCalled()
    } finally {
        act(() => root.unmount())
        container.remove()
    }
})
