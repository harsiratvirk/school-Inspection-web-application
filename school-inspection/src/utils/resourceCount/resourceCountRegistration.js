// Prepare category values for the selected school and year without deleting empty fields.
import i18n from '@dhis2/d2-i18n'
import { getResourceGroups } from './resourceCountConfig.js'

const resources = () =>
    getResourceGroups().flatMap(({ resources }) => resources)

export const getRegistrationProblem = (dataSet, schoolId) => {
    if (!dataSet?.organisationUnits?.some(({ id }) => id === schoolId)) {
        return i18n.t('Resource counting is not available for this school.')
    }
    if (dataSet.access?.data?.write !== true) {
        return i18n.t(
            'You do not have permission to save resource counts for this school.'
        )
    }
    if (dataSet.periodType !== 'Yearly') {
        return i18n.t('This data set does not support annual resource counts.')
    }
    return null
}

export const getResourceCombosFromElements = (dataElements) => {
    const elements = new Map(
        dataElements.map((element) => [element.id, element])
    )
    return Object.fromEntries(
        resources().map(({ id, censusUid }) => [
            id,
            (
                elements.get(censusUid)?.categoryCombo?.categoryOptionCombos ??
                []
            ).map(({ id, displayName }) => ({ id, name: displayName })),
        ])
    )
}

export const getResourceCombos = (dataSet) =>
    getResourceCombosFromElements(
        (dataSet?.dataSetElements ?? []).map(({ dataElement }) => dataElement)
    )

// Keep categories separate, including recorded zeroes. Missing categories stay empty.
export const getRegistrationCounts = (
    dataValues,
    { schoolId, year, combos }
) => {
    const current = {}
    const previous = { year: null, years: {}, totals: {}, combos: {} }
    for (const resource of resources()) {
        const allowed = new Set((combos[resource.id] ?? []).map(({ id }) => id))
        const byYear = {}
        for (const item of dataValues ?? []) {
            if (
                item.orgUnit !== schoolId ||
                item.dataElement !== resource.censusUid ||
                !/^\d{4}$/.test(String(item.period)) ||
                Number(item.period) > year ||
                !allowed.has(item.categoryOptionCombo) ||
                !/^\d+$/.test(String(item.value))
            ) {
                continue
            }
            byYear[item.period] ??= {}
            byYear[item.period][item.categoryOptionCombo] = String(item.value)
        }
        current[resource.id] = byYear[year] ?? {}
        const earlier = Object.keys(byYear)
            .map(Number)
            .filter((value) => value < year)
            .sort((a, b) => b - a)[0]
        if (earlier) {
            previous.years[resource.id] = earlier
            previous.combos[resource.id] = Object.fromEntries(
                Object.entries(byYear[earlier]).map(([id, value]) => [
                    id,
                    Number(value),
                ])
            )
            previous.totals[resource.id] = Object.values(
                previous.combos[resource.id]
            ).reduce((sum, value) => sum + value, 0)
            previous.year = Math.max(previous.year ?? earlier, earlier)
        }
    }
    return { current, previous }
}

// True when a field holds a value that differs from the saved count. Empty fields
// never delete saved counts, so they are not changes.
export const hasUnsavedEntries = (values, current) =>
    Object.entries(values ?? {}).some(([resourceId, byCombo]) =>
        Object.entries(byCombo ?? {}).some(([comboId, value]) => {
            const entered = String(value ?? '').trim()
            const saved = current?.[resourceId]?.[comboId]
            return (
                entered !== '' &&
                (saved === undefined ||
                    !/^\d+$/.test(entered) ||
                    Number(entered) !== Number(saved))
            )
        })
    )

// Save known categories only. Empty fields never delete stored counts.
export const prepareRegistration = (values, current, combos) => {
    const changes = []
    let hasCounts = false
    const counts = {}
    const resourceIds = []
    for (const resource of resources()) {
        const allowed = combos[resource.id] ?? []
        const entries = Object.entries(values[resource.id] ?? {}).filter(
            ([, value]) => value !== ''
        )
        if (
            (entries.length > 0 && allowed.length === 0) ||
            entries.some(
                ([id, value]) =>
                    !allowed.some((combo) => combo.id === id) ||
                    !/^\d+$/.test(String(value))
            )
        ) {
            throw new Error(
                i18n.t(
                    'Enter whole numbers, 0 or more, in the available resource fields.'
                )
            )
        }
        hasCounts = hasCounts || entries.length > 0
        if (
            !entries.some(
                ([id, value]) =>
                    String(Number(value)) !==
                    String(Number(current[resource.id]?.[id]))
            )
        ) {
            continue
        }
        resourceIds.push(resource.id)
        counts[resource.id] = entries.reduce(
            (sum, [, value]) => sum + Number(value),
            0
        )
        for (const [id, value] of entries) {
            if (
                String(Number(value)) !==
                String(Number(current[resource.id]?.[id]))
            ) {
                changes.push({
                    dataElement: resource.censusUid,
                    categoryOptionCombo: id,
                    value: String(Number(value)),
                })
            }
        }
    }
    return { changes, hasCounts, totals: counts, resourceIds }
}
