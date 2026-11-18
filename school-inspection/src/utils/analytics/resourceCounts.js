import { compareResourceCounts } from '../compareResourceCounts'

// Resource count in the analytics (requirement 5, reusing requirement 2).
// Pure functions: the resources list is passed in, so the functions can be
// tested without the DHIS2 config.

// Census numbers from useResourceCensus -> what the analytics needs.
// censusByUid: { [censusUid]: { latest: { year, value }, previous?: { year, value } } }
// resources: [{ id, censusUid }], from getResourceGroups()
// Returns { counts: { [resourceId]: [previous, latest] }, year }, or null when
// the school has no census numbers.
export const toResourceCounts = (censusByUid, resources) => {
    const counts = {}
    let year = null

    resources.forEach((resource) => {
        const record = censusByUid?.[resource.censusUid]
        if (!record) {
            return
        }
        counts[resource.id] = [
            record.previous?.value ?? null,
            record.latest.value,
        ]
        const recordYear = Number(record.latest.year)
        year = Math.max(year ?? recordYear, recordYear)
    })

    return Object.keys(counts).length > 0 ? { counts, year } : null
}

// One row per resource that has a number this year or last year, with the
// change from the resource count step (same text and status as there).
// rows: [{ id, label, previous, latest, status, changeText }]
export const getResourceComparison = (counts, resources) =>
    resources
        .filter((resource) => counts[resource.id])
        .map((resource) => {
            const [previous, latest] = counts[resource.id]
            return {
                ...resource,
                previous,
                latest,
                ...compareResourceCounts(previous, latest),
            }
        })
