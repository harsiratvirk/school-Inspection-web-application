import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { loadCompletedInspection } from '../api/loadCompletedInspection.js'

// Load a completed inspection and track its loading state.
export const useCompletedInspection = (eventId, schoolId) => {
    const engine = useDataEngine()
    const [result, setResult] = useState({ state: 'loading', key: null })

    // // Only fetch data when both IDs have a valid DHIS2 format.
    const validIds = [eventId, schoolId].every((id) =>
        /^[A-Za-z][A-Za-z0-9]{10}$/.test(id ?? '')
    )
    const key = validIds ? `${schoolId}:${eventId}` : null

    useEffect(() => {
        if (!key) {
            return undefined
        }

        // Cancel outdated requests when the selected inspection changes.
        const controller = new AbortController()
        loadCompletedInspection(
            engine,
            { eventId, schoolId },
            controller.signal
        )
            .then((inspection) => {
                if (!controller.signal.aborted) {
                    setResult({ key, state: 'ready', inspection })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key, state: 'error' })
                }
            })
        return () => controller.abort()
    }, [engine, eventId, schoolId, key])

    if (!key) {
        return { state: 'error' }
    }
    // // Prevent showing answers from a previous visit while a new one loads.
    return result.key === key ? result : { state: 'loading' }
}
