import { CONDITION_OPTIONS } from '../../api/fields.js'

// Use the visit date, not the date when data was saved.
export const getVisitDay = (value) => {
    const day = typeof value === 'string' ? value.slice(0, 10) : ''
    const date = new Date(`${day}T00:00:00Z`)
    return Number.isFinite(date.getTime()) &&
        date.toISOString().slice(0, 10) === day
        ? day
        : null
}

const matchesCompletedInspection = (current, event) =>
    event.event !== current.event &&
    !event.deleted &&
    event.status === 'COMPLETED' &&
    event.orgUnit === current.orgUnit &&
    event.program === current.program &&
    event.programStage === current.programStage &&
    Boolean(getVisitDay(event.occurredAt))

const timestamp = (value) => {
    // Tracker timestamps can omit a timezone. Compare them consistently with date-only values.
    if (typeof value !== 'string') {
        return 0
    }
    let normalized = value
    if (!value.includes('T')) {
        normalized = `${value}T00:00:00Z`
    } else if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) {
        normalized = `${value}Z`
    }
    const time = Date.parse(normalized)
    return Number.isFinite(time) ? time : 0
}

// Visit date comes first. Creation time resolves visits with the same occurredAt.
export const newestVisitFirst = (a, b) =>
    (getVisitDay(b.occurredAt) ?? '').localeCompare(
        getVisitDay(a.occurredAt) ?? ''
    ) ||
    timestamp(b.occurredAt) - timestamp(a.occurredAt) ||
    timestamp(b.createdAt) - timestamp(a.createdAt) ||
    (b.event ?? '').localeCompare(a.event ?? '')

// New visits can follow up a visit recorded on the same day.
// For a saved visit, only include same-day events that are known to precede it.
export const isEarlierInspection = (current, event) => {
    const day = getVisitDay(current.occurredAt)
    const previousDay = getVisitDay(event.occurredAt)
    if (
        !day ||
        !previousDay ||
        (current.event && current.event === event.event)
    ) {
        return false
    }
    if (previousDay !== day) {
        return previousDay < day
    }
    if (!current.event) {
        return true
    }
    // Date-only forms are saved at midnight. Creation time tells us which
    // same-day records already existed when this inspection was registered.
    // An ID is not evidence that one saved visit happened before another.
    return (
        Boolean(timestamp(current.createdAt) && timestamp(event.createdAt)) &&
        timestamp(event.createdAt) < timestamp(current.createdAt)
    )
}

// All completed inspections before the current visit, newest first.
export const selectEarlierInspections = (current, events) =>
    events
        .filter(
            (event) =>
                matchesCompletedInspection(current, event) &&
                isEarlierInspection(current, event)
        )
        .sort(newestVisitFirst)

export const selectPreviousInspection = (current, events) =>
    selectEarlierInspections(current, events)[0] ?? null

// Find each answer by its data element ID.
export const mapInspectionValues = (event) => {
    if (!event) {
        return {}
    }
    if (!Array.isArray(event.dataValues)) {
        throw new Error('Missing inspection answers')
    }
    return Object.fromEntries(
        event.dataValues.map(({ dataElement, value }) => [dataElement, value])
    )
}

// Keep missing values separate from real zero and No answers.
export const normalizeAnswer = (value, type) => {
    if (value == null || value === '') {
        return null
    }
    if (type === 'number') {
        const number = Number(value)
        return Number.isFinite(number) ? number : null
    }
    return String(value)
}

// Our warning rule: at least 50% and 2 units, or a drop to zero.
// Do not calculate a percentage when the previous count is zero.
export const needsCountCheck = (current, previous) => {
    if (
        !Number.isFinite(current) ||
        !Number.isFinite(previous) ||
        previous <= 0
    ) {
        return false
    }
    const difference = Math.abs(current - previous)
    return current === 0 || (difference >= 2 && difference / previous >= 0.5)
}

// Two condition levels is our review assumption, not a DHIS2 validation rule.
export const needsAnswerCheck = (current, previous, type) => {
    if (type === 'number') {
        return needsCountCheck(current, previous)
    }
    if (type === 'yesno') {
        const validAnswers = ['true', 'false']
        return (
            validAnswers.includes(current) &&
            validAnswers.includes(previous) &&
            current !== previous
        )
    }
    if (type === 'condition') {
        const currentLevel = CONDITION_OPTIONS.findIndex(
            ({ code }) => code === current
        )
        const previousLevel = CONDITION_OPTIONS.findIndex(
            ({ code }) => code === previous
        )
        return (
            currentLevel >= 0 &&
            previousLevel >= 0 &&
            Math.abs(currentLevel - previousLevel) >= 2
        )
    }
    return false
}
