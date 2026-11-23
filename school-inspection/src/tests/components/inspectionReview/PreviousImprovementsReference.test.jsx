import { useDataEngine } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import ReviewReport from '../../../components/inspectionReview/ReviewReport.jsx'

jest.mock('@dhis2/app-runtime', () => ({ useDataEngine: jest.fn() }))
const previous = { event: 'a1234567890', occurredAt: '2025-01-01' }
const schoolId = 'b1234567890'
const report = {
    schemaVersion: 1,
    eventId: previous.event,
    schoolId,
    inspectionType: 'routine',
    improvements: [
        { id: 1, description: 'Repair classroom doors', dueDate: '' },
    ],
    approval: {
        approved: true,
        headTeacherName: 'Teacher',
        approvedAt: '2025-01-01T12:00:00Z',
    },
}
let container, root, query
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    query = jest.fn().mockResolvedValue({ report })
    useDataEngine.mockReturnValue({ query })
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
})
const render = async () =>
    act(async () =>
        root.render(
            <ReviewReport
                inspectionType="routine"
                previous={previous}
                schoolId={schoolId}
                plan={{
                    improvements: [],
                    headTeacherName: '',
                    approved: false,
                }}
                onChange={jest.fn()}
            />
        )
    )
const open = async () =>
    act(async () => {
        const details = container.querySelector('details')
        details.open = true
        Simulate.toggle(details)
    })

test('routine loads older actions only when opened and keeps them read-only', async () => {
    await render()
    expect(query).not.toHaveBeenCalled()
    expect(container.textContent).not.toContain('Repair classroom doors')
    await open()
    expect(query.mock.calls[0][1].variables.eventId).toBe(previous.event)
    expect(container.textContent).toContain('Repair classroom doors')
    expect(container.textContent).toContain('1 Jan 2025')
    expect(container.querySelector('[name="improvement-1"]')).toBeNull()
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(1)
    expect(
        container.querySelector('[name="headTeacherApproved"]')
    ).not.toBeNull()
})

test.each(['missing', 'error'])(
    'optional historical actions handle %s without blocking approval',
    async (scenario) => {
        if (scenario === 'missing') {
            query.mockResolvedValue({ report: null })
        } else {
            query.mockRejectedValue(new Error('Unavailable'))
        }
        await render()
        await open()
        expect(container.textContent).toContain(
            scenario === 'missing'
                ? 'No saved recommendations'
                : 'Previous recommendations could not be loaded.'
        )
        expect(
            container.querySelector('[name="headTeacherName"]').disabled
        ).toBe(false)
    }
)
