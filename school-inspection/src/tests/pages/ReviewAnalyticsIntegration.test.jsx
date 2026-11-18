import { useDataEngine } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { useNavigate } from 'react-router'
import { SCHOOL_INSPECTION_STAGE } from '../../api/config.js'
import ReviewContent from '../../components/inspectionReview/ReviewContent.jsx'

// Resolve the existing app alias without replacing the real configuration.
jest.mock('@/api/config', () => jest.requireActual('../../api/config.js'), {
    virtual: true,
})
jest.mock('@dhis2/app-runtime', () => ({ useDataEngine: jest.fn() }))
jest.mock('react-router', () => ({ useNavigate: jest.fn() }))
// Only replace chart rendering, leaving the chart data and all review components real.
jest.mock('highcharts-react-official', () => ({
    __esModule: true,
    default: ({ options }) => (
        <div role="img" aria-label={options.title.text}>
            {JSON.stringify(options.series)}
        </div>
    ),
}))
jest.mock('highcharts/modules/accessibility', () => ({}))
const school = {
    id: 'Shc3qNhrPAz',
    displayName: 'Albion LBS',
    districtName: 'Banjul',
    parent: { id: 'district', displayName: 'Banjul' },
}
const current = {
    notes: [{ value: 'Repair the library.' }],
    event: null,
    orgUnit: school.id,
    occurredAt: '2026-03-10',
    dataValues: [
        { dataElement: 'ya5SyA5hej4', value: '6' },
        { dataElement: 'XIgpDhDC4Ol', value: '5' },
    ],
}
let container, root, navigate, query
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    navigate = jest.fn()
    useNavigate.mockReturnValue(navigate)
    query = jest.fn(async (request) => {
        if (request.census) {
            return { census: { dataValues: [] } }
        }
        if (request.school) {
            return {
                school: { id: school.id, parent: { id: 'district' } },
                program: { organisationUnits: [{ ...school }] },
            }
        }
        if (request.learners) {
            throw new Error('No example learner numbers')
        }
        if (request.inspections) {
            return {
                inspections: {
                    events: [
                        {
                            event: 'older',
                            orgUnit: school.id,
                            status: 'COMPLETED',
                            programStage: SCHOOL_INSPECTION_STAGE,
                            occurredAt: '2025-01-01',
                            dataValues: [],
                        },
                    ],
                },
            }
        }
        throw new Error('Unexpected request')
    })
    useDataEngine.mockReturnValue({ query })
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
    jest.clearAllMocks()
})
const button = (text) =>
    [...container.querySelectorAll('button')].find(
        (b) => b.textContent === text
    )
const render = async () =>
    act(async () =>
        root.render(
            <ReviewContent
                current={current}
                previous={null}
                school={school}
                historyState="ready"
                draft={{ schoolId: school.id }}
                navigationState={{ inspectionDraft: { schoolId: school.id } }}
            />
        )
    )

test('switches between answers and results, preserves confirmation, and keeps report navigation', async () => {
    await render()
    expect(container.textContent).toContain('Repair the library.')
    expect(button('Continue to report').disabled).toBe(true)
    expect(query.mock.calls.some(([q]) => q.school)).toBe(false)
    const checkbox = container.querySelector('input[name="reviewChecked"]')
    await act(async () => checkbox.click())
    expect(button('Continue to report').disabled).toBe(false)
    await act(async () => button('2. Discuss results').click())
    expect(container.querySelector('[role="img"]')).not.toBeNull()
    expect(container.textContent).toContain(
        'Results of this visit (2026-03-10)'
    )
    expect(container.textContent).not.toContain(
        'Learner numbers are example data'
    )
    await act(async () => button('1. Check answers').click())
    expect(checkbox.checked).toBe(true)
    await act(async () => button('Continue to report').click())
    expect(navigate).toHaveBeenCalledWith(
        `/report?schoolId=${school.id}`,
        expect.objectContaining({ state: expect.any(Object) })
    )
})

test('history failure keeps current answers visible and does not claim this is the first visit', async () => {
    const original = query.getMockImplementation()
    query.mockImplementation((request, ...args) =>
        request.school
            ? Promise.reject(new Error('Unavailable'))
            : original(request, ...args)
    )
    await render()
    await act(async () => button('2. Discuss results').click())
    expect(container.textContent).toContain(
        'Historical and school comparisons are unavailable'
    )
    expect(container.querySelector('[role="img"]')).not.toBeNull()
    expect(button('Progress over time')).toBeUndefined()
    expect(button('Continue to report').disabled).toBe(true)
    await act(async () => button('Return to check answers').click())
    expect(button('1. Check answers').getAttribute('aria-selected')).toBe(
        'true'
    )
})
