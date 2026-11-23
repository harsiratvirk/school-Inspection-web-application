// Prepare annual counts for the inspection step. All resources share the same earlier year.
import { getResourceGroups } from './resourceCountConfig.js'
import { getResourceCombosFromElements } from './resourceCountRegistration.js'

const getResources = () =>
    getResourceGroups().flatMap(({ resources }) => resources)

// Group saved values by resource ID, year and category ID.
const indexDataValues = (dataValues) => {
    const index = {}
    dataValues.forEach(
        ({ dataElement, period, categoryOptionCombo, value }) => {
            if (!index[dataElement]) {
                index[dataElement] = {}
            }
            if (!index[dataElement][period]) {
                index[dataElement][period] = {}
            }
            index[dataElement][period][categoryOptionCombo] = Number(value)
        }
    )
    return index
}

// Add the categories for each resource. No record stays null, not zero.
const totalsForYear = (index, year) =>
    Object.fromEntries(
        getResources().map((resource) => {
            const byCombo = index[resource.censusUid]?.[String(year)]
            return [
                resource.id,
                byCombo
                    ? Object.values(byCombo).reduce((sum, v) => sum + v, 0)
                    : null,
            ]
        })
    )

// Keep category IDs so the entry form can show and save each value separately.
const combosForYear = (index, year) =>
    Object.fromEntries(
        getResources().map((resource) => [
            resource.id,
            index[resource.censusUid]?.[String(year)] ?? {},
        ])
    )

// Find the latest earlier year with resource data, even if some years are missing.
const findPreviousYear = (dataValues, year) => {
    const years = dataValues
        .map((dv) => Number(dv.period))
        .filter((period) => period < year)
    return years.length > 0 ? Math.max(...years) : null
}

// This step uses one earlier year for all resources.
// The standalone page finds an earlier year for each resource separately.
export const prepareStepResourceCounts = (data, year) => {
    // The dataset also contains other data. Keep only the configured resources.
    const resourceUids = new Set(getResources().map((r) => r.censusUid))
    const dataValues = (data?.dataValues?.dataValues ?? []).filter((dv) =>
        resourceUids.has(dv.dataElement)
    )
    const index = indexDataValues(dataValues)
    const currentTotals = totalsForYear(index, year)
    const previousYear = findPreviousYear(dataValues, year)
    const previousTotals = previousYear
        ? totalsForYear(index, previousYear)
        : {}
    const previousCombos = previousYear
        ? combosForYear(index, previousYear)
        : {}
    const combosByResource = getResourceCombosFromElements(
        data?.dataElements?.dataElements ?? []
    )

    // Any recorded value, including zero, opens the existing-count view.
    const alreadyFilled = Object.values(currentTotals).some(
        (value) => value !== null
    )

    const savedValues = Object.fromEntries(
        Object.entries(combosForYear(index, year)).map(([id, byCombo]) => [
            id,
            Object.fromEntries(
                Object.entries(byCombo).map(([combo, value]) => [
                    combo,
                    String(value),
                ])
            ),
        ])
    )

    // The comparison table expects the earlier count before the current count.
    const counts = Object.fromEntries(
        getResources().map((resource) => [
            resource.id,
            [previousTotals[resource.id] ?? null, currentTotals[resource.id]],
        ])
    )

    return {
        currentTotals,
        previousYear,
        previousTotals,
        previousCombos,
        combosByResource,
        alreadyFilled,
        savedValues,
        counts,
    }
}
