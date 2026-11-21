import i18n from '@dhis2/d2-i18n'
import { formatVisitDate } from './visitDate.js'

// Explain which inspection type the cycle recommends for a school and why.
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

    const date = formatVisitDate(inspection.date)
    if (inspection.followUpPossible) {
        return i18n.t(
            'The last inspection was a routine inspection on {{date}}. A follow-up inspection is recommended, no later than {{deadline}}.',
            { date, deadline: formatVisitDate(inspection.sixMonthDate) }
        )
    }
    if (inspection.lastType === 'follow-up' && !inspection.routinePossible) {
        return i18n.t(
            'The last inspection was a follow-up on {{date}}. The next routine inspection is recommended from {{nextDate}}.',
            { date, nextDate: formatVisitDate(inspection.sixMonthDate) }
        )
    }
    if (inspection.lastType === 'follow-up') {
        return i18n.t(
            'The last inspection was a follow-up on {{date}}. At least six months have passed, so a routine inspection is recommended.',
            { date }
        )
    }
    if (inspection.lastType === 'routine') {
        return i18n.t(
            'The last routine inspection on {{date}} was more than six months before this visit, so the follow-up period has ended. A routine inspection is recommended.',
            { date }
        )
    }
    return i18n.t('A routine inspection is recommended.')
}

// Warn when the chosen type does not follow the cycle. Returns null when it does.
export const getInspectionTypeWarning = (inspection, value) => {
    if (inspection?.state !== 'recorded' || !inspection.date) {
        return null
    }
    const date = formatVisitDate(inspection.date)
    const sixMonthDate = formatVisitDate(inspection.sixMonthDate)
    if (value === 'follow-up' && !inspection.followUpPossible) {
        return inspection.lastType === 'follow-up'
            ? i18n.t(
                  'The last inspection on {{date}} was already a follow-up. Another follow-up does not follow the inspection cycle. A routine inspection is recommended from {{nextDate}}.',
                  { date, nextDate: sixMonthDate }
              )
            : i18n.t(
                  'The last routine inspection on {{date}} was more than six months before this visit. A follow-up should be done within six months of a routine inspection.',
                  { date }
              )
    }
    if (value === 'routine' && !inspection.routinePossible) {
        return inspection.lastType === 'follow-up'
            ? i18n.t(
                  'The last inspection was a follow-up on {{date}}. The next routine inspection is recommended from {{nextDate}}.',
                  { date, nextDate: sixMonthDate }
              )
            : i18n.t(
                  'The last routine inspection on {{date}} is less than six months before this visit. A follow-up inspection is recommended, no later than {{deadline}}.',
                  { date, deadline: sixMonthDate }
              )
    }
    return null
}
