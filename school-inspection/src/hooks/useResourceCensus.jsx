import { useDataQuery } from '@dhis2/app-runtime'
import { useEffect, useMemo } from 'react'
import { BANJUL_DISTRICT, CENSUS_DATA_SET } from '@/api/config'

// All schools in the district, for the school select (issue #13)
const schoolsQuery = {
    schools: {
        resource: 'organisationUnits',
        params: {
            fields: ['id', 'displayName'],
            filter: `parent.id:eq:${BANJUL_DISTRICT}`,
            order: 'displayName:asc',
            pageSize: 200,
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

    useEffect(() => {
        if (schoolId) {
            refetch({ orgUnit: schoolId })
        }
    }, [schoolId, refetch])

    const censusByUid = useMemo(
        () => prepareCensus(census.data?.census?.dataValues),
        [census.data]
    )

    return {
        schools: schools.data?.schools?.organisationUnits ?? [],
        schoolsLoading: schools.loading,
        schoolsError: schools.error,
        censusByUid,
        censusLoading: census.loading,
        censusError: census.error,
    }
}

export default useResourceCensus