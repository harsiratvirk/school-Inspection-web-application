import { mapInspectionValues } from '../utils/inspectionReview/inspectionComparison.js'
import { SCHOOL_INSPECTION_PROGRAM, SCHOOL_INSPECTION_STAGE } from './config.js'
import { inspectionReviewQuery } from './loadInspectionReview.js'

// Load a completed inspection for the selected school.
export const loadCompletedInspection = async (
    engine,
    { eventId, schoolId },
    signal
) => {
    const { inspection } = await engine.query(inspectionReviewQuery, {
        variables: { eventId },
        signal,
    })
    // Make sure the inspection belongs to the selected school and is valid.
    if (
        inspection?.event !== eventId ||
        inspection.orgUnit !== schoolId ||
        inspection.program !== SCHOOL_INSPECTION_PROGRAM ||
        inspection.programStage !== SCHOOL_INSPECTION_STAGE ||
        inspection.status !== 'COMPLETED' ||
        inspection.deleted ||
        (inspection.notes != null && !Array.isArray(inspection.notes))
    ) {
        throw new Error(
            'The completed inspection does not match the selected visit'
        )
    }
    // Validate and prepare the inspection answers before returning them.
    mapInspectionValues(inspection)
    return inspection
}
