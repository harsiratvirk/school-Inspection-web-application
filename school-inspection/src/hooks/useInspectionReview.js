import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import {
    loadInspectionReview,
    loadDraftInspectionReview,
} from '../api/loadInspectionReview.js'

// Use saved answers when an event ID exists; otherwise use unsaved answers.
export const useInspectionReview = (eventId, draft = null) => {
    const engine = useDataEngine()
    const [result, setResult] = useState({ key: null, state: 'loading' })
    const validId = /^[A-Za-z][A-Za-z0-9]{10}$/.test(eventId ?? '')
    const key = validId ? eventId : draft ? JSON.stringify(draft) : null
    useEffect(() => {
        if (!key) {
            return undefined
        }
        // Stop old requests when the selected inspection changes.
        const controller = new AbortController()
        const request = validId
            ? loadInspectionReview(engine, eventId, controller.signal)
            : loadDraftInspectionReview(engine, draft, controller.signal)
        request
            .then((data) => {
                if (!controller.signal.aborted) {
                    setResult({ ...data, key, state: 'ready' })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key, state: 'error' })
                }
            })
        return () => controller.abort()
    }, [engine, eventId, validId, draft, key])

    if (!key) {
        return { state: 'missing-id' }
    }
    // Do not show answers from the previous selection while loading.
    return result.key === key ? result : { state: 'loading' }
}
