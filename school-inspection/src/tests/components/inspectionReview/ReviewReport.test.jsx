import React, { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import ReviewReport from '../../../components/inspectionReview/ReviewReport.jsx'

let container, root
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
const button = (text) =>
    [...container.querySelectorAll('button')].find(
        (item) => item.textContent === text
    )
const input = (name) => container.querySelector(`[name="${name}"]`)
const change = async (name, value) =>
    act(async () => Simulate.change(input(name), { target: { value } }))
const render = async (notes = [], followUpReview = null) => {
    const Report = () => {
        const [plan, setPlan] = useState({
            improvements: [
                { id: 1, description: '', responsible: '', dueDate: '' },
            ],
            headTeacherName: '',
            approved: false,
        })
        return (
            <ReviewReport
                notes={notes}
                plan={plan}
                onChange={setPlan}
                followUpReview={followUpReview}
            />
        )
    }
    await act(async () => root.render(<Report />))
}

// Comments come from the inspection, not from example text in the report.
test('shows inspection comments read-only and explains when no comments exist', async () => {
    await render([{ value: 'Repair the library.' }, { value: ' ' }])
    expect(container.textContent).toContain('Repair the library.')
    expect(
        [...container.querySelectorAll('textarea')].every(
            (item) => item.value === ''
        )
    ).toBe(true)
    await render()
    expect(container.textContent).toContain(
        'No comments were entered in the inspection form.'
    )
    expect(container.textContent).not.toContain('Repair the library.')
})

// Show progress only when the visit includes earlier actions, without adding editable checkboxes.
test('shows previous progress read-only and hides it when there are no earlier actions', async () => {
    await render()
    expect(container.textContent).not.toContain('Progress since last visit')
    await render([], {
        sourceEventId: 'previous',
        sourceVisitDate: '2026-11-19',
        items: [
            { id: 1, description: 'Repair the doors', confirmedDone: true },
            { id: 2, description: 'Check the toilets', confirmedDone: false },
        ],
    })
    expect(container.textContent).toContain('Progress since last visit')
    expect(container.textContent).toContain(
        'From the inspection on 2026-11-19.'
    )
    expect(container.textContent).toContain('Confirmed done')
    expect(container.textContent).toContain('Not confirmed')
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(1)
    expect(input('headTeacherApproved')).not.toBeNull()
})

// Adding and removing a row must keep the other improvement's details.
test('edits improvements, assigns a person, and removes only the selected row', async () => {
    await render()
    await change('improvement-1', 'Repair doors')
    await change('responsible-1', 'Head teacher')
    await act(async () => button('Add improvement').click())
    await change('improvement-2', 'Check toilets weekly')
    await change('responsible-2', 'Maintenance staff')
    await act(async () =>
        container
            .querySelector('button[aria-label="Remove improvement 1"]')
            .click()
    )
    expect(input('improvement-1')).toBeNull()
    expect(input('improvement-2').value).toBe('Check toilets weekly')
    expect(input('responsible-2').value).toBe('Maintenance staff')
})

// Changing an approved plan means the head teacher must check it again.
test('requires a name and resets approval when report details change', async () => {
    await render()
    expect(input('headTeacherApproved').disabled).toBe(true)
    await change('headTeacherName', 'A. Teacher')
    await act(async () => input('headTeacherApproved').click())
    expect(input('headTeacherApproved').checked).toBe(true)
    await change('improvement-1', 'Repair doors')
    expect(input('headTeacherApproved').checked).toBe(false)
    await act(async () => input('headTeacherApproved').click())
    await change('headTeacherName', 'Another teacher')
    expect(input('headTeacherApproved').checked).toBe(false)
    await change('headTeacherName', ' ')
    expect(input('headTeacherApproved').disabled).toBe(true)
})
