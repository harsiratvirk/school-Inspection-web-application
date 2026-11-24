import { loadInspectionReport } from './inspectionReports.js'

// Count explicit carry links, not registrations or completion events.
export const loadImprovementHistory = async (
    engine,
    { report, item, reviewed = false, loadReport = loadInspectionReport },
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
        const source = await loadReport(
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

// Share report reads between actions while one inspection is open.
// The caller creates a new loader when another report is selected.
export const createImprovementHistoryLoader = (engine) => {
    const reports = new Map()
    const loadReport = (_, selection) => {
        const key = `${selection.schoolId}:${selection.eventId}`
        if (!reports.has(key)) {
            // One action unmounting must not cancel a request used by other actions.
            const request = loadInspectionReport(engine, selection).catch(
                (error) => {
                    reports.delete(key)
                    throw error
                }
            )
            reports.set(key, request)
        }
        return reports.get(key)
    }
    return (selection, signal) =>
        loadImprovementHistory(engine, { ...selection, loadReport }, signal)
}
