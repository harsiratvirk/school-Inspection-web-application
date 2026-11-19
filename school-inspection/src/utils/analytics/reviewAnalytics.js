import {
    getVisitDay,
    isEarlierInspection,
    newestVisitFirst,
    mapInspectionValues,
} from '../inspectionReview/inspectionComparison.js'
import { getClusterSchools } from './inspectionHistory.js'

// Append the exact reviewed visit, not whichever saved event happens to be newest.
export const prepareReviewAnalytics = (current, school, history) => {
    const { reference } = history
    const day = getVisitDay(current.occurredAt)
    const visitsBySchool = Object.fromEntries(
        Object.entries(history.visitsBySchool).map(([id, visits]) => [
            id,
            visits.filter((visit) => {
                const event = {
                    ...visit,
                    event: visit.eventId,
                    occurredAt: visit.occurredAt ?? visit.date,
                }
                if (!isEarlierInspection(current, event)) {
                    return false
                }
                // The selected school uses the same pinned source as the answer tables.
                if (id === school.id && reference !== undefined) {
                    return (
                        Boolean(reference) &&
                        newestVisitFirst(event, reference) >= 0
                    )
                }
                return true
            }),
        ])
    )
    return {
        school: { ...school, learners: history.learners[school.id] ?? null },
        visits: [
            ...(visitsBySchool[school.id] ?? []),
            { date: day, values: mapInspectionValues(current) },
        ],
        clusterSchools: getClusterSchools({
            schools: history.schools,
            schoolId: school.id,
            visitsBySchool,
            learners: history.learners,
        }),
    }
}
