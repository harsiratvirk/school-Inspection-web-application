import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { loadAnalyticsHistory } from '../api/loadAnalyticsHistory.js'
import { groupVisitsBySchool } from '../utils/analytics/inspectionHistory.js'

// The graphs follow the same school and visit date as the answer review.
const useInspectionHistory = (schoolId, day) => {
    const engine = useDataEngine()
    const key = `${schoolId}:${day}`
    const [result, setResult] = useState({ key: null })
    useEffect(() => {
        if (!schoolId || !day) {
            return undefined
        }
        const controller = new AbortController()
        loadAnalyticsHistory(engine, { schoolId, day }, controller.signal)
            .then(({ events, schools, learners, clusterName }) => {
                if (!controller.signal.aborted) {
                    setResult({
                        key,
                        visitsBySchool: groupVisitsBySchool(events),
                        schools,
                        learners,
                        clusterName,
                    })
                }
            })
            .catch((error) => {
                if (!controller.signal.aborted) {
                    setResult({ key, error })
                }
            })
        return () => controller.abort()
    }, [engine, schoolId, day, key])
    const ready = result.key === key
    return {
        loading: Boolean(schoolId && day) && !ready,
        error: ready ? result.error : null,
        visitsBySchool: ready ? (result.visitsBySchool ?? {}) : {},
        schools: ready ? (result.schools ?? []) : [],
        learners: ready ? (result.learners ?? {}) : {},
        // e.g. "Banjul", null while loading or when it could not be read
        clusterName: ready ? (result.clusterName ?? null) : null,
    }
}
export default useInspectionHistory
