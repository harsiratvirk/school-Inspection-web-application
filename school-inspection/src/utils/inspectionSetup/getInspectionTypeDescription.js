import i18n from '@dhis2/d2-i18n'

// Explain why follow-up is available for the selected visit date.
export const getInspectionTypeDescription = (inspection) => {
    if (inspection?.state === 'none') {
        return i18n.t('No previous inspection was found. Start with Routine.')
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
            'The previous visit date is unknown. Choose Routine; Follow-up cannot be checked.'
        )
    }

    if (inspection.followUpPossible) {
        return i18n.t(
            'The previous inspection was within six months of this visit. Follow-up is recommended; Routine is also available.'
        )
    }
    return i18n.t(
        'Follow-up requires a completed inspection within six months of this visit. Choose Routine. You can still compare earlier answers in Review.'
    )
}
