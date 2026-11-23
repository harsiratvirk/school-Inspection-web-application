// Follow-up is available up to six calendar months after the previous visit.
// The last day of the month is used when the original day does not exist.
export const addSixMonths = (day) => {
    const [year, month, date] = day.split('-').map(Number)
    const lastDay = new Date(Date.UTC(year, month + 6, 0)).getUTCDate()
    return new Date(Date.UTC(year, month + 5, Math.min(date, lastDay)))
        .toISOString()
        .slice(0, 10)
}

export const isFollowUpDateEligible = (previousDay, visitDay) =>
    previousDay <= visitDay && visitDay <= addSixMonths(previousDay)

export const canChooseFollowUp = (inspection) =>
    inspection?.state === 'recorded' &&
    Boolean(inspection.date) &&
    inspection.followUpPossible === true

// Routine remains available even when follow-up is recommended.
export const getInspectionType = (inspection) =>
    canChooseFollowUp(inspection) ? 'follow-up' : 'routine'
