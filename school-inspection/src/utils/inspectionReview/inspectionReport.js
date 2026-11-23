import i18n from '@dhis2/d2-i18n'
import { validateFollowUpReview } from './followUpReview.js'
import { getVisitDay } from './inspectionComparison.js'

const uid = (value) => /^[A-Za-z][A-Za-z0-9]{10}$/.test(value ?? '')

// Keep explicit links only. Similar wording does not prove that two actions are the same.
const getCarriedFrom = (item, review) => {
    if (item.carriedFrom == null) {
        return {}
    }
    const { eventId, improvementId } = item.carriedFrom
    if (
        !uid(eventId) ||
        !Number.isInteger(improvementId) ||
        improvementId < 1 ||
        review?.sourceEventId !== eventId ||
        !review.items.some((source) => source.id === improvementId)
    ) {
        throw new Error('Invalid carried improvement link')
    }
    return { carriedFrom: { eventId, improvementId } }
}

// Build a snapshot before submission, so later edits cannot change what was approved.
export const createReportDetails = (
    { schoolId, inspectionType, plan, followUpReview, occurredAt },
    now = new Date()
) => {
    if (
        !uid(schoolId) ||
        !['routine', 'follow-up'].includes(inspectionType) ||
        plan?.approved !== true ||
        typeof plan.headTeacherName !== 'string' ||
        !plan.headTeacherName.trim() ||
        !Array.isArray(plan.improvements)
    ) {
        throw new Error(
            i18n.t(
                'Choose an inspection type and confirm the head teacher approval before sending.'
            )
        )
    }
    const approvedAt = plan.approvedAt ?? now.toISOString()
    if (
        typeof approvedAt !== 'string' ||
        !getVisitDay(approvedAt) ||
        !Number.isFinite(Date.parse(approvedAt))
    ) {
        throw new Error(
            i18n.t('Confirm the head teacher approval again before sending.')
        )
    }
    const improvements = plan.improvements
        .filter((item) => item.description?.trim() || item.dueDate)
        .map((item, index) => {
            if (
                !item.description?.trim() ||
                (item.dueDate && getVisitDay(item.dueDate) !== item.dueDate)
            ) {
                throw new Error(
                    i18n.t(
                        'Describe each improvement and check its due date, or remove the empty row.'
                    )
                )
            }
            return {
                id: index + 1,
                description: item.description.trim(),
                dueDate: item.dueDate ?? '',
                ...getCarriedFrom(item, followUpReview),
            }
        })
    let reviewedImprovements
    if (followUpReview != null) {
        reviewedImprovements = validateFollowUpReview(followUpReview)
        if (
            inspectionType !== 'follow-up' ||
            reviewedImprovements.visitDate !== getVisitDay(occurredAt)
        ) {
            throw new Error(
                i18n.t(
                    'Check the earlier improvements for the selected visit date before sending.'
                )
            )
        }
    }
    return {
        schemaVersion: 1,
        schoolId,
        inspectionType,
        improvements,
        approval: {
            approved: true,
            headTeacherName: plan.headTeacherName.trim(),
            approvedAt,
        },
        ...(reviewedImprovements
            ? { followUpReview: reviewedImprovements }
            : {}),
    }
}

// Validate the link to the selected school/event before displaying or saving a report.
export const validateInspectionReport = (report, { eventId, schoolId }) => {
    if (
        !uid(eventId) ||
        !uid(schoolId) ||
        report?.schemaVersion !== 1 ||
        report.eventId !== eventId ||
        report.schoolId !== schoolId ||
        !['routine', 'follow-up'].includes(report.inspectionType) ||
        !Array.isArray(report.improvements) ||
        report.approval?.approved !== true ||
        typeof report.approval.headTeacherName !== 'string' ||
        !report.approval.headTeacherName.trim() ||
        typeof report.approval.approvedAt !== 'string' ||
        !getVisitDay(report.approval.approvedAt) ||
        !Number.isFinite(Date.parse(report.approval.approvedAt))
    ) {
        throw new Error('Invalid inspection report')
    }
    const improvements = report.improvements.map((item) => {
        if (
            !Number.isInteger(item.id) ||
            item.id < 1 ||
            typeof item.description !== 'string' ||
            !item.description.trim() ||
            typeof item.dueDate !== 'string' ||
            (item.dueDate && getVisitDay(item.dueDate) !== item.dueDate)
        ) {
            throw new Error('Invalid agreed improvement')
        }
        return {
            id: item.id,
            description: item.description,
            dueDate: item.dueDate,
            ...getCarriedFrom(item, report.followUpReview),
        }
    })
    const followUpReview =
        report.followUpReview == null
            ? null
            : validateFollowUpReview(report.followUpReview)
    if (
        followUpReview &&
        (report.inspectionType !== 'follow-up' ||
            followUpReview.sourceEventId === eventId)
    ) {
        throw new Error('Invalid follow-up report link')
    }
    // Keep a stable property order for safe, idempotent retries.
    return {
        schemaVersion: 1,
        eventId,
        schoolId,
        inspectionType: report.inspectionType,
        improvements,
        approval: {
            approved: true,
            headTeacherName: report.approval.headTeacherName,
            approvedAt: report.approval.approvedAt,
        },
        ...(followUpReview ? { followUpReview } : {}),
    }
}
