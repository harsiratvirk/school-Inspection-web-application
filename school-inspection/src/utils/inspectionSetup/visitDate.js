import i18n from '@dhis2/d2-i18n'
import { getVisitDay } from '../inspectionReview/inspectionComparison.js'

// Use the local calendar day, not UTC, for the default date and future-date limit.
export const getToday = (now = new Date()) =>
    [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
    ].join('-')

export const getVisitDateError = (value, today = getToday()) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') || !getVisitDay(value)) {
        return i18n.t('Enter a valid date of visit.')
    }
    if (value > today) {
        return i18n.t('The date of visit cannot be in the future.')
    }
    return null
}
