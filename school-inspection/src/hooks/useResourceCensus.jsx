import { useDataQuery } from '@dhis2/app-runtime'
import { useEffect, useMemo, useState } from 'react'
import { prepareCensus } from '../utils/prepareCensus.js'
import { CENSUS_DATA_SET } from '@/api/config'
// Example schools use local demo data.
import { getDemoDataValues, getDemoSchools } from '@/utils/resourceCountDemo'

// Get the user districts and their schools.
const schoolsQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,displayName,children[id,displayName]]',
        },
    },
}
// Resources may have different last recorded years.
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

// Keep this export so existing imports still work.
export { prepareCensus } from '../utils/prepareCensus.js'

// Load the school list and the selected school counts.
const useResourceCensus = (schoolId) => {
    const schools = useDataQuery(schoolsQuery)
    const census = useDataQuery(censusQuery, { lazy: true })
    const { refetch } = census
    const [loadedSchoolId, setLoadedSchoolId] = useState(null)

    // Demo schools do not use real DHIS2 data.
    const isDemo = getDemoSchools().some(({ id }) => id === schoolId)

    useEffect(() => {
        let active = true
        if (schoolId && !isDemo) {
            refetch({ orgUnit: schoolId })
                .then(() => {
                    if (active) {
                        setLoadedSchoolId(schoolId)
                    }
                })
                .catch(() => {
                    if (active) {
                        setLoadedSchoolId(schoolId)
                    }
                })
        }
        return () => {
            active = false
        }
    }, [schoolId, isDemo, refetch])

    const censusByUid = useMemo(
        () =>
            prepareCensus(
                isDemo
                    ? getDemoDataValues(schoolId)
                    : loadedSchoolId === schoolId
                      ? census.data?.census?.dataValues
                      : []
            ),
        [isDemo, schoolId, census.data, loadedSchoolId]
    )
    // Make one school list and keep each school district.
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
        schools: [...getDemoSchools(), ...apiSchools],
        schoolsLoading: schools.loading,
        schoolsError: schools.error,
        censusByUid,
        censusLoading: isDemo
            ? false
            : Boolean(schoolId) &&
              (census.loading || loadedSchoolId !== schoolId),
        dataValues:
            !isDemo && loadedSchoolId === schoolId
                ? (census.data?.census?.dataValues ?? [])
                : [],
        refresh: () => refetch({ orgUnit: schoolId }),
        censusError: isDemo ? undefined : census.error,
        isDemo,
    }
}

export default useResourceCensus
