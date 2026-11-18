import { useDataEngine } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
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
const render = async (draft = { schoolId: school.id }) =>
    act(async () =>
        root.render(
            <ReviewContent
                current={current}
                previous={null}
                school={school}
                historyState="ready"
                draft={draft}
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
    expect(button('3. Report and approval').getAttribute('aria-selected')).toBe(
        'true'
    )
    expect(navigate).not.toHaveBeenCalled()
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

// The chart must use the same unsaved resource values and history as the first tab.
test('Resources compares this visit counts with recorded counts and shows both years', async () => {
    const original = query.getMockImplementation()
    query.mockImplementation((request, ...args) =>
        request.census
            ? Promise.resolve({
                  census: {
                      dataValues: [
                          {
                              dataElement: 'n0wlUuIV7ff',
                              orgUnit: school.id,
                              period: '2025',
                              value: '8',
                          },
                      ],
                  },
              })
            : original(request, ...args)
    )
    await render({
        schoolId: school.id,
        resourceScenario: 'empty',
        resourceValues: { toilets: '6' },
    })
    await act(async () => button('2. Discuss results').click())
    await act(async () => button('Resources').click())
    const chart = container.querySelector(
        '[role="img"][aria-label="Resource counts"]'
    )
    const series = JSON.parse(chart.textContent)
    expect(series[0].data[0]).toMatchObject({ y: 8, recordedYear: '2025' })
    expect(series[1].name).toBe('This count')
    expect(series[1].data[0]).toMatchObject({ y: 6, recordedYear: 2026 })
})

test('Resources reports a history error separately from no recorded counts', async () => {
    const original = query.getMockImplementation()
    query.mockImplementation((request, ...args) =>
        request.census
            ? Promise.reject(new Error('Unavailable'))
            : original(request, ...args)
    )
    await render()
    await act(async () => button('2. Discuss results').click())
    await act(async () => button('Resources').click())
    expect(container.textContent).toContain(
        'Resource count history unavailable'
    )
    expect(container.textContent).not.toContain(
        'No resource count for this school'
    )
})

// Agreed actions are a plan, not an extra approval checkbox or an API write.
test('keeps the report plan across tabs and back navigation without leaving Review', async () => {
    await render({
        schoolId: school.id,
        agreedActions: 'Keep the existing plan',
    })
    expect(button('3. Report and approval').getAttribute('aria-disabled')).toBe(
        'true'
    )
    await act(async () => button('3. Report and approval').click())
    expect(button('3. Report and approval').getAttribute('aria-selected')).toBe(
        'false'
    )
    await act(async () =>
        container.querySelector('input[name="reviewChecked"]').click()
    )
    await act(async () => button('Continue to report').click())
    const input = container.querySelector('textarea[name="agreedActions"]')
    expect(input.value).toBe('Keep the existing plan')
    await act(async () =>
        Simulate.change(input, {
            target: { value: 'Repair the library. Head teacher, by December.' },
        })
    )
    expect(button('Continue to report')).toBeUndefined()
    expect(navigate).not.toHaveBeenCalled()
    expect(query.mock.calls.some(([request]) => request.school)).toBe(false)
    await act(async () => button('1. Check answers').click())
    await act(async () => button('3. Report and approval').click())
    expect(input.value).toContain('Repair the library.')
    await act(async () => button('Back to resource count').click())
    expect(navigate.mock.calls[0][1].state.inspectionDraft.agreedActions).toBe(
        input.value
    )
})
