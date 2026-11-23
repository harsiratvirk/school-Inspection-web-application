import { loadInspectionReport } from './inspectionReports.js'

// Count explicit carry links, not registrations or completion events.
export const loadImprovementHistory = async (
    engine,
    { report, item, reviewed = false },
    signal
) => {
    const seen = new Set([report.eventId])
    let carriedCount = 0
    let isCarry = !reviewed
    let link = reviewed
        ? {
              eventId: report.followUpReview.sourceEventId,
              improvementId: item.id,
          }
        : item.carriedFrom

    while (link) {
        if (signal?.aborted) {
            throw new Error('History loading cancelled')
        }
        // Includes self-links. A report must never contribute twice.
        if (seen.has(link.eventId)) {
            throw new Error('Invalid improvement history link')
        }
        seen.add(link.eventId)
        const source = await loadInspectionReport(
            engine,
            { eventId: link.eventId, schoolId: report.schoolId },
            signal
        )
        const action = source?.improvements.find(
            ({ id }) => id === link.improvementId
        )
        if (!action) {
            return { carriedCount, incomplete: true }
        }
        if (isCarry) {
            carriedCount += 1
        }
        link = action.carriedFrom
        isCarry = true
    }
    return { carriedCount, incomplete: false }
}
