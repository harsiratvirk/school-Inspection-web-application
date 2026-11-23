import { useState } from 'react'
import {
    canChooseFollowUp,
    getInspectionType,
} from '../utils/inspectionSetup/inspectionEligibility.js'

// Recommend follow-up when eligible. The inspector can always choose routine.
export const useInspectionTypeSelection = (inspection, initialType = null) => {
    const [choice, setChoice] = useState(initialType)
    const recommended = getInspectionType(inspection)
    const followUpUnavailable =
        choice === 'follow-up' && !canChooseFollowUp(inspection)
    return {
        recommended,
        inspectionType: followUpUnavailable
            ? 'routine'
            : (choice ?? recommended ?? 'routine'),
        onTypeChange: setChoice,
    }
}
