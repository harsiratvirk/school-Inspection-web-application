import { useDataQuery } from '@dhis2/app-runtime'
import { useEffect, useMemo } from 'react'
import { CENSUS_DATA_SET } from '@/api/config'
// Example schools for the presentation (issue #13)
import { getDemoDataValues, getDemoSchools } from '@/utils/resourceCountDemo'

// Districts assigned to the logged-in user, with their schools as children.
// Same approach as the schools page (issue #13)
const schoolsQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,displayName,children[id,displayName]]',
        },
    },
}
// All census years for one school, as resources can have different latest years (issue #13)
const censusQuery = {
    census: {
        resource: 'dataValueSets.json',
        params: ({ orgUnit }) => ({
            dataSet: CENSUS_DATA_SET,
            orgUnit,
            startDate: '2015-01-01',
            endDate: `${new Date().getFullYear()}-12-31`,
        }),
    },
}

// A resource can have several rows per year, for example one per sex or condition.
// Adds them up, and keeps the two latest years for each resource (issue #13)
export const prepareCensus = (dataValues = []) => {
    const totals = {}

    dataValues.forEach(({ dataElement, period, value }) => {
        const number = Number(value)
        if (value === '' || !Number.isFinite(number)) {
            return
        }
        totals[dataElement] ??= {}
        totals[dataElement][period] =
            (totals[dataElement][period] ?? 0) + number
    })

    const records = {}
    Object.entries(totals).forEach(([dataElement, years]) => {
        const [latestYear, previousYear] = Object.keys(years).sort().reverse()
        records[dataElement] = {
            latest: { year: latestYear, value: years[latestYear] },
            previous: previousYear
                ? { year: previousYear, value: years[previousYear] }
                : undefined,
        }
    })
    return records
}

// Fetches the schools, and the census numbers for the selected school (issue #13)
const useResourceCensus = (schoolId) => {
    const schools = useDataQuery(schoolsQuery)
    const census = useDataQuery(censusQuery, { lazy: true })
    const { refetch } = census

    // Example schools use made-up numbers instead of the API (issue #13)
    const isDemo = getDemoSchools().some(({ id }) => id === schoolId)

    useEffect(() => {
        if (schoolId && !isDemo) {
            refetch({ orgUnit: schoolId })
        }
    }, [schoolId, isDemo, refetch])

    const censusByUid = useMemo(
        () =>
            prepareCensus(
                isDemo
                    ? getDemoDataValues(schoolId)
                    : census.data?.census?.dataValues
            ),
        [isDemo, schoolId, census.data]
    )
    // Flattens the districts into one school list, and keeps the district on each school (issue #13)
    const apiSchools = useMemo(() => {
        const districts = schools.data?.me?.organisationUnits ?? []
        return districts
            .flatMap((district) =>
                (district.children ?? []).map((school) => ({
                    id: school.id,
                    displayName: school.displayName,
                    parent: {
                        id: district.id,
                        displayName: district.displayName,
                    },
                }))
            )
            .sort((a, b) => a.displayName.localeCompare(b.displayName))
    }, [schools.data])   

    return {
        schools: [
            ...getDemoSchools(),
            ...apiSchools
        ],
        schoolsLoading: schools.loading,
        schoolsError: schools.error,
        censusByUid,
        censusLoading: isDemo ? false : census.loading,
        censusError: isDemo ? undefined : census.error,
        isDemo,
    }
}

export default useResourceCensus