// Helpers for handling inspection dates and follow-up eligibility.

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

const isWithinSixMonths = (date, now) => {
    const year = now.getFullYear()
    const month = now.getMonth()
    const day = now.getDate()

    // Calculate today's date and the date six calendar months ago.
    const today = new Date(Date.UTC(year, month, day))
    const cutoff = new Date(Date.UTC(year, month - 6, 1))
    const lastDayOfMonth = new Date(Date.UTC(year, month - 5, 0)).getUTCDate()

    // Use the last day of the month if the original day does not exist.
    // For example, six months before 31 August is 28 or 29 February.
    cutoff.setUTCDate(Math.min(day, lastDayOfMonth))

    // Include the boundary date, but exclude inspections dated in the future.
    return date >= cutoff && date <= today
}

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
        return { state: 'recorded', date: null, followUpPossible: false }
    }

    return {
        state: 'recorded',
        date: date.toISOString().slice(0, 10),
        followUpPossible: isWithinSixMonths(date, now),
    }
}
