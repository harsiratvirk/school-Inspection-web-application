import {
    getVisitDay,
    mapInspectionValues,
} from '../inspectionReview/inspectionComparison.js'
import { getClusterSchools } from './inspectionHistory.js'

// Append the exact reviewed visit, not whichever saved event happens to be newest.
export const prepareReviewAnalytics = (current, school, history) => {
    const day = getVisitDay(current.occurredAt)
    const visitsBySchool = Object.fromEntries(
        Object.entries(history.visitsBySchool).map(([id, visits]) => [
            id,
            visits.filter(
                (visit) =>
                    visit.date &&
                    visit.date < day &&
                    visit.eventId !== current.event
            ),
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
