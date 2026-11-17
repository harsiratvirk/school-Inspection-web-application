import i18n from '@dhis2/d2-i18n'
import { useEffect, useState } from 'react'

// Shared selection behavior; the caller supplies history from any source.
export const useInspectionTypeSelection = (inspection, initialType = null) => {
    const [choice, setChoice] = useState(initialType)
    const [feedback, setFeedback] = useState('')
    const available = inspection.followUpPossible === true
    const inspectionType = available ? (choice ?? 'follow-up') : 'routine'
    useEffect(() => {
        if (inspection.state === 'loading') {
            return
        }
        if (choice === null) {
            setChoice(available ? 'follow-up' : 'routine')
        } else if (choice === 'follow-up' && !available) {
            setChoice('routine')
            setFeedback(
                i18n.t(
                    'Follow-up is no longer available for this visit date. Routine inspection has been selected.'
                )
            )
        }
    }, [choice, inspection.state, available])
    return {
        inspectionType,
        feedback,
        clearFeedback: () => setFeedback(''),
        onTypeChange: (value) => {
            setChoice(value)
            setFeedback('')
        },
    }
}
