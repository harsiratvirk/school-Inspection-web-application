// Check improvement entry, approval and the difference between routine and follow-up.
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
    jest.useRealTimers()
})
const button = (text) =>
    [...container.querySelectorAll('button')].find(
        (item) => item.textContent === text
    )
const input = (name) => container.querySelector(`[name="${name}"]`)
const change = async (name, value) =>
    act(async () => Simulate.change(input(name), { target: { value } }))
const render = async (followUpReview = null, inspectionType = 'follow-up') => {
    const Report = () => {
        const [plan, setPlan] = useState({
            improvements: [{ id: 1, description: '', dueDate: '' }],
            headTeacherName: '',
            approved: false,
        })
        return (
            <ReviewReport
                plan={plan}
                onChange={setPlan}
                followUpReview={followUpReview}
                inspectionType={inspectionType}
            />
        )
    }
    await act(async () => root.render(<Report />))
}

// Routine creates a new plan, even if earlier Follow-up data remains in memory.
test('routine offers new improvements without earlier actions or carry-forward controls', async () => {
    await render(
        {
            sourceEventId: 'previous',
            sourceVisitDate: '2026-11-19',
            items: [{ id: 1, description: 'Old action', confirmedDone: false }],
        },
        'routine'
    )
    expect(container.textContent).not.toContain(
        'Progress on previous improvements'
    )
    expect(container.textContent).not.toContain('Old action')
    expect(button('Keep for next visit')).toBeUndefined()
    expect(container.querySelector('details')).toBeNull()
    await change('improvement-1', 'Repair doors')
    expect(input('improvement-1').value).toBe('Repair doors')
    expect(button('Add improvement')).toBeDefined()
    expect(input('headTeacherApproved')).not.toBeNull()
})

// Show progress only when the visit includes earlier actions, without adding editable checkboxes.
test('shows previous progress read-only and hides it when there are no earlier actions', async () => {
    await render()
    expect(container.textContent).not.toContain(
        'Progress on previous improvements'
    )
    await render({
        sourceEventId: 'previous',
        sourceVisitDate: '2026-11-19',
        items: [
            { id: 1, description: 'Repair the doors', confirmedDone: true },
            { id: 2, description: 'Check the toilets', confirmedDone: false },
        ],
    })
    expect(container.textContent).toContain('Progress on previous improvements')
    expect(container.textContent).toContain(
        'From the inspection on 19 Nov 2026'
    )
    expect(container.textContent).toContain('Confirmed done')
    expect(container.textContent).toContain('Not confirmed')
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(1)
    expect(input('headTeacherApproved')).not.toBeNull()
})

// Adding and removing a row must keep the other improvement's details.
test('edits improvements and removes only the selected row', async () => {
    await render()
    await change('improvement-1', 'Repair doors')
    await act(async () => button('Add improvement').click())
    await change('improvement-2', 'Check toilets weekly')
    await act(async () =>
        container
            .querySelector('button[aria-label="Remove improvement 1"]')
            .click()
    )
    expect(input('improvement-1')).toBeNull()
    expect(input('improvement-2').value).toBe('Check toilets weekly')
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

// Only unfinished actions can be copied, and the changed plan needs approval again.
test('keeps an unfinished improvement for the next visit with clear feedback', async () => {
    jest.useFakeTimers()
    await render({
        sourceEventId: 'a1234567890',
        sourceVisitDate: '2026-11-18',
        visitDate: '2026-11-19',
        items: [
            { id: 1, description: 'Repair doors', confirmedDone: false },
            { id: 2, description: 'Check toilets', confirmedDone: true },
        ],
    })
    expect(
        [...container.querySelectorAll('button')].filter(
            (item) => item.textContent === 'Keep for next visit'
        )
    ).toHaveLength(1)
    const hint = 'Select “Keep for next visit”'
    expect(container.textContent).toContain(hint)
    await change('headTeacherName', 'A. Teacher')
    await act(async () => input('headTeacherApproved').click())
    await act(async () => button('Keep for next visit').click())
    expect(container.textContent).not.toContain(hint)
    expect(input('improvement-1').value).toBe('Repair doors')
    expect(input('headTeacherApproved').checked).toBe(false)
    expect(button('Keep for next visit')).toBeUndefined()
    expect(button('Added to this visit’s improvements')).toBeUndefined()
    expect(document.body.textContent).toContain(
        'Added to this visit’s improvements'
    )
    await act(async () => jest.advanceTimersByTime(5000))
    expect(document.body.textContent).not.toContain(
        'Added to this visit’s improvements'
    )
    await change('improvement-1', 'Repair two doors')
    expect(button('Keep for next visit')).toBeUndefined()
    await act(async () =>
        container
            .querySelector('button[aria-label="Remove improvement 1"]')
            .click()
    )
    expect(button('Keep for next visit').disabled).toBe(false)
    await act(async () => button('Keep for next visit').click())
    expect(input('improvement-1').value).toBe('Repair doors')
    expect(button('Keep for next visit')).toBeUndefined()
    expect(document.body.textContent).toContain(
        'Added to this visit’s improvements'
    )
})
