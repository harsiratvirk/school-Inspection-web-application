import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../api/config.js'
import { loadInspectionSetupHistory } from '../api/loadInspectionReview.js'
import { getInspectionSummary } from '../utils/inspectionSetup/inspectionHistory.js'
import { isInspectionSchool } from '../utils/inspectionSetup/isInspectionSchool.js'
import { getVisitDateError } from '../utils/inspectionSetup/visitDate.js'

// Use the same previous-visit selection as Review, without a six-month fetch limit.
export const useVisitInspection = (school, visitDate) => {
    const engine = useDataEngine()
    const schoolId = isInspectionSchool(school) ? school.id : null
    const validDate = !getVisitDateError(visitDate)
    const key = `${schoolId}:${visitDate}`
    const [result, setResult] = useState({
        key: null,
        inspection: { state: 'loading' },
    })

    useEffect(() => {
        if (!schoolId || !validDate) {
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
        // Use the newest completed visit on or before the selected date.
        // It also searches for inspections that are older than six months.
        loadInspectionSetupHistory(engine, current, controller.signal)
            .then(({ previous, sameDay }) => {
                if (!controller.signal.aborted) {
                    const inspection = previous
                        ? getInspectionSummary(
                              previous,
                              new Date(`${visitDate}T12:00:00`)
                          )
                        : { state: 'none' }
                    setResult({
                        key,
                        inspection: {
                            ...inspection,
                            event: previous,
                            previousEventId: previous?.event ?? null,
                            sameDayEventId: sameDay?.event ?? null,
                        },
                    })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key, inspection: { state: 'error' } })
                }
            })
        return () => controller.abort()
    }, [engine, schoolId, visitDate, validDate, key])

    if (!validDate || !schoolId) {
        return { state: 'invalid-date' }
    }
    return result.key === key ? result.inspection : { state: 'loading' }
}
