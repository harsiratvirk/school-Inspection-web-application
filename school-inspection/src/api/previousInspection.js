import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { getInspectionSummary } from '../utils/inspectionSetup/inspectionHistory.js'
import { isInspectionSchool } from '../utils/inspectionSetup/isInspectionSchool.js'
import { getVisitDateError } from '../utils/inspectionSetup/visitDate.js'
import { SCHOOL_INSPECTION_PROGRAM, SCHOOL_INSPECTION_STAGE } from './config.js'
import { loadPreviousInspection } from './loadInspectionReview.js'

// Reuse Review's date-based selection, so a late entry shows the correct earlier visit.
export const usePreviousInspection = (school, visitDate, isFollowUp) => {
    const engine = useDataEngine()
    const schoolId = isInspectionSchool(school) ? school.id : null
    const enabled = isFollowUp && schoolId && !getVisitDateError(visitDate)
    const key = `${schoolId}:${visitDate}`
    const [result, setResult] = useState({ key: null })
    useEffect(() => {
        if (!enabled) {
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
        loadPreviousInspection(engine, current, controller.signal)
            .then((event) => {
                if (controller.signal.aborted) {
                    return
                }
                const previous = event
                    ? {
                          date: event.occurredAt,
                          values: Object.fromEntries(
                              event.dataValues.map(({ dataElement, value }) => [
                                  dataElement,
                                  value,
                              ])
                          ),
                          recommendations: (event.notes ?? [])
                              .map((note) => note.value)
                              .join(' '),
                      }
                    : null
                const summary = event
                    ? getInspectionSummary(
                          event,
                          new Date(`${visitDate}T12:00:00`)
                      )
                    : null
                setResult({
                    key,
                    previous,
                    followUpPossible: summary?.followUpPossible === true,
                })
            })
            .catch((error) => {
                if (!controller.signal.aborted) {
                    setResult({ key, error })
                }
            })
        return () => controller.abort()
    }, [engine, enabled, schoolId, visitDate, key])
    if (!enabled) {
        return { previous: null, loading: false, followUpPossible: false }
    }
    return result.key === key
        ? { ...result, loading: false }
        : { loading: true, previous: null, followUpPossible: false }
}
