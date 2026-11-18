import { prepareCensus } from '../prepareCensus.js'

// Keep yearly values for this school, then group them by resource.
export const getResourceCountHistory = (
    response,
    { schoolId, year, hasDraftCounts }
) => {
    if (!Array.isArray(response?.dataValues)) {
        throw new Error('Unexpected resource count response')
    }
    // Compare new counts with earlier years.
    // Without new counts, use the last two recorded years.
    const lastYear = hasDraftCounts ? year - 1 : year
    const values = response.dataValues.filter(
        (item) =>
            item.orgUnit === schoolId &&
            !item.deleted &&
            /^\d{4}$/.test(item.period) &&
            Number(item.period) <= lastYear &&
            item.value != null &&
            String(item.value).trim() !== ''
    )
    return prepareCensus(values)
}

// An empty form is not a new count. A typed zero is a real value.
export const hasEnteredResourceCounts = (values) =>
    Object.values(values ?? {}).some(
        (value) => value != null && String(value).trim() !== ''
    )
