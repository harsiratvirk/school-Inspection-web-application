import { useDataEngine, useDataMutation } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import { useNavigate } from 'react-router'
import {
    SCHOOL_INSPECTION_STAGE,
    SCHOOL_INSPECTION_PROGRAM,
} from '../../api/config.js'
import { SECTIONS } from '../../api/fields.js'
import ReviewContent from '../../components/inspectionReview/ReviewContent.jsx'
import { getReviewFingerprint } from '../../utils/inspectionReview/reviewConfirmation.js'

// Resolve the existing app alias without replacing the real configuration.
jest.mock('@/api/config', () => jest.requireActual('../../api/config.js'), {
    virtual: true,
})
jest.mock('@/api/fields', () => jest.requireActual('../../api/fields.js'), {
    virtual: true,
})
jest.mock(
    '@/utils/toNumber',
    () => jest.requireActual('../../utils/toNumber.js'),
    { virtual: true }
)
jest.mock('@dhis2/app-runtime', () => ({
    useDataEngine: jest.fn(),
    useDataMutation: jest.fn(),
}))
jest.mock('react-router', () => ({
    useNavigate: jest.fn(),
    useLocation: () => ({ pathname: '/inspection/review', search: '' }),
}))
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
    inspectionReady: true,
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
let container, root, navigate, query, submit
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    navigate = jest.fn()
    useNavigate.mockReturnValue(navigate)
    submit = jest.fn().mockResolvedValue({
        status: 'OK',
        bundleReport: {
            typeReportMap: {
                EVENT: {
                    stats: { created: 1 },
                    objectReports: [{ uid: 'NewEvent123' }],
                },
            },
        },
    })
    useDataMutation.mockReturnValue([submit, { loading: false }])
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
const render = async (
    draft = { schoolId: school.id, inspectionType: 'routine' },
    previous = null,
    inspection = current
) =>
    act(async () =>
        root.render(
            <ReviewContent
                current={inspection}
                previous={previous}
                school={school}
                historyState="ready"
                draft={draft}
                navigationState={{ inspectionDraft: { schoolId: school.id } }}
            />
        )
    )

test('continues from the confirmation panel to results and preserves confirmation', async () => {
    await render()
    expect(container.querySelector('#review-observations-heading')).toBeNull()
    expect(
        container
            .querySelector('#inspector-comments-heading')
            .closest('section').textContent
    ).toContain('Repair the library.')
    expect(button('Continue to view results').disabled).toBe(true)
    expect(
        container.querySelector('input[name="reviewChecked"]')
    ).not.toBeNull()
    expect(query.mock.calls.some(([q]) => q.school)).toBe(false)
    const checkbox = container.querySelector('input[name="reviewChecked"]')
    await act(async () => checkbox.click())
    expect(button('Continue to view results').disabled).toBe(false)
    if (!container.querySelector('input[name="reviewChecked"]').checked) {
        await act(async () =>
            container.querySelector('input[name="reviewChecked"]').click()
        )
    }
    await act(async () => button('2. View results').click())
    expect(container.querySelector('[role="img"]')).not.toBeNull()
    expect(container.textContent).not.toContain('Results of this visit')
    expect(container.textContent).not.toContain(
        'Learner numbers are example data'
    )
    await act(async () => button('1. Check answers').click())
    expect(checkbox.checked).toBe(true)
    await act(async () => button('Continue to view results').click())
    expect(button('2. View results').getAttribute('aria-selected')).toBe('true')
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
    if (!container.querySelector('input[name="reviewChecked"]').checked) {
        await act(async () =>
            container.querySelector('input[name="reviewChecked"]').click()
        )
    }
    await act(async () => button('2. View results').click())
    expect(container.textContent).toContain(
        'Historical and school comparisons are unavailable'
    )
    expect(container.querySelector('[role="img"]')).not.toBeNull()
    expect(button('Progress over time')).toBeUndefined()
    expect(button('Continue to view results').disabled).toBe(false)
    await act(async () => button('1. Check answers').click())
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
    if (!container.querySelector('input[name="reviewChecked"]').checked) {
        await act(async () =>
            container.querySelector('input[name="reviewChecked"]').click()
        )
    }
    await act(async () => button('2. View results').click())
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
    if (!container.querySelector('input[name="reviewChecked"]').checked) {
        await act(async () =>
            container.querySelector('input[name="reviewChecked"]').click()
        )
    }
    await act(async () => button('2. View results').click())
    await act(async () => button('Resources').click())
    expect(container.textContent).toContain(
        'Resource count history unavailable'
    )
    expect(container.textContent).not.toContain(
        'No resource count for this school'
    )
})

