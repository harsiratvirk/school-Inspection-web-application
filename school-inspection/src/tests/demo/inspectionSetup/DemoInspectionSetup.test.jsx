// Check the local first-inspection flow without reading or saving DHIS2 data.
import {
    useDataEngine,
    useDataMutation,
    useDataQuery,
} from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import { SECTIONS } from '../../../api/fields.js'
import DemoInspectionSetup from '../../../demo/inspectionSetup/DemoInspectionSetup.jsx'

// Use the actual form modules behind the app's Vite aliases.
jest.mock('@/api/fields', () => jest.requireActual('../../../api/fields.js'), {
    virtual: true,
})
jest.mock(
    '@/utils/toNumber',
    () => jest.requireActual('../../../utils/toNumber.js'),
    { virtual: true }
)

jest.mock('../../../components/charts/Chart.jsx', () => () => (
    <div>Condition chart</div>
))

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
    const originalScroll = Element.prototype.scrollIntoView
    const scrollIntoView = jest.fn()
    Element.prototype.scrollIntoView = scrollIntoView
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
        await act(async () => button('Try demo').click())
        expect(container.textContent).toContain('Date of visit')
        expect(container.textContent).toContain('Routine inspection')
        expect(container.textContent).toMatch(/first recorded inspection/i)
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
        expect(container.textContent).toMatch(/first recorded inspection/i)
        // Empty forms use the real validator and cannot reach Review.
        scrollIntoView.mockClear()
        await act(async () => button('Start routine inspection').click())
        expect(scrollIntoView).toHaveBeenCalledTimes(1)
        expect(scrollIntoView).toHaveBeenLastCalledWith({
            block: 'start',
            behavior: 'instant',
        })
        scrollIntoView.mockClear()
        await act(async () => button('Continue to review').click())
        expect(container.textContent).toContain(
            'Check the answers before continuing.'
        )
        expect(button('Continue to results')).toBeUndefined()
        for (const field of SECTIONS.flatMap((section) => section.fields)) {
            if (field.type === 'number') {
                const value =
                    field.id === 'ya5SyA5hej4'
                        ? '4'
                        : field.id === 'XIgpDhDC4Ol'
                          ? '3'
                          : '0'
                await act(async () =>
                    Simulate.change(
                        container.querySelector(`[name="${field.id}"]`),
                        { target: { value } }
                    )
                )
            } else {
                await act(async () =>
                    container
                        .querySelector(`[name="${field.id}"][value="false"]`)
                        .click()
                )
            }
        }
        const notes = container.querySelector('textarea')
        await act(async () =>
            Simulate.change(notes, { target: { value: 'Demo observations' } })
        )
        expect(scrollIntoView).not.toHaveBeenCalled()
        await act(async () => button('Continue to review').click())
        expect(scrollIntoView).toHaveBeenCalled()
        scrollIntoView.mockClear()
        expect(container.textContent).toContain('Review inspection answers')
        expect(container.textContent).toContain('Demo observations')
        const classroomRow = [...container.querySelectorAll('th')]
            .find((cell) => cell.textContent === 'Number of classrooms')
            .closest('tr')
        expect(classroomRow.querySelector('strong').textContent).toBe('4')
        expect(container.textContent).toContain('2020-01-01')
        expect(container.textContent).not.toContain('Show previous answers')
        expect(
            [...container.querySelectorAll('th')].some((cell) =>
                cell.textContent.includes('Previous inspection')
            )
        ).toBe(false)
        expect(button('Continue to results').disabled).toBe(true)
        await act(async () =>
            container.querySelector('[name="reviewChecked"]').click()
        )
        expect(scrollIntoView).not.toHaveBeenCalled()
        await act(async () => button('Continue to results').click())
        expect(scrollIntoView).toHaveBeenCalledTimes(1)
        scrollIntoView.mockClear()
        expect(container.textContent).toContain('Agreed improvements')
        const progress = [...container.querySelectorAll('button')].find(
            (item) => item.textContent === 'Progress over time'
        )
        await act(async () => progress.click())
        expect(container.textContent).toContain(
            'This is the first inspection. Future visits can be compared with these results.'
        )
        expect(container.textContent).not.toContain('Condition chart')
        expect(button('Send inspection')).toBeUndefined()
        // Going back keeps the typed answers, but changes require a fresh review.
        await act(async () => button('Back to check answers').click())
        expect(scrollIntoView).toHaveBeenCalledTimes(1)
        scrollIntoView.mockClear()
        await act(async () => button('Back to inspection form').click())
        expect(scrollIntoView).toHaveBeenCalledTimes(1)
        expect(container.querySelector('[name="ya5SyA5hej4"]').value).toBe('4')
        expect(container.querySelector('textarea').value).toBe(
            'Demo observations'
        )
        await act(async () => button('Back to visit details').click())
        await act(async () => button('Back to school selection').click())
        expect(onBackToSchools).toHaveBeenCalledTimes(1)
        expect(useDataEngine).not.toHaveBeenCalled()
        expect(useDataQuery).not.toHaveBeenCalled()
        expect(useDataMutation).not.toHaveBeenCalled()
    } finally {
        act(() => root.unmount())
        container.remove()
        if (originalScroll) {
            Element.prototype.scrollIntoView = originalScroll
        } else {
            delete Element.prototype.scrollIntoView
        }
    }
})
