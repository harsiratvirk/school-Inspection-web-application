import i18n from '@dhis2/d2-i18n'

// Explain why follow-up is available for the selected visit date.
export const getInspectionTypeDescription = (inspection) => {
    if (inspection?.state === 'none') {
        return i18n.t(
            'This is the school’s first recorded inspection. Routine is selected.'
        )
    }

    if (inspection?.state === 'error') {
        return i18n.t(
            'The inspection history could not be loaded. You can still start a routine inspection.'
        )
    }

    if (inspection?.state !== 'recorded') {
        return i18n.t('Checking previous inspections...')
    }

    if (!inspection.date) {
        return i18n.t(
            'The previous inspection date is missing. Follow-up is unavailable.'
        )
    }

    if (inspection.followUpPossible) {
        return i18n.t(
            'The previous inspection was within six months. Follow-up is recommended.'
        )
    }
    return i18n.t(
        'No completed inspection was found within six months of this visit. Routine is selected. Earlier answers are available in Review.'
    )
}
