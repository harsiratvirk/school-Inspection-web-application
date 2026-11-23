import { compareResourceCounts, COUNT_STATUS } from './compareResourceCounts.js'
import { getResourceGroups } from './resourceCountConfig.js'

// Check only resources the inspector has edited in this form, never historical gaps.
export const getResourceCountQuality = (
    values,
    { activeResourceIds, combos, previous }
) =>
    getResourceGroups()
        .flatMap((group) => group.resources)
        .filter(({ id }) => activeResourceIds.includes(id))
        .flatMap((resource) => {
            const categories = combos[resource.id] ?? []
            const entered = values[resource.id] ?? {}
            if (
                !categories.some(
                    ({ id }) => entered[id] !== undefined && entered[id] !== ''
                )
            ) {
                return []
            }
            const missingIds = categories
                .filter(
                    ({ id }) => entered[id] === undefined || entered[id] === ''
                )
                .map(({ id }) => id)
            const changes = categories.flatMap((category) => {
                const value = entered[category.id]
                const last = previous.combos[resource.id]?.[category.id]
                // No matching historical value means no comparison, not a problem.
                if (!/^\d+$/.test(value ?? '') || !Number.isFinite(last)) {
                    return []
                }
                const comparison = compareResourceCounts(last, Number(value))
                if (
                    comparison.status !== COUNT_STATUS.INCREASE &&
                    comparison.status !== COUNT_STATUS.DECREASE
                ) {
                    return []
                }
                return [
                    {
                        comboId: category.id,
                        label: category.name,
                        previous: last,
                        current: Number(value),
                        year: previous.years?.[resource.id] ?? previous.year,
                        ...comparison,
                    },
                ]
            })
            return missingIds.length || changes.length
                ? [
                      {
                          resourceId: resource.id,
                          label: resource.label,
                          missingIds,
                          changes,
                      },
                  ]
                : []
        })
