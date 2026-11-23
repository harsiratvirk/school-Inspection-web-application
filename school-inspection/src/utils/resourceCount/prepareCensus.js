// Add category counts for the same resource and year.
// Keep the last two recorded years for each resource.
export const prepareCensus = (dataValues = []) => {
    const totals = {}

    dataValues.forEach(({ dataElement, period, value }) => {
        const number = Number(value)
        if (value === '' || !Number.isFinite(number)) {
            return
        }
        totals[dataElement] ??= {}
        totals[dataElement][period] =
            (totals[dataElement][period] ?? 0) + number
    })

    const records = {}
    Object.entries(totals).forEach(([dataElement, years]) => {
        const [latestYear, previousYear] = Object.keys(years).sort().reverse()
        records[dataElement] = {
            latest: { year: latestYear, value: years[latestYear] },
            previous: previousYear
                ? { year: previousYear, value: years[previousYear] }
                : undefined,
        }
    })
    return records
}
