// Use the same saved-count and earlier-year selection as the separate resource page.
import { getResourceGroups } from './resourceCountConfig.js'
import {
    getRegistrationCounts,
    getResourceCombosFromElements,
} from './resourceCountRegistration.js'

export const prepareStepResourceCounts = (data, year, schoolId) => {
    const resources = getResourceGroups().flatMap(({ resources }) => resources)
    const combosByResource = getResourceCombosFromElements(
        data?.dataElements?.dataElements ?? []
    )
    // Match the school, resource and category. Never fill gaps with another year's categories.
    const { current: savedValues, previous } = getRegistrationCounts(
        data?.dataValues?.dataValues ?? [],
        { schoolId, year, combos: combosByResource }
    )
    const currentTotals = Object.fromEntries(
        resources.map(({ id }) => {
            const values = Object.values(savedValues[id])
            return [
                id,
                values.length > 0
                    ? values.reduce((sum, value) => sum + Number(value), 0)
                    : null,
            ]
        })
    )

    // A recorded zero is still a saved count. Missing values stay null.
    const alreadyFilled = Object.values(currentTotals).some(
        (value) => value !== null
    )
    const counts = Object.fromEntries(
        resources.map(({ id }) => [
            id,
            [previous.totals[id] ?? null, currentTotals[id]],
        ])
    )

    return {
        currentTotals,
        previousYear: previous.year,
        previousYears: previous.years,
        previousTotals: previous.totals,
        previousCombos: previous.combos,
        combosByResource,
        alreadyFilled,
        savedValues,
        counts,
    }
}
