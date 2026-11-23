// Check how routine and follow-up display earlier answers and review warnings.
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
const render = async (
    inspectionType,
    hasPrevious = true,
    reviewComparisons = comparisons
) => {
    const Panel = () => {
        const [checked, setChecked] = useState(false)
        return (
            <ReviewAnswersPanel
                current={current}
                previous={hasPrevious ? previous : null}
                historyState="ready"
                comparisons={{
                    ...reviewComparisons,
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
    expect(container.textContent).toContain('Answers to double-check')
    expect(container.textContent).toContain('Check this answer')
    await act(async () => button('Show previous answers').click())
    expect(container.textContent).toContain('Previous inspection (2025-01-01)')
    expect(button('Hide previous answers').getAttribute('aria-expanded')).toBe(
        'true'
    )
    await act(async () =>
        container.querySelector('[name="reviewChecked"]').click()
    )
    await act(async () => button('Hide previous answers').click())
    expect(container.querySelector('[name="reviewChecked"]').checked).toBe(true)
    expect(container.textContent).toContain('Answers checked')
})

test('follow-up always shows the comparison without a hide control', async () => {
    await render('follow-up')
    expect(container.textContent).toContain('Previous inspection (2025-01-01)')
    expect(button('Hide previous answers')).toBeUndefined()
    expect(button('Show previous answers')).toBeUndefined()
})

test('a first routine has no empty history control or column', async () => {
    await render('routine', false)
    expect(button('Show previous answers')).toBeUndefined()
    expect(container.textContent).not.toContain('Previous inspection')
})

test('availability and condition warnings use readable labels and the existing confirmation', async () => {
    await render('follow-up', true, {
        ...comparisons,
        groups: [
            {
                id: 'facilities',
                title: 'Facilities',
                rows: [
                    {
                        id: 'water',
                        label: 'Clean water',
                        type: 'yesno',
                        current: 'false',
                        previous: 'true',
                        needsCheck: true,
                    },
                    {
                        id: 'condition',
                        label: 'Toilet condition',
                        type: 'condition',
                        current: '1',
                        previous: '3',
                        needsCheck: true,
                    },
                ],
            },
        ],
    })
    expect(container.textContent).toContain(
        'Clean water changed from Yes to No'
    )
    expect(container.textContent).toContain(
        'Toilet condition changed from Good to Not good'
    )
    expect(container.textContent).toContain('2 answers to check')
    expect(container.textContent).toContain(
        'Please check that the following answers are correct:'
    )
    expect(container.querySelector('details ul').textContent).not.toContain(
        'Please check'
    )
    const warningValues = [
        ...container.querySelectorAll('details li strong'),
    ].map((node) => node.textContent)
    expect(warningValues).toEqual(['Yes', 'No', 'Good', 'Not good'])
    await act(async () =>
        container.querySelector('[name="reviewChecked"]').click()
    )
    expect(container.textContent).toContain('2 answers checked')
    expect(container.textContent).toContain('Answers checked')
})