// Report details are kept in navigation state; this does not save an approval.
test('keeps the report plan across tabs and back navigation without leaving Review', async () => {
    await render({
        schoolId: school.id,
        agreedActions: 'Keep the existing plan',
    })
    expect(button('2. View results').getAttribute('aria-disabled')).toBe('true')
    await act(async () => button('2. View results').click())
    expect(button('2. View results').getAttribute('aria-selected')).toBe(
        'false'
    )
    await act(async () =>
        container.querySelector('input[name="reviewChecked"]').click()
    )
    await act(async () => button('2. View results').click())
    const input = container.querySelector('textarea[name="improvement-1"]')
    expect(input.value).toBe('Keep the existing plan')
    await act(async () =>
        Simulate.change(input, {
            target: { value: 'Repair the library. Head teacher, by December.' },
        })
    )
    expect(button('Continue to report')).toBeUndefined()
    expect(navigate).not.toHaveBeenCalled()
    await act(async () => button('1. Check answers').click())
    await act(async () => button('2. View results').click())
    expect(input.value).toContain('Repair the library.')
    await act(async () => button('Back to check answers').click())
    await act(async () => button('Back to resource count').click())
    expect(
        navigate.mock.calls[0][1].state.inspectionDraft.reportPlan
            .improvements[0].description
    ).toBe(input.value)
})

// Both later tabs stay locked until all required confirmations are checked.
test('locks the results tab before confirmation, unlocks it, and locks it again when unchecked', async () => {
    await render()
    const laterTabs = ['2. View results']
    for (const name of laterTabs) {
        expect(button(name).getAttribute('aria-disabled')).toBe('true')
        await act(async () => button(name).click())
        expect(button(name).getAttribute('aria-selected')).toBe('false')
    }
    expect(query.mock.calls.some(([q]) => q.school)).toBe(false)
    const checkbox = container.querySelector('input[name="reviewChecked"]')
    await act(async () => checkbox.click())
    for (const name of laterTabs) {
        expect(button(name).getAttribute('aria-disabled')).not.toBe('true')
        await act(async () => button(name).click())
        expect(button(name).getAttribute('aria-selected')).toBe('true')
    }
    await act(async () => button('1. Check answers').click())
    await act(async () => checkbox.click())
    for (const name of laterTabs) {
        expect(button(name).getAttribute('aria-disabled')).toBe('true')
    }
})

test('uses one review confirmation for collapsed large changes and all answers', async () => {
    await render(undefined, {
        occurredAt: '2026-02-01',
        dataValues: [{ dataElement: 'ya5SyA5hej4', value: '20' }],
    })
    const details = [...container.querySelectorAll('details')].find((item) =>
        item
            .querySelector('summary')
            ?.textContent.includes('Check large changes')
    )
    expect(details).toBeDefined()
    expect(details.open).toBe(false)
    expect(
        container.querySelector('input[name="reviewQualityConfirmed"]')
    ).toBeNull()
    expect(button('2. View results').getAttribute('aria-disabled')).toBe('true')
    await act(async () => details.querySelector('summary').click())
    expect(details.open).toBe(true)
    const checkbox = container.querySelector('input[name="reviewChecked"]')
    await act(async () => checkbox.click())
    expect(details.textContent).toContain('Changes checked')
    expect(button('Continue to view results').disabled).toBe(false)
    expect(button('2. View results').getAttribute('aria-disabled')).toBe(
        'false'
    )
    await act(async () => checkbox.click())
    expect(details.textContent).toContain('Check large changes')
    expect(button('2. View results').getAttribute('aria-disabled')).toBe('true')
    await act(async () => checkbox.click())
    await act(async () => button('2. View results').click())
    expect(button('2. View results').getAttribute('aria-selected')).toBe('true')
})

