import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { loadInspectionReport } from '../api/inspectionReports.js'

// Read report details only after the matching completed inspection was checked.
export const useInspectionReport = (eventId, schoolId, enabled) => {
    const engine = useDataEngine()
    const [result, setResult] = useState({ key: null, state: 'loading' })
    const key = `${schoolId}:${eventId}`
    useEffect(() => {
        if (!enabled) {
            return undefined
        }
        const controller = new AbortController()
        loadInspectionReport(engine, { eventId, schoolId }, controller.signal)
            .then((report) => {
                if (!controller.signal.aborted) {
                    setResult({
                        key,
                        state: report ? 'ready' : 'missing',
                        report,
                    })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key, state: 'error' })
                }
            })
        return () => controller.abort()
    }, [engine, eventId, schoolId, enabled, key])
    return result.key === key ? result : { state: 'loading' }
}
