// Sort schools by inspection history and name.

import { getInspectionSummary } from './inspectionHistory.js'

// Sort schools alphabetically, using the ID if names are identical.
export const compareSchoolNames = (a, b) =>
    a.displayName.localeCompare(b.displayName, undefined, {
        sensitivity: 'base',
    }) || a.id.localeCompare(b.id)

// Connect the latest completed inspection to each school and sort by priority.
export const prepareSchoolsWithHistory = (
    schools,
    events,
    now = new Date()
) => {
    const latest = new Map()
    const history = new Map()

    // Find the latest completed inspection with a valid date for each school.
    for (const event of events) {
        if (event.status !== 'COMPLETED' || event.deleted) {
            continue
        }
        const summary = getInspectionSummary(event, now)
        history.set(event.orgUnit, [
            ...(history.get(event.orgUnit) ?? []),
            event,
        ])
        const previous = latest.get(event.orgUnit)

        // Keep the newer inspection, preferring known dates over missing dates.
        if (
            !previous ||
            (summary.date &&
                (!previous.summary.date ||
                    summary.date > previous.summary.date))
        ) {
            latest.set(event.orgUnit, { event, summary })
        }
    }
    // The earlier inspections decide which type is possible, so rebuild each summary with them.
    for (const [schoolId, { event }] of latest) {
        latest.set(schoolId, {
            event,
            summary: getInspectionSummary(event, now, history.get(schoolId)),
        })
    }

    // Use today's calendar date when comparing inspection dates.
    const today = new Date(
        Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    )
        .toISOString()
        .slice(0, 10)

    // Lower numbers appear first in the school list.
    const priority = (inspection) => {
        // Schools eligible for follow-up come after older inspections.
        if (inspection.followUpPossible) {
            return 1
        }
        // Schools where a routine inspection is due are prioritized first.
        if (
            inspection.state === 'recorded' &&
            inspection.date &&
            inspection.date <= today
        ) {
            // A school that had a follow-up less than six months ago has to wait.
            return inspection.routinePossible === false ? 3 : 0
        }

        // Schools with no recorded completed inspections come next.
        if (inspection.state === 'none') {
            return 2
        }
        // Schools with missing, invalid, or future dates are placed last.
        return 4
    }

    // Add inspection information to each school and apply the sorting rules.
    return schools
        .map((school) => ({
            ...school,
            inspection: latest.get(school.id)?.summary ?? { state: 'none' },
        }))
        .sort((a, b) => {
            // Sort by inspection priority first.
            const group = priority(a.inspection) - priority(b.inspection)

            if (group !== 0) {
                return group
            }
            // Within the oldest-inspection group, show older dates first.
            if (priority(a.inspection) === 0) {
                const dates = a.inspection.date.localeCompare(b.inspection.date)

                if (dates !== 0) {
                    return dates
                }
            }

            // Use alphabetical order for schools with the same priority.
            return compareSchoolNames(a, b)
        })
}
