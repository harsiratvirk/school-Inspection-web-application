// Utility function to generate inspection type descriptions for a school,
// based on its inspection state and the selected inspection type.
import i18n from '@dhis2/d2-i18n'

export const getInspectionTypeDescription = (inspection, selectedValue) => {
    if (
        inspection?.state === 'recorded' &&
        inspection.followUpPossible === true
    ) {
        return selectedValue === 'routine'
            ? i18n.t(
                  "A routine inspection checks the school's overall condition."
              )
            : i18n.t(
                  ' A follow-up inspection checks what has changed since the last inspection.'
              )
    }

    if (inspection?.state === 'none') {
        return i18n.t(
            'Follow-up is unavailable because this school has no previous inspection before the selected visit date. Please choose a routine inspection instead.'
        )
    }

    if (inspection?.state === 'error') {
        return i18n.t(
            'Follow-up inspection is unavailable because the inspection history could not be loaded. You can still start a routine inspection.'
        )
    }

    if (inspection?.state !== 'recorded') {
        return i18n.t(
            'Follow-up inspection is unavailable until a previous completed inspection is confirmed. You can still start a routine inspection.'
        )
    }

    if (!inspection.date) {
        return i18n.t(
            'Follow-up inspection is unavailable because the previous inspection date is unknown. You can still start a routine inspection.'
        )
    }

    return i18n.t(
        'Follow-up is only available if the school was inspected in the six months before the selected visit date.'
    )
}
