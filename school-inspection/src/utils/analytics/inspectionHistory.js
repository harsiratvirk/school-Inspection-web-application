import { newestVisitFirst } from '../inspectionReview/inspectionComparison.js'

// Turns the inspections from DHIS2 into what the analytics needs (requirement 5).
// A visit is { date, values }, where values is { [dataElementId]: value },
// the same shape as the answers in the inspection form.

// One DHIS2 event -> one visit
const toVisit = (event) => ({
    eventId: event.event,
    occurredAt: event.occurredAt,
    createdAt: event.createdAt,
    date: (event.occurredAt ?? '').slice(0, 10),
    values: Object.fromEntries(
        (event.dataValues ?? []).map(({ dataElement, value }) => [
            dataElement,
            value,
        ])
    ),
})

// All events -> { [schoolId]: visits }, oldest first
export const groupVisitsBySchool = (events) => {
    const bySchool = {}
    const ordered = [...events].sort(newestVisitFirst).reverse()
    ordered.forEach((event) => {
        bySchool[event.orgUnit] ??= []
        bySchool[event.orgUnit].push(toVisit(event))
    })
    return bySchool
}

// The latest visit for every other school, for the cluster comparison.
// Schools without any inspection are left out.
// learners: { [schoolId]: number }
export const getClusterSchools = ({
    schools,
    schoolId,
    visitsBySchool,
    learners,
}) =>
    schools
        .filter((school) => school.id !== schoolId)
        .map((school) => {
            const visits = visitsBySchool[school.id] ?? []
            const latest = visits[visits.length - 1]
            return latest
                ? {
                      id: school.id,
                      displayName: school.displayName,
                      learners: learners[school.id] ?? null,
                      values: latest.values,
                  }
                : null
        })
        .filter(Boolean)
