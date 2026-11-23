// Check copying an improvement without changing the source report or adding duplicates.
import { carryForwardImprovement } from '../../../utils/inspectionReview/carryForwardImprovement.js'
import {
    createReportDetails,
    validateInspectionReport,
} from '../../../utils/inspectionReview/inspectionReport.js'

const review = {
    sourceEventId: 'a1234567890',
    sourceVisitDate: '2026-11-18',
    visitDate: '2026-11-19',
    items: [
        { id: 1, description: 'Repair doors', confirmedDone: false },
        { id: 2, description: 'Check toilets', confirmedDone: true },
    ],
}
const plan = {
    improvements: [{ id: 1, description: '', dueDate: '' }],
    approved: true,
    approvedAt: '2026-11-19T12:00:00Z',
    headTeacherName: 'A. Teacher',
}

test('copies an unfinished action without changing the earlier report and resets approval', () => {
    const original = JSON.stringify({ plan, review })
    const next = carryForwardImprovement(plan, review, 1)
    expect(next.improvements).toHaveLength(1)
    expect(next.improvements[0]).toMatchObject({
        description: 'Repair doors',
        dueDate: '',
    })
    expect(next.approved).toBe(false)
    expect(next.approvedAt).toBeNull()
    expect(JSON.stringify({ plan, review })).toBe(original)
    expect(carryForwardImprovement(plan, review, 2)).toBe(plan)
    expect(carryForwardImprovement(plan, review, 99)).toBe(plan)
})

test('prevents duplicate copies, including after editing, but allows copying again after removal', () => {
    const next = carryForwardImprovement(plan, review, 1)
    expect(carryForwardImprovement(next, review, 1)).toBe(next)
    const edited = {
        ...next,
        improvements: [
            { ...next.improvements[0], description: 'Repair two doors' },
        ],
    }
    expect(carryForwardImprovement(edited, review, 1)).toBe(edited)
    const removed = { ...next, improvements: [] }
    expect(
        carryForwardImprovement(removed, review, 1).improvements
    ).toHaveLength(1)
    const manual = {
        ...plan,
        improvements: [
            {
                id: 7,
                description: ' Repair Doors ',
                dueDate: '',
            },
        ],
    }
    expect(carryForwardImprovement(manual, review, 1)).toBe(manual)
})

// Keep the source link after approval, even when draft IDs are renumbered for saving.
test('saves the copied action and its source after renewed approval', () => {
    const next = carryForwardImprovement(plan, review, 1)
    const eventId = 'b1234567890'
    const schoolId = 'Shc3qNhrPAz'
    const report = validateInspectionReport(
        {
            ...createReportDetails({
                schoolId,
                inspectionType: 'follow-up',
                occurredAt: review.visitDate,
                followUpReview: review,
                plan: {
                    ...next,
                    approved: true,
                    approvedAt: '2026-11-19T12:30:00Z',
                },
            }),
            eventId,
        },
        { eventId, schoolId }
    )
    expect(report.improvements).toEqual([
        {
            id: 1,
            description: 'Repair doors',
            dueDate: '',
            carriedFrom: { eventId: review.sourceEventId, improvementId: 1 },
        },
    ])
    expect(report.followUpReview.items[0].confirmedDone).toBe(false)
    expect(report.improvements[0].carriedFrom.eventId).toBe(
        review.sourceEventId
    )
})
