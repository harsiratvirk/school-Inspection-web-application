import { useDataQuery } from '@dhis2/app-runtime'
import { useMemo } from 'react'

// The two clusters in Region 1 (level 3 in the organisation unit hierarchy).
// Schools are the level below.
// TODO: show only the inspector's own cluster when decided how to find it
const BANJUL_CLUSTER_ID = 'RlPlK44dtoo'
const KANIFING_CLUSTER_ID = 'Bp3y61WbHwn'
const SCHOOL_INSPECTION_PROGRAM_ID = 'UxK2o06ScIe'

const eventsQuery = (orgUnit) => ({
    resource: 'tracker/events',
    params: {
        program: SCHOOL_INSPECTION_PROGRAM_ID,
        orgUnit,
        orgUnitMode: 'DESCENDANTS',
        fields: ['orgUnit', 'occurredAt'],
        order: 'occurredAt:desc',
        pageSize: 1000,
    },
})

const query = {
    schools: {
        resource: 'organisationUnits',
        params: {
            fields: ['id', 'displayName', 'parent[displayName]'],
            filter: `parent.id:in:[${BANJUL_CLUSTER_ID},${KANIFING_CLUSTER_ID}]`,
            order: 'displayName:asc',
            pageSize: 1000,
        },
    },
    banjulEvents: eventsQuery(BANJUL_CLUSTER_ID),
    kanifingEvents: eventsQuery(KANIFING_CLUSTER_ID),
}

// The name of the list in the response differs between DHIS2 versions
const getEvents = (response) => response?.events ?? response?.instances ?? []

// A follow-up visit is for a school inspected within the last six months (see the case)
const isWithinSixMonths = (date, today) => {
    const sixMonthsAgo = new Date(today)
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    return date >= sixMonthsAgo
}

// Schools needing a routine visit come first: never inspected, then longest since last visit
const byPriority = (a, b) => {
    if (a.visitType !== b.visitType) {
        return a.visitType === 'routine' ? -1 : 1
    }
    return (a.lastInspection ?? 0) - (b.lastInspection ?? 0)
}

export const prepareSchools = (schools, events, today = new Date()) => {
    const latestBySchool = new Map()
    events.forEach(({ orgUnit, occurredAt }) => {
        const date = new Date(occurredAt)
        if (!latestBySchool.has(orgUnit) || date > latestBySchool.get(orgUnit)) {
            latestBySchool.set(orgUnit, date)
        }
    })

    return schools
        .map(({ id, displayName, parent }) => {
            const lastInspection = latestBySchool.get(id) ?? null
            return {
                id,
                name: displayName,
                area: parent?.displayName ?? '',
                lastInspection,
                visitType:
                    lastInspection && isWithinSixMonths(lastInspection, today)
                        ? 'follow-up'
                        : 'routine',
            }
        })
        .sort(byPriority)
}

// Fetches the schools and their inspections for the "Schools to visit" list (issue #4)
const useDashboardSchools = () => {
    const { loading, error, data } = useDataQuery(query)

    const schools = useMemo(
        () =>
            data
                ? prepareSchools(data.schools.organisationUnits, [
                      ...getEvents(data.banjulEvents),
                      ...getEvents(data.kanifingEvents),
                  ])
                : [],
        [data]
    )

    return { loading, error, schools }
}

export default useDashboardSchools