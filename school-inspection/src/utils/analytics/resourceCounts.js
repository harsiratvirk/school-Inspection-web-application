import { compareResourceCounts } from '../compareResourceCounts.js'
import { hasEnteredResourceCounts } from '../inspectionReview/resourceCountHistory.js'

// Resource count in the analytics (requirement 5, reusing requirement 2).
// Pure functions: everything is passed in, so they can be tested without DHIS2.

// The review step's resource data -> { counts: { [resourceId]: [previous, latest] }, year }
// - records: census per resource, { [censusUid]: { latest, previous } }
//   (resourceHistory.records from useReviewComparisons)
// - values: the counts typed in step 4 this visit, { [resourceId]: '12' }, or undefined
// - year: the year of this visit
// - resources: [{ id, censusUid }] from getResourceGroups()
// With new counts, this visit's count is compared with the latest census year,
// the same way as the resource table in "1. Check answers".
// Without new counts, the two latest census years are compared.
// Returns null when there is nothing to show.
export const toResourceCounts = ({ records, values, year, resources }) => {
    const hasNewCounts = hasEnteredResourceCounts(values)
    const counts = {}
    // Resources can have different latest years; keep both years with each count.
    const years = {}
    let countYear = hasNewCounts ? year : null

    resources.forEach((resource) => {
        const record = records?.[resource.censusUid]
        if (hasNewCounts) {
            const raw = values?.[resource.id]
            const entered =
                raw != null && String(raw).trim() !== '' ? Number(raw) : null
            if (entered !== null) {
                counts[resource.id] = [record?.latest?.value ?? null, entered]
                years[resource.id] = [record?.latest?.year ?? null, year]
            }
        } else if (record?.latest) {
            counts[resource.id] = [
                record.previous?.value ?? null,
                record.latest.value,
            ]
            years[resource.id] = [
                record.previous?.year ?? null,
                record.latest.year,
            ]
            const recordYear = Number(record.latest.year)
            countYear = Math.max(countYear ?? recordYear, recordYear)
        }
    })

    return Object.keys(counts).length > 0
        ? { counts, year: countYear, years, hasNewCounts }
        : null
}

// One row per resource with a latest count, with the same change text and
// status as the resource count step.
// rows: [{ id, label, previous, latest, status, changeText }]
export const getResourceComparison = (counts, resources, years = {}) =>
    resources
        .filter((resource) => counts[resource.id]?.[1] != null)
        .map((resource) => {
            const [previous, latest] = counts[resource.id]
            return {
                ...resource,
                previous,
                latest,
                previousYear: years[resource.id]?.[0] ?? null,
                latestYear: years[resource.id]?.[1] ?? null,
                ...compareResourceCounts(previous, latest),
            }
        })
