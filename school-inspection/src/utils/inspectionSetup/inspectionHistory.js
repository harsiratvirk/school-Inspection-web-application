// Helpers for handling inspection dates and the routine/follow-up rules.
import { getInspectionCycle } from './inspectionCycle.js'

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

// history holds the school's completed inspections up to the visit, including the event.
export const getInspectionSummary = (
    event,
    now = new Date(),
    history = [event]
) => {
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
            routinePossible: true,
        }
    }

    return {
        state: 'recorded',
        date: date.toISOString().slice(0, 10),
        ...getInspectionCycle(
            history,
            new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
                .toISOString()
                .slice(0, 10)
        ),
    }
}
