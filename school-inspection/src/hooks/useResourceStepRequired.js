import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import { resourceCountStepQuery } from '../api/resourceCountQueries.js'
import { isInspectionSchool } from '../utils/inspectionSetup/isInspectionSchool.js'
import { getVisitDateError } from '../utils/inspectionSetup/visitDate.js'
import { prepareStepResourceCounts } from '../utils/resourceCount/resourceCountStep.js'

// True only when the school has no recorded counts for the visit year, so the
// Resources step is needed. Same rule as the inspection form, but usable earlier.
export const useResourceStepRequired = (school, visitDate) => {
    const engine = useDataEngine()
    const schoolId = isInspectionSchool(school) ? school.id : null
    const year = getVisitDateError(visitDate)
        ? null
        : Number(visitDate.slice(0, 4))
    const key = schoolId && year ? `${schoolId}:${year}` : null
    const [result, setResult] = useState({ key: null, required: false })

    useEffect(() => {
        if (!key) {
            return undefined
        }
        const controller = new AbortController()
        engine
            .query(resourceCountStepQuery, {
                variables: { orgUnit: schoolId, year },
                signal: controller.signal,
            })
            .then((data) => {
                if (!controller.signal.aborted) {
                    setResult({
                        key,
                        required: !prepareStepResourceCounts(
                            data,
                            year,
                            schoolId
                        ).alreadyFilled,
                    })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ key, required: false })
                }
            })
        return () => controller.abort()
    }, [engine, key, schoolId, year])

    return result.key === key && result.required
}