const completeInspection = {
    ...current,
    dataValues: SECTIONS.flatMap(({ fields }) =>
        fields.flatMap((field) => [
            {
                dataElement: field.id,
                value: field.type === 'number' ? '6' : 'true',
            },
            ...(field.conditionId
                ? [{ dataElement: field.conditionId, value: '3' }]
                : []),
        ])
    ),
}
const openReport = async (inspection = completeInspection) => {
    await render(undefined, null, inspection)
    await act(async () =>
        container.querySelector('input[name="reviewChecked"]').click()
    )
    await act(async () => button('2. View results').click())
}
const approveReport = async () => {
    await act(async () =>
        Simulate.change(
            container.querySelector('input[name="headTeacherName"]'),
            { target: { value: 'A. Teacher' } }
        )
    )
    await act(async () =>
        container.querySelector('input[name="headTeacherApproved"]').click()
    )
}

// Save only the reviewed inspection, never resource counts or UI-only approval fields.
test('submits the selected school, visit date, answers and comments only after approval', async () => {
    await openReport()
    expect(button('Send inspection').disabled).toBe(true)
    await act(async () => button('Send inspection').click())
    expect(submit).not.toHaveBeenCalled()
    await approveReport()
    expect(button('Send inspection').disabled).toBe(false)
    await act(async () => button('Send inspection').click())
    expect(submit).toHaveBeenCalledTimes(1)
    expect(submit).toHaveBeenCalledWith({
        events: [
            {
                program: SCHOOL_INSPECTION_PROGRAM,
                programStage: SCHOOL_INSPECTION_STAGE,
                orgUnit: school.id,
                occurredAt: current.occurredAt,
                status: 'COMPLETED',
                dataValues: completeInspection.dataValues,
                notes: current.notes,
            },
        ],
    })
    expect(navigate).toHaveBeenCalledWith(
        '/inspection/submitted?eventId=NewEvent123',
        expect.objectContaining({
            replace: true,
            state: expect.objectContaining({
                school,
                occurredAt: current.occurredAt,
                eventId: 'NewEvent123',
            }),
        })
    )
    await act(async () => button('Inspection submitted').click())
    expect(submit).toHaveBeenCalledTimes(1)
})

test('failed submission keeps the report visible and permits retry without navigating', async () => {
    submit.mockRejectedValueOnce(new Error('Connection lost'))
    await openReport()
    await approveReport()
    await act(async () => button('Send inspection').click())
    expect(container.textContent).toContain('Connection lost')
    expect(container.querySelector('input[name="headTeacherName"]').value).toBe(
        'A. Teacher'
    )
    expect(navigate).not.toHaveBeenCalled()
    await act(async () => button('Send inspection').click())
    expect(submit).toHaveBeenCalledTimes(2)
    expect(navigate).toHaveBeenCalledTimes(1)
})

test('does not create a second event when reviewing a saved inspection', async () => {
    await openReport({ ...completeInspection, event: 'SavedEvent1' })
    expect(button('Send inspection')).toBeUndefined()
    expect(container.textContent).toContain(
        'This inspection has already been submitted.'
    )
    expect(submit).not.toHaveBeenCalled()
})

test('switching tabs during submission does not send the same inspection twice', async () => {
    let finishSave
    submit.mockReturnValueOnce(
        new Promise((resolve) => {
            finishSave = resolve
        })
    )
    await openReport()
    await approveReport()
    await act(async () => button('Send inspection').click())
    await act(async () => button('1. Check answers').click())
    await act(async () => button('2. View results').click())
    await act(async () => button('Send inspection').click())
    expect(submit).toHaveBeenCalledTimes(1)
    await act(async () =>
        finishSave({
            status: 'OK',
            bundleReport: {
                typeReportMap: {
                    EVENT: {
                        stats: { created: 1 },
                        objectReports: [{ uid: 'NewEvent123' }],
                    },
                },
            },
        })
    )
    expect(navigate).toHaveBeenCalledTimes(1)
})

