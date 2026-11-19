import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { loadLatestSchoolInspection } from '../api/loadInspectionReview.js'

// Changing the visit date must not replace the school's latest recommendations.
export const useLatestInspection = (schoolId) => {
    const engine = useDataEngine()
    const [result, setResult] = useState({ schoolId: null, state: 'loading' })
    useEffect(() => {
        if (!schoolId) {
            return undefined
        }
        const controller = new AbortController()
        loadLatestSchoolInspection(engine, schoolId, controller.signal)
            .then((event) => {
                if (!controller.signal.aborted) {
                    setResult({ schoolId, state: 'ready', event })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ schoolId, state: 'error' })
                }
            })
        return () => controller.abort()
    }, [engine, schoolId])
    return result.schoolId === schoolId ? result : { state: 'loading' }
}
