// DHIS2 returns data values as strings ("12", not 12).
// Use this before any calculation, e.g. ratios and % change (requirement 2 and 5).
// Returns null (not NaN) when the value is missing, so the UI can show "no data".
export const toNumber = (value) => {
    if (value === null || value === undefined || value === '') {
        return null
    }
    const n = Number(value)
    return Number.isFinite(n) ? n : null
}
