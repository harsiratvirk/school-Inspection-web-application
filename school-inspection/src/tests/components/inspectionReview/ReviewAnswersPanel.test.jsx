import React, { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import ReviewAnswersPanel from '../../../components/inspectionReview/ReviewAnswersPanel.jsx'

const current = { orgUnit: 'school', occurredAt: '2026-11-20', notes: [] }
const previous = { event: 'earlier', occurredAt: '2025-01-01' }
const comparisons = {
    groups: [
        {
            id: 'toilets',
            title: 'Water and sanitation',
            rows: [
                {
                    id: 'count',
                    label: 'Number of toilets',
                    type: 'number',
                    current: 2,
                    previous: 10,
                    needsCheck: true,
                },
            ],
        },
    ],
    showPreviousInspection: true,
    hasWarnings: true,
    censusState: 'ready',
}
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
        (node) => node.textContent === text
    )
const render = async (inspectionType, hasPrevious = true) => {
    const Panel = () => {
        const [checked, setChecked] = useState(false)
        return (
            <ReviewAnswersPanel
                current={current}
                previous={hasPrevious ? previous : null}
                historyState="ready"
                comparisons={{
                    ...comparisons,
                    showPreviousInspection: hasPrevious,
                }}
                resourceSkipped
                inspectionType={inspectionType}
                checkedAnswers={checked}
                onCheckedChange={setChecked}
            />
        )
    }
    await act(async () => root.render(<Panel />))
}

test('routine starts with current answers but keeps quality warnings and optional older comparisons', async () => {
    await render('routine')
    expect(container.textContent).not.toContain(
        'Previous inspection (2025-01-01)'
    )
    expect(container.textContent).toContain('Check large changes')
    expect(container.textContent).toContain('To double-check')
    await act(async () => button('Compare with previous inspection').click())
    expect(container.textContent).toContain('Previous inspection (2025-01-01)')
    expect(button('Hide previous answers').getAttribute('aria-expanded')).toBe(
        'true'
    )
    await act(async () =>
        container.querySelector('[name="reviewChecked"]').click()
    )
    await act(async () => button('Hide previous answers').click())
    expect(container.querySelector('[name="reviewChecked"]').checked).toBe(true)
    expect(container.textContent).toContain('Changes checked')
})

test('follow-up always shows the comparison without a hide control', async () => {
    await render('follow-up')
    expect(container.textContent).toContain('Previous inspection (2025-01-01)')
    expect(button('Hide previous answers')).toBeUndefined()
    expect(button('Compare with previous inspection')).toBeUndefined()
})

test('a first routine has no empty history control or column', async () => {
    await render('routine', false)
    expect(button('Compare with previous inspection')).toBeUndefined()
    expect(container.textContent).not.toContain('Previous inspection')
})
