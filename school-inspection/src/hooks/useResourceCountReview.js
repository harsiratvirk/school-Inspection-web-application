import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { resourceCountReviewQuery } from '../api/resourceCountReview.js'
import { getResourceCountHistory } from '../utils/inspectionReview/resourceCountHistory.js'

// Load recorded counts for the selected school and year.
export const useResourceCountReview = (schoolId, year, hasDraftCounts) => {
    const engine = useDataEngine()
    const key = `${schoolId}:${year}:${hasDraftCounts}`
    const [result, setResult] = useState({ key: null, state: 'loading' })
    const validScope =
        Boolean(schoolId) && Number.isInteger(year) && year > 1900
    useEffect(() => {
        if (!validScope) {
            return undefined
        }
        // Stop the old request if the school changes or the page closes.
        const controller = new AbortController()
        engine
            .query(resourceCountReviewQuery, {
                variables: { schoolId, year },
                signal: controller.signal,
            })
            .then(({ census }) => {
                const records = getResourceCountHistory(census, {
                    schoolId,
                    year,
                    hasDraftCounts,
                })
                if (!controller.signal.aborted) {
                    setResult({
                        key,
                        state: 'ready',
                        records,
                        response: census,
                    })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key, state: 'error' })
                }
            })
        return () => controller.abort()
    }, [engine, schoolId, year, hasDraftCounts, key, validScope])
    if (!validScope) {
        return { state: 'error' }
    }
    // Wait for the new school data instead of showing the old results.
    return result.key === key ? result : { state: 'loading' }
}
