import { useState } from 'react'
import { getInspectionType } from '../utils/inspectionSetup/inspectionCycle.js'

// Follow-up needs an earlier inspection to compare with.
export const canChooseFollowUp = (inspection) =>
    inspection?.state === 'recorded' && Boolean(inspection.date)

// The cycle rules recommend a type, but the inspector can choose either one.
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
