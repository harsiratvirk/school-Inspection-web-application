// Check the saved follow-up snapshot and support for reports without one.
import { validateFollowUpReview } from '../../../utils/inspectionReview/followUpReview.js'
import {
    createReportDetails,
    validateInspectionReport,
} from '../../../utils/inspectionReview/inspectionReport.js'

const schoolId = 'Shc3qNhrPAz'
const eventId = 'a1234567890'
const followUpReview = {
    sourceEventId: 'b1234567890',
    sourceVisitDate: '2026-11-18',
    visitDate: '2026-11-19',
    items: [
        { id: 1, description: 'Repair the doors', confirmedDone: true },
        { id: 2, description: 'Check the toilets', confirmedDone: false },
    ],
}
const details = {
    schoolId,
    inspectionType: 'follow-up',
    occurredAt: '2026-11-19',
    followUpReview,
    plan: { approved: true, headTeacherName: 'A. Teacher', improvements: [] },
}

test('keeps both confirmed and unconfirmed improvements in the new saved report', () => {
    const snapshot = createReportDetails(details)
    const restored = validateInspectionReport(
        { ...snapshot, eventId },
        { eventId, schoolId }
    )
    expect(restored.followUpReview).toEqual(followUpReview)
    expect(restored.followUpReview.items).not.toBe(followUpReview.items)
    expect(followUpReview.items[1].confirmedDone).toBe(false)
})

test('reports saved before this feature still load without a follow-up section', () => {
    const snapshot = createReportDetails({
        ...details,
        followUpReview: undefined,
    })
    expect(
        validateInspectionReport(
            { ...snapshot, eventId },
            { eventId, schoolId }
        )
    ).not.toHaveProperty('followUpReview')
})

// The user can check the latest saved recommendations regardless of visit date.
test.each(['2026-11-19', '2026-11-20'])(
    'stores recommendations from %s even when not before the visit',
    (sourceVisitDate) => {
        const review = { ...followUpReview, sourceVisitDate }
        const snapshot = createReportDetails({
            ...details,
            followUpReview: review,
        })
        expect(
            validateInspectionReport(
                { ...snapshot, eventId },
                { eventId, schoolId }
            ).followUpReview
        ).toEqual(review)
    }
)

test('does not submit confirmations from a different date or a routine inspection', () => {
    expect(() =>
        createReportDetails({ ...details, occurredAt: '2026-11-17' })
    ).toThrow()
    expect(() =>
        createReportDetails({ ...details, inspectionType: 'routine' })
    ).toThrow()
})

test('rejects repeated IDs, non-boolean confirmations and a link to the new report itself', () => {
    expect(() =>
        validateFollowUpReview({
            ...followUpReview,
            items: [followUpReview.items[0], followUpReview.items[0]],
        })
    ).toThrow()
    expect(() =>
        validateFollowUpReview({
            ...followUpReview,
            items: [{ ...followUpReview.items[0], confirmedDone: 'true' }],
        })
    ).toThrow()
    const snapshot = createReportDetails(details)
    expect(() =>
        validateInspectionReport(
            { ...snapshot, eventId: followUpReview.sourceEventId },
            { eventId: followUpReview.sourceEventId, schoolId }
        )
    ).toThrow()
})
