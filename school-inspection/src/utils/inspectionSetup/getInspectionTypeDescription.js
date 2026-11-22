import i18n from '@dhis2/d2-i18n'

// Explain why follow-up is available for the selected visit date.
export const getInspectionTypeDescription = (inspection) => {
    if (inspection?.state === 'none') {
        return i18n.t(
            'There is no previous inspection, so a routine inspection is recommended. Follow-up is unavailable without an earlier inspection.'
        )
    }

    if (inspection?.state === 'error') {
        return i18n.t(
            'The inspection history could not be loaded. You can still start a routine inspection.'
        )
    }

    if (inspection?.state !== 'recorded') {
        return i18n.t(
            'The recommended inspection type is shown once the previous inspection is confirmed.'
        )
    }

    if (!inspection.date) {
        return i18n.t(
            'The date of the previous inspection is unknown, so a routine inspection is recommended. Follow-up is unavailable.'
        )
    }

    if (inspection.followUpPossible) {
        return i18n.t(
            'The last completed inspection was within six months of this visit. Follow-up is recommended, but you can also choose Routine.'
        )
    }
    return i18n.t(
        'Follow-up requires a completed inspection within six months of this visit. Choose Routine. Earlier answers can still be compared in Review.'
    )
}
