// Load counts for the selected school. Local examples use their own data instead.
import { useDataQuery } from '@dhis2/app-runtime'
import { useEffect, useMemo, useState } from 'react'
import { resourceCountSchoolsQuery } from '../api/resourceCountRegistration.js'
import { prepareCensus } from '../utils/resourceCount/prepareCensus.js'
import { RESOURCE_HISTORY_START_YEAR } from '../utils/resourceCount/resourceCountConfig.js'
import {
    getDemoDataValues,
    getDemoSchools,
} from '../utils/resourceCount/resourceCountDemo.js'
import { CENSUS_DATA_SET } from '@/api/config'
// Resources may have different last recorded years.
const censusQuery = {
    census: {
        resource: 'dataValueSets.json',
        params: ({ orgUnit }) => ({
            dataSet: CENSUS_DATA_SET,
            orgUnit,
            startDate: `${RESOURCE_HISTORY_START_YEAR}-01-01`,
            endDate: `${new Date().getFullYear()}-12-31`,
        }),
    },
}

// Keep this export so existing imports still work.
export { prepareCensus } from '../utils/resourceCount/prepareCensus.js'

// Load the school list and the selected school counts.
const useResourceCensus = (schoolId) => {
    const schools = useDataQuery(resourceCountSchoolsQuery)
    const census = useDataQuery(censusQuery, { lazy: true })
    const { refetch } = census
    const [loadedSchoolId, setLoadedSchoolId] = useState(null)
    // Presentation examples use local counts and never read or save school data.
    const demoSchools = getDemoSchools()
    const isDemo = demoSchools.some(({ id }) => id === schoolId)

    const apiSchools = useMemo(() => {
        if (schools.loading || schools.error) {
            return []
        }
        const assignedIds = new Set(
            (schools.data?.dataSet?.organisationUnits ?? []).map(({ id }) => id)
        )
        const districts = schools.data?.me?.organisationUnits ?? []
        return districts
            .flatMap((district) =>
                (district.children ?? [])
                    .filter(({ id }) => assignedIds.has(id))
                    .map((school) => ({
                        id: school.id,
                        displayName: school.displayName,
                        parent: {
                            id: district.id,
                            displayName: district.displayName,
                        },
                    }))
            )
            .sort((a, b) => a.displayName.localeCompare(b.displayName))
    }, [schools.data, schools.loading, schools.error])
    // Navigation state must not bypass the same assignment check as the selector.
    const selectedSchoolAllowed = apiSchools.some(({ id }) => id === schoolId)

    useEffect(() => {
        let active = true
        if (selectedSchoolAllowed) {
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
    }, [schoolId, selectedSchoolAllowed, refetch])

    const censusByUid = useMemo(
        () =>
            prepareCensus(
                isDemo
                    ? getDemoDataValues(schoolId)
                    : selectedSchoolAllowed && loadedSchoolId === schoolId
                      ? census.data?.census?.dataValues
                      : []
            ),
        [isDemo, selectedSchoolAllowed, schoolId, census.data, loadedSchoolId]
    )

    return {
        schools: [...demoSchools, ...apiSchools],
        schoolsLoading: schools.loading,
        schoolsError: schools.error,
        censusByUid,
        censusLoading:
            selectedSchoolAllowed &&
            (census.loading || loadedSchoolId !== schoolId),
        dataValues:
            selectedSchoolAllowed && loadedSchoolId === schoolId
                ? (census.data?.census?.dataValues ?? [])
                : [],
        // Read-only chart history also supports the existing isolated example schools.
        historyDataValues: isDemo
            ? getDemoDataValues(schoolId)
            : selectedSchoolAllowed && loadedSchoolId === schoolId
              ? (census.data?.census?.dataValues ?? [])
              : [],
        refresh: () =>
            selectedSchoolAllowed
                ? refetch({ orgUnit: schoolId })
                : Promise.resolve(),
        censusError: selectedSchoolAllowed ? census.error : undefined,
        isDemo,
    }
}

export default useResourceCensus
