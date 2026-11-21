// Inspection cycle rules. A routine inspection must be followed by a follow-up
// within six months. After a follow-up, the next routine inspection can start
// six months later. Events do not store their type, so it is derived from the dates.
import {
    getVisitDay,
    newestVisitFirst,
} from '../inspectionReview/inspectionComparison.js'

// Add six calendar months to a YYYY-MM-DD date.
// The last day of the month is used when the day does not exist (31 August -> 28 February).
export const addSixMonths = (day) => {
    const [year, month, date] = day.split('-').map(Number)
    const lastDay = new Date(Date.UTC(year, month + 6, 0)).getUTCDate()
    return new Date(Date.UTC(year, month + 5, Math.min(date, lastDay)))
        .toISOString()
        .slice(0, 10)
}

// A routine inspection is the first one, or any inspection that is not a
// follow-up within six months of a routine inspection.
const deriveTypes = (days) => {
    const types = []
    days.forEach((day, index) => {
        types.push(
            types[index - 1] === 'routine' &&
                day <= addSixMonths(days[index - 1])
                ? 'follow-up'
                : 'routine'
        )
    })
    return types
}

// Check which inspection type a visit on visitDay can be, given the school's inspections.
export const getInspectionCycle = (events, visitDay) => {
    const days = events
        .filter((event) => getVisitDay(event.occurredAt))
        .sort((a, b) => newestVisitFirst(b, a))
        .map((event) => getVisitDay(event.occurredAt))
    const types = deriveTypes(days)
    let last = days.length - 1
    while (last >= 0 && days[last] > visitDay) {
        last -= 1
    }
    if (last < 0) {
        return {
            lastType: null,
            followUpPossible: false,
            routinePossible: true,
        }
    }
    const sixMonthDate = addSixMonths(days[last])
    const lastType = types[last]
    const withinSixMonths = visitDay <= sixMonthDate
    return {
        lastType,
        sixMonthDate,
        followUpPossible: lastType === 'routine' && withinSixMonths,
        routinePossible:
            lastType === 'routine'
                ? !withinSixMonths
                : visitDay >= sixMonthDate,
    }
}

// The type is decided by the rules. null means no inspection can be done yet.
export const getInspectionType = (inspection) => {
    if (inspection?.followUpPossible === true) {
        return 'follow-up'
    }
    return inspection?.routinePossible === false ? null : 'routine'
}
