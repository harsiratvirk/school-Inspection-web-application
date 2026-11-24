// Load district history for school selection, or only one chosen school.

import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { loadInspectionHistory } from '../api/loadInspectionHistory.js'

export const useSchoolInspections = (
    districts,
    { schoolId, enabled = true } = {}
) => {
    // Get the DHIS2 data engine for fetching inspection history.
    const engine = useDataEngine()
    // Include both the IDs and scope so old results cannot appear for a new selection.
    const orgUnitMode = schoolId ? 'SELECTED' : 'DESCENDANTS'
    let orgUnitIds = districts.map(({ id }) => id)
    if (!enabled) {
        orgUnitIds = []
    } else if (schoolId) {
        orgUnitIds = [schoolId]
    }
    const scopeKey = [...new Set(orgUnitIds)].sort().join(',')
    const requestKey = `${orgUnitMode}:${scopeKey}`
    // Store the inspection history and its loading state.
    const [result, setResult] = useState({
        key: null,
        state: 'loading',
        events: [],
    })

    // Fetch inspection history when the district key changes.
    useEffect(() => {
        if (!scopeKey) {
            return undefined
        }
        // Use an AbortController to cancel the fetch if the component unmounts or the district key changes.
        const controller = new AbortController()
        loadInspectionHistory(
            engine,
            { orgUnitIds: scopeKey.split(','), orgUnitMode },
            controller.signal
        )
            .then((events) => {
                if (!controller.signal.aborted) {
                    setResult({ key: requestKey, state: 'ready', events })
                }
            })
            // Handle errors by setting the state to 'error' if the fetch fails and the request was not aborted.
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key: requestKey, state: 'error', events: [] })
                }
            })
        return () => controller.abort()
        // Dependency array includes engine and scopeKey to refetch history when either changes.
    }, [engine, scopeKey, orgUnitMode, requestKey])

    if (!scopeKey) {
        return { state: 'ready', events: [] }
    }
    // Return the current result if the district key matches. Otherwise, return a loading state.
    if (result.key !== requestKey) {
        return { state: 'loading', events: [] }
    }
    return result
}
