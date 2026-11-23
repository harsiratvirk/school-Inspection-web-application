import { toResourceCounts } from './analytics/resourceCounts.js'
import { compareResourceCounts, COUNT_STATUS } from './compareResourceCounts.js'
import { getResourceGroups } from './resourceCountConfig.js'

// Keep the overview's empty-record distinctions while reusing the count rules.
export const RESOURCE_OVERVIEW_STATUS = {
    ...COUNT_STATUS,
    ONE_RECORD: 'oneRecord',
    NO_DATA: 'noData',
}

const compareRecord = (record) => {
    if (!record) {
        return {
            status: RESOURCE_OVERVIEW_STATUS.NO_DATA,
            changeText: '\u2013',
        }
    }
    if (!record.previous) {
        return {
            status: RESOURCE_OVERVIEW_STATUS.ONE_RECORD,
            changeText: '\u2013',
        }
    }
    return compareResourceCounts(record.previous.value, record.latest.value)
}

export const getResourceOverview = (
    records,
    resourceGroups = getResourceGroups()
) => {
    const groups = resourceGroups.map((group) => ({
        ...group,
        rows: group.resources.map((resource) => {
            const record = records[resource.censusUid]
            return { ...resource, record, ...compareRecord(record) }
        }),
    }))
    const rows = groups.flatMap(({ rows }) => rows)
    return {
        groups,
        flaggedCount: rows.filter(
            ({ status }) =>
                status === COUNT_STATUS.DECREASE ||
                status === COUNT_STATUS.INCREASE
        ).length,
        comparedCount: rows.filter(({ record }) => record?.previous).length,
        hasData: rows.some(({ record }) => record),
        resourceCounts: toResourceCounts({ records, resources: rows }),
    }
}
