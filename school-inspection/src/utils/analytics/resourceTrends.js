import i18n from '@dhis2/d2-i18n'
import { colors } from '@dhis2/ui'
import { prepareCensus } from '../prepareCensus.js'

// Reuse the table's category totals, keeping every annual period rather than only two.
export const getResourceTrends = (dataValues, resources) => {
    const byYear = {}
    for (const record of dataValues ?? []) {
        if (
            record.deleted ||
            !/^\d{4}$/.test(record.period) ||
            record.value == null ||
            String(record.value).trim() === '' ||
            !Number.isFinite(Number(record.value)) ||
            Number(record.value) < 0
        ) {
            continue
        }
        byYear[record.period] ??= []
        byYear[record.period].push(record)
    }
    const totals = Object.entries(byYear)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([year, values]) => ({
            year: Number(year),
            records: prepareCensus(values),
        }))
    return Object.fromEntries(
        resources.map((resource) => [
            resource.id,
            totals
                .filter(({ records }) => records[resource.censusUid]?.latest)
                .map(({ year, records }) => ({
                    year,
                    value: records[resource.censusUid].latest.value,
                })),
        ])
    )
}

export const buildResourceTrendOptions = (resource, records) => {
    const values = new Map(records.map(({ year, value }) => [year, value]))
    const first = records[0].year
    const last = records[records.length - 1].year
    // Missing years break the line. They are not zero resources.
    const data = Array.from({ length: last - first + 1 }, (_, index) => {
        const year = first + index
        return [year, values.get(year) ?? null]
    })
    return {
        chart: { type: 'line', height: 380 },
        title: { text: null },
        accessibility: {
            description: i18n.t('Resource counts over time'),
        },
        xAxis: {
            title: { text: i18n.t('Year') },
            allowDecimals: false,
            tickInterval: 1,
        },
        yAxis: {
            min: 0,
            allowDecimals: false,
            title: { text: i18n.t('Number') },
            gridLineColor: colors.grey300,
        },
        legend: { enabled: false },
        tooltip: {
            headerFormat: '<b>{point.x}</b><br/>',
            pointFormat: '{series.name}: <b>{point.y}</b>',
        },
        plotOptions: {
            series: {
                connectNulls: false,
                marker: { enabled: true },
                dataLabels: { enabled: true },
            },
        },
        series: [{ name: resource.label, color: colors.blue600, data }],
    }
}
