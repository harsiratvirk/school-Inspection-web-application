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

// Latest recommendations use the school's newest visit, independent of the date being entered.
export const selectLatestInspection = (current, events) =>
    events
        .filter((event) => matchesCompletedInspection(current, event))
        .sort(
            (a, b) =>
                b.occurredAt.localeCompare(a.occurredAt) ||
                b.event.localeCompare(a.event)
        )[0] ?? null

// Choose the latest completed visit before this visit, for the same school and program.
export const selectPreviousInspection = (current, events) => {
    const day = getVisitDay(current.occurredAt)
    if (!day) {
        return null
    }
    return (
        events
            .filter((event) => {
                const previousDay = getVisitDay(event.occurredAt)
                return (
                    matchesCompletedInspection(current, event) &&
                    previousDay < day
                )
            })
            .sort(
                (a, b) =>
                    b.occurredAt
                        .slice(0, 10)
                        .localeCompare(a.occurredAt.slice(0, 10)) ||
                    b.event.localeCompare(a.event)
            )[0] ?? null
    )
}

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
