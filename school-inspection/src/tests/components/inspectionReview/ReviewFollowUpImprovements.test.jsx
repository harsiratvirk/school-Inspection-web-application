// Check improvement confirmations while navigating through Review.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import ReviewReport from '../../../components/inspectionReview/ReviewReport.jsx'
import { useReviewFlow } from '../../../hooks/useReviewFlow.js'

const mockNavigate = jest.fn()
jest.mock('react-router', () => ({
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: '/inspection/review', search: '' }),
}))
const school = { id: 'Shc3qNhrPAz', displayName: 'Albion LBS' }
const previous = { event: 'b1234567890', occurredAt: '2026-11-19' }
const current = { event: null, orgUnit: school.id, occurredAt: '2026-11-20' }
const draft = {
    schoolId: school.id,
    inspectionType: 'follow-up',
    referenceEventId: previous.event,
    occurredAt: current.occurredAt,
    values: { count: '5' },
    reportPlan: {
        improvements: [],
        headTeacherName: 'A. Teacher',
        approved: true,
    },
}
const report = {
    schemaVersion: 1,
    eventId: previous.event,
    schoolId: school.id,
    inspectionType: 'routine',
    improvements: [{ id: 1, description: 'Repair the doors', dueDate: '' }],
    approval: {
        approved: true,
        headTeacherName: 'A. Teacher',
        approvedAt: '2026-11-19T12:00:00Z',
    },
}
let root, container, flow, requests
const Harness = ({ savedDraft = draft, pendingReport }) => {
    flow = useReviewFlow({
        current,
        previous,
        school,
        draft: savedDraft,
        historyState: 'ready',
        navigationState: { pendingReport },
    })
    return (
        <ReviewReport
            plan={flow.reportPlan}
            onChange={flow.setReportPlan}
            followUpReview={flow.followUpReview}
            followUpState={
                flow.followUp.enabled ? flow.followUp.report.state : null
            }
            onFollowUpChange={
                !pendingReport ? flow.onFollowUpChange : undefined
            }
            disabled={flow.submissionLocked}
        />
    )
}
const render = (props = {}, response = report) =>
    act(async () =>
        root.render(
            <CustomDataProvider
                data={{
                    'dataStore/school-inspection-reports': (type) => {
                        requests.push(type)
                        return typeof response === 'function'
                            ? response()
                            : response
                    },
                }}
            >
                <Harness {...props} />
            </CustomDataProvider>
        )
    )
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    requests = []
    mockNavigate.mockClear()
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
})
const checkbox = () => container.querySelector('input[name="improvement-1"]')
const button = (label) =>
    [...container.querySelectorAll('button')].find(
        (item) => item.textContent === label
    )

// Confirmation happens after the forms, and only updates this visit's draft.
test('confirms an earlier improvement in Review and preserves it when going back', async () => {
    await render()
    expect(checkbox().checked).toBe(false)
    expect(button('Keep for next visit')).toBeDefined()
    await act(async () => checkbox().click())
    expect(flow.followUpReview.items[0].confirmedDone).toBe(true)
    expect(flow.reportPlan.approved).toBe(false)
    expect(button('Keep for next visit')).toBeUndefined()
    act(() => flow.goToResourceCount())
    const saved = mockNavigate.mock.calls[0][1].state.inspectionDraft
    expect(saved.followUpReview.items[0].confirmedDone).toBe(true)
    expect(saved.values).toEqual(draft.values)
    act(() => root.unmount())
    root = createRoot(container)
    await render({ savedDraft: saved })
    expect(checkbox().checked).toBe(true)
    expect(report.improvements[0]).not.toHaveProperty('confirmedDone')
    expect(requests.every((type) => type === 'read')).toBe(true)
})

test('a locked submission keeps confirmations read-only', async () => {
    const snapshot = {
        sourceEventId: previous.event,
        sourceVisitDate: previous.occurredAt,
        visitDate: current.occurredAt,
        items: [
            { id: 1, description: 'Repair the doors', confirmedDone: true },
        ],
    }
    await render({
        pendingReport: { report: { ...report, followUpReview: snapshot } },
    })
    expect(checkbox()).toBeNull()
    expect(container.textContent).toContain('Confirmed done')
    expect(flow.followUpReview).toEqual(snapshot)
    expect(requests).toEqual([])
})

test('Routine does not offer follow-up checkboxes or fetch report details', async () => {
    await render({ savedDraft: { ...draft, inspectionType: 'routine' } })
    expect(checkbox()).toBeNull()
    expect(flow.followUpReview).toBeNull()
    expect(requests).toEqual([])
})

test('missing report details show a short explanation without inventing improvements', async () => {
    await render({}, () => {
        throw new Error('Unavailable')
    })
    expect(checkbox()).toBeNull()
    expect(container.textContent).toContain(
        'Could not load previous improvements'
    )
})
