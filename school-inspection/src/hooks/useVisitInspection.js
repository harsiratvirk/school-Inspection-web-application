import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../api/config.js'
import { loadPreviousInspection } from '../api/loadInspectionReview.js'
import { getInspectionSummary } from '../utils/inspectionSetup/inspectionHistory.js'
import { getVisitDateError } from '../utils/inspectionSetup/visitDate.js'

// Use the same previous-visit selection as Review, without a six-month fetch limit.
export const useVisitInspection = (school, visitDate) => {
    const engine = useDataEngine()
    const schoolId = school?.id
    const isDemo = school?.isDemo === true
    const validDate = !getVisitDateError(visitDate)
    const key = `${schoolId}:${visitDate}`
    const [result, setResult] = useState({
        key: null,
        inspection: { state: 'loading' },
    })

    useEffect(() => {
        if (!schoolId || !validDate || isDemo) {
            return undefined
        }
        const controller = new AbortController()
        const current = {
            event: null,
            orgUnit: schoolId,
            program: SCHOOL_INSPECTION_PROGRAM,
            programStage: SCHOOL_INSPECTION_STAGE,
            occurredAt: visitDate,
        }
        // Finds the most recent completed inspection prior to the visit date.
        // It also searches for inspections that are older than six months.
        loadPreviousInspection(engine, current, controller.signal)
            .then((previous) => {
                if (!controller.signal.aborted) {
                    const inspection = previous
                        ? getInspectionSummary(
                              previous,
                              new Date(`${visitDate}T12:00:00`)
                          )
                        : { state: 'none' }
                    setResult({ key, inspection })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key, inspection: { state: 'error' } })
                }
            })
        return () => controller.abort()
    }, [engine, schoolId, visitDate, validDate, isDemo, key])

    if (!validDate || !schoolId) {
        return { state: 'invalid-date' }
    }
    // Demos stay local and never issue history queries for fictional IDs.
    if (isDemo) {
        const date = school.inspection?.date
        if (!date || date >= visitDate) {
            return { state: 'none' }
        }
        return getInspectionSummary(
            { orgUnit: schoolId, status: 'COMPLETED', occurredAt: date },
            new Date(`${visitDate}T12:00:00`)
        )
    }
    return result.key === key ? result.inspection : { state: 'loading' }
}
