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

// Show the same visit-date format in recommendations and recent-visit warnings.
export const formatVisitDate = (day) =>
    day
        ? new Intl.DateTimeFormat(
              !i18n.language || i18n.language === 'en'
                  ? 'en-GB'
                  : i18n.language,
              {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
              }
          ).format(new Date(`${day}T00:00:00Z`))
        : ''
