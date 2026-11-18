import { useDataQuery } from '@dhis2/app-runtime'
import { useMemo } from 'react'
import { BANJUL_DISTRICT, SCHOOL_INSPECTION_PROGRAM } from '@/api/config'
import { groupVisitsBySchool } from '@/utils/analytics/inspectionHistory'

// Reads what the analytics in the review step needs from DHIS2 (requirement 5):
// every completed inspection in the district with the answers, and the names
// of the schools. One request gives both the history of one school and the
// cluster comparison.
const historyQuery = {
    inspections: {
        resource: 'tracker/events',
        params: {
            program: SCHOOL_INSPECTION_PROGRAM,
            orgUnit: BANJUL_DISTRICT,
            orgUnitMode: 'DESCENDANTS',
            status: 'COMPLETED',
            fields: 'event,orgUnit,occurredAt,dataValues[dataElement,value]',
            order: 'occurredAt:desc',
            // Enough for the project. With more inspections than this,
            // the request must be paged like api/loadInspectionHistory.
            pageSize: 1000,
        },
    },
    // The name of the cluster, so the page can say which cluster it compares with
    cluster: {
        resource: `organisationUnits/${BANJUL_DISTRICT}`,
        params: { fields: 'displayName' },
    },
    // The schools assigned to the School Inspection program
    program: {
        resource: `programs/${SCHOOL_INSPECTION_PROGRAM}`,
        params: { fields: 'organisationUnits[id,displayName]' },
    },
}

// Example learner numbers, added by scripts/seedExampleInspections.mjs.
// Own request: if the numbers are missing, the rest still works.
const learnersQuery = {
    learners: { resource: 'dataStore/school-inspection/exampleLearners' },
}

// Returns { loading, error, visitsBySchool, schools, learners, clusterName }
// visitsBySchool: { [schoolId]: [{ date, values }] }, oldest first
// schools: [{ id, displayName }] assigned to the inspection program
// learners: { [schoolId]: number }, empty if the numbers are not in DHIS2
// clusterName: e.g. "Banjul", null until it is loaded
const useInspectionHistory = () => {
    const { loading, error, data } = useDataQuery(historyQuery)
    const learners = useDataQuery(learnersQuery)

    const visitsBySchool = useMemo(() => {
        const response = data?.inspections
        // Newer DHIS2 versions call the list "events", older ones "instances"
        return groupVisitsBySchool(
            response?.events ?? response?.instances ?? []
        )
    }, [data])

    return {
        loading: loading || learners.loading,
        error,
        visitsBySchool,
        schools: data?.program?.organisationUnits ?? [],
        learners: learners.data?.learners ?? {},
        clusterName: data?.cluster?.displayName ?? null,
    }
}

export default useInspectionHistory
