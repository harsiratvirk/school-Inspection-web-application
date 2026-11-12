// Custom hook to fetch school inspections based on selected districts.

import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { loadInspectionHistory } from '../utils/loadInspectionHistory.js'

export const useSchoolInspections = (districts) => {
    // Get the DHIS2 data engine for fetching inspection history.
    const engine = useDataEngine()
    // Create a stable key from the district IDs, regardless of their order.
    // This ensures history is fetched again if the available districts change.
    const districtKey = [...new Set(districts.map(({ id }) => id))]
        .sort()
        .join(',')
    // Store the inspection history and its loading state.
    const [result, setResult] = useState({
        key: null,
        state: 'loading',
        events: [],
    })

    // Fetch inspection history when the district key changes.
    useEffect(() => {
        if (!districtKey) {
            return undefined
        }
        // Use an AbortController to cancel the fetch if the component unmounts or the district key changes.
        const controller = new AbortController()
        loadInspectionHistory(engine, districtKey.split(','), controller.signal)
            .then((events) => {
                if (!controller.signal.aborted) {
                    setResult({ key: districtKey, state: 'ready', events })
                }
            })
            // Handle errors by setting the state to 'error' if the fetch fails and the request was not aborted.
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key: districtKey, state: 'error', events: [] })
                }
            })
        return () => controller.abort()
        // Dependency array includes engine and districtKey to refetch history when either changes.
    }, [engine, districtKey])

    if (!districtKey) {
        return { state: 'ready', events: [] }
    }
    // Return the current result if the district key matches; otherwise, return a loading state.
    if (result.key !== districtKey) {
        return { state: 'loading', events: [] }
    }
    return result
}
