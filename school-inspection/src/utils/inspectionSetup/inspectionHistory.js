// Helpers for handling inspection dates and the routine/follow-up rules.
import { isFollowUpDateEligible } from './inspectionEligibility.js'

const parseCalendarDate = (value) => {
    // Use the calendar date from the DHIS2 timestamp, ignoring the time.
    // Represent it as UTC midnight to avoid shifting the inspection date.
    const day = typeof value === 'string' ? value.slice(0, 10) : ''
    const date = new Date(`${day}T00:00:00Z`)

    // Reject invalid calendar dates, such as 30 February.
    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== day
    ) {
        return null
    }
    return date
}

// Compare the selected completed inspection with the new visit date.
export const getInspectionSummary = (event, now = new Date()) => {
    // Expects a completed event selected by prepareSchoolsWithHistory.
    if (
        event?.status !== 'COMPLETED' ||
        typeof event.orgUnit !== 'string' ||
        !event.orgUnit
    ) {
        throw new Error('Expected a completed inspection event with a school')
    }

    // Only the visit date determines eligibility, not the data-entry completion date.
    const date = parseCalendarDate(event.occurredAt)

    // A recorded inspection with an unknown date is not an empty history.
    if (!date) {
        return {
            state: 'recorded',
            date: null,
            followUpPossible: false,
        }
    }

    return {
        state: 'recorded',
        date: date.toISOString().slice(0, 10),
        followUpPossible: isFollowUpDateEligible(
            date.toISOString().slice(0, 10),
            new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
                .toISOString()
                .slice(0, 10)
        ),
    }
}
