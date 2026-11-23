// Check the follow-up deadline shown on each school card.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import SchoolCard from '../../../components/inspectionSetup/SchoolCard.jsx'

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
const render = (inspection) => {
    act(() =>
        root.render(
            <SchoolCard
                school={{
                    id: 'school',
                    displayName: 'School',
                    districtName: 'District',
                    inspectionReady: true,
                    inspection,
                }}
            />
        )
    )
    return container.textContent
}

test('follow-up tag shows the inclusive deadline, including month-end clamping', () => {
    expect(
        render({
            state: 'recorded',
            date: '2026-08-31',
            followUpPossible: true,
        })
    ).toContain('Follow-up available until 28 Feb 2027')
})

test.each([
    { state: 'none' },
    { state: 'recorded', date: '2020-01-01', followUpPossible: false },
])(
    'uses the same routine tag for first visits and older inspections: %j',
    (inspection) => {
        expect(render(inspection)).toContain('Routine inspection')
        expect(render(inspection)).not.toContain('Routine due')
    }
)

test.each([
    { state: 'loading' },
    { state: 'error' },
    { state: 'recorded', date: null, followUpPossible: false },
])(
    'does not claim eligibility when history or its date is unavailable: %j',
    (inspection) => {
        expect(render(inspection)).not.toContain('Follow-up available until')
        expect(render(inspection)).not.toContain('Routine inspection')
    }
)