// Footer buttons follow the visible tab order and keep the existing plan.
test('moves between the two tabs with footer buttons and returns without losing report edits', async () => {
    await render()
    await act(async () =>
        container.querySelector('input[name="reviewChecked"]').click()
    )
    await act(async () => button('Continue to view results').click())
    expect(button('2. View results').getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(button('2. View results'))
    expect(navigate).not.toHaveBeenCalled()
    await act(async () => button('Add improvement').click())
    await act(async () =>
        Simulate.change(
            container.querySelector('textarea[name="improvement-1"]'),
            {
                target: { value: 'Repair classroom doors' },
            }
        )
    )
    await act(async () => button('Back to check answers').click())
    expect(button('1. Check answers').getAttribute('aria-selected')).toBe(
        'true'
    )
    expect(document.activeElement).toBe(button('1. Check answers'))
    expect(container.querySelector('input[name="reviewChecked"]').checked).toBe(
        true
    )
    await act(async () => button('Continue to view results').click())
    expect(
        container.querySelector('textarea[name="improvement-1"]').value
    ).toBe('Repair classroom doors')
    expect(navigate).not.toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()
})

test('keeps one resource-count back button outside the card and visible on every tab', async () => {
    await render()
    const back = button('Back to resource count')
    expect(
        [...container.querySelectorAll('button')].filter(
            (item) => item.textContent === 'Back to resource count'
        )
    ).toHaveLength(1)
    const card = back.closest('footer').previousElementSibling
    expect(card.contains(button('1. Check answers'))).toBe(true)
    expect(card.contains(back)).toBe(false)
    expect(back.closest('[hidden]')).toBeNull()
    await act(async () =>
        container.querySelector('input[name="reviewChecked"]').click()
    )
    for (const tab of ['2. View results', '1. Check answers']) {
        await act(async () => button(tab).click())
        expect(back.closest('[hidden]')).toBeNull()
        expect(button('Back to resource count')).toBe(back)
    }
    await act(async () => back.click())
    expect(navigate).toHaveBeenCalledWith(
        '/inspection/resource-count?schoolId=Shc3qNhrPAz',
        expect.objectContaining({
            state: expect.objectContaining({
                inspectionDraft: expect.objectContaining({
                    reportPlan: expect.any(Object),
                }),
            }),
        })
    )
})

// Scroll only once the next panel is visible, for footer and direct tab navigation.
test('scrolls to the top of each new tab after its panel is shown', async () => {
    const previousScroll = Element.prototype.scrollIntoView
    const selectedTabs = []
    Element.prototype.scrollIntoView = jest.fn(() => {
        selectedTabs.push(
            container.querySelector('[role="tab"][aria-selected="true"]')
                .textContent
        )
    })
    try {
        await render()
        await act(async () =>
            container.querySelector('input[name="reviewChecked"]').click()
        )
        expect(selectedTabs).toEqual([])
        await act(async () => button('Continue to view results').click())
        await act(async () => button('1. Check answers').click())
        expect(selectedTabs).toEqual(['2. View results', '1. Check answers'])
    } finally {
        if (previousScroll) {
            Element.prototype.scrollIntoView = previousScroll
        } else {
            delete Element.prototype.scrollIntoView
        }
    }
})

// Going back to an earlier step and returning must not undo "Confirm review".
test('remembers the review confirmation when going back, until the answers change', async () => {
    await render()
    await act(async () =>
        container.querySelector('input[name="reviewChecked"]').click()
    )
    await act(async () => button('Back to resource count').click())
    const { inspectionDraft } = navigate.mock.calls[0][1].state
    expect(inspectionDraft.reviewConfirmed).toBe(
        getReviewFingerprint(inspectionDraft)
    )
    act(() => root.unmount())
    root = createRoot(container)
    await render(inspectionDraft)
    expect(container.querySelector('input[name="reviewChecked"]').checked).toBe(
        true
    )
    act(() => root.unmount())
    root = createRoot(container)
    await render({ ...inspectionDraft, values: { changed: '1' } })
    expect(container.querySelector('input[name="reviewChecked"]').checked).toBe(
        false
    )
})
