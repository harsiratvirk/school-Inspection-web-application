import i18n from '@dhis2/d2-i18n'
import { colors } from '@dhis2/ui'
import {
    getConditionLabels,
    getStandardText,
    meetsStandard,
} from './inspectionSummary.js'

// Builds the Highcharts options for the analytics page (requirement 5).
// No React here: data in, options object out.

// One colour per level, from red (missing) to green (very good), using the
// DHIS2 colour palette. Before, "Not good" and "Needs improvement" had the
// same orange colour.
const CONDITION_COLORS = [
    colors.red800, // 0 Missing
    colors.red500, // 1 Not good
    colors.yellow500, // 2 Needs improvement
    colors.green400, // 3 Good
    colors.green700, // 4 Very good
]

// Dashed line that shows the standard for the indicator
const standardLine = (indicator) => ({
    value: indicator.standard,
    width: 2,
    dashStyle: 'Dash',
    color: colors.grey700,
    zIndex: 4,
})

// "2026-05-12" -> "12 May 2026"
const formatDate = (date) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    })

// The progress chart shows at most this many visits, so it stays readable
const MAX_VISITS_IN_CHART = 8

// One visit per day (the last one that day) and only the latest visits.
// Several inspections on the same day are usually test or duplicate entries.
export const getVisitsForChart = (visits) => {
    const byDate = new Map()
    visits.forEach((visit) => byDate.set(visit.date, visit))
    return [...byDate.values()].slice(-MAX_VISITS_IN_CHART)
}

// Summary: the condition of each item, from Missing to Very good.
// items: [{ label, score }] from getConditionItems
// The axis shows the level in words and each level has its own colour.
// The exact word is in the tooltip, so no text is written on the bars
// (it overlapped the item names when the chart was narrow).
export const buildConditionOptions = (items) => {
    const labels = getConditionLabels()
    return {
        chart: { type: 'bar', height: 120 + items.length * 44 },
        title: { text: i18n.t('School facility conditions') },
        xAxis: { categories: items.map((item) => item.label) },
        yAxis: {
            min: 0,
            max: labels.length - 1,
            tickInterval: 1,
            title: { text: null },
            labels: {
                // Words instead of the numbers 0-4, on two lines when needed
                autoRotation: false,
                formatter() {
                    return (labels[this.value] ?? '').replace(' ', '<br>')
                },
            },
        },
        legend: { enabled: false },
        tooltip: {
            headerFormat: '{point.key}<br/>',
            pointFormat: '<b>{point.conditionLabel}</b>',
        },
        plotOptions: {
            bar: { minPointLength: 4, pointPadding: 0.1, groupPadding: 0.1 },
        },
        series: [
            {
                name: i18n.t('Condition'),
                data: items.map((item) => ({
                    y: item.score,
                    color: CONDITION_COLORS[item.score] ?? colors.grey500,
                    conditionLabel:
                        item.score === null
                            ? i18n.t('Not recorded')
                            : labels[item.score],
                })),
            },
        ],
    }
}

// Progress over time: one indicator for the latest visits to the school.
// visits: [{ date, values }], oldest first. The last one is this visit.
export const buildProgressOptions = (indicator, visits) => {
    const shown = getVisitsForChart(visits)
    return {
        chart: { type: 'line', height: 340 },
        title: { text: indicator.label },
        subtitle: {
            text: `${
                indicator.higherIsBetter
                    ? i18n.t('Higher is better')
                    : i18n.t('Lower is better')
            } \u00b7 ${i18n.t('Last {{count}} visits', { count: shown.length })}`,
        },
        xAxis: {
            categories: shown.map((visit, index) =>
                index === shown.length - 1
                    ? i18n.t('This visit')
                    : formatDate(visit.date)
            ),
            labels: { autoRotation: [-45] },
        },
        yAxis: {
            min: 0,
            title: { text: indicator.label },
            gridLineColor: colors.grey300,
            plotLines: [
                {
                    ...standardLine(indicator),
                    label: {
                        text: getStandardText(indicator),
                        align: 'right',
                        x: -4,
                        style: { color: colors.grey800 },
                    },
                },
            ],
        },
        legend: { enabled: false },
        plotOptions: {
            line: {
                lineWidth: 3,
                marker: { radius: 5, symbol: 'circle' },
                dataLabels: { enabled: true, y: -6 },
            },
        },
        series: [
            {
                name: indicator.label,
                color: colors.blue600,
                data: shown.map(({ values }, index) => {
                    const y = indicator.getValue({ values })
                    // This visit gets a bigger, darker point
                    return index === shown.length - 1
                        ? {
                              y,
                              marker: { radius: 7, fillColor: colors.blue800 },
                          }
                        : y
                }),
            },
        ],
    }
}

// One row per school, best first. Schools without a number are left out.
export const getClusterRows = (indicator, schools) =>
    schools
        .map((school) => ({
            id: school.id,
            label: school.displayName,
            value: indicator.getValue(school),
        }))
        .filter((row) => row.value !== null)
        .sort((a, b) =>
            indicator.higherIsBetter ? b.value - a.value : a.value - b.value
        )

// Compare with cluster: the same indicator for every school in the cluster.
// schools: [{ id, displayName, learners, values }], this school included.
// schoolId: this school, shown in blue and bold
// clusterName: shown in the title, so it is clear which cluster this is
export const buildClusterOptions = (
    indicator,
    schools,
    { schoolId, clusterName }
) => {
    const rows = getClusterRows(indicator, schools)
    return {
        chart: { type: 'bar', height: 150 + rows.length * 40 },
        title: {
            text: clusterName
                ? `${indicator.label} \u2013 ${clusterName}`
                : indicator.label,
        },
        // The standard is explained here, as a label on the line would cover the bars
        subtitle: {
            text: `${i18n.t('Best school first.')} ${i18n.t('Dashed line')} = ${getStandardText(indicator).toLowerCase()}`,
        },
        xAxis: {
            categories: rows.map((row) =>
                row.id === schoolId
                    ? i18n.t('{{school}} (this school)', {
                          school: row.label,
                          interpolation: { escapeValue: false },
                      })
                    : row.label
            ),
            labels: {
                // This school's name in bold, in addition to the blue bar
                formatter() {
                    const isThisSchool = rows[this.pos]?.id === schoolId
                    return isThisSchool ? `<b>${this.value}</b>` : this.value
                },
            },
        },
        yAxis: {
            min: 0,
            title: { text: indicator.label },
            plotLines: [standardLine(indicator)],
        },
        legend: { enabled: false },
        plotOptions: { bar: { dataLabels: { enabled: true } } },
        series: [
            {
                name: indicator.label,
                // This school is blue, the others grey
                data: rows.map((row) => ({
                    y: row.value,
                    color:
                        row.id === schoolId ? colors.blue600 : colors.grey500,
                })),
            },
        ],
    }
}

// Used for the sentence under the cluster chart
export const getClusterPosition = (indicator, schools, schoolId) => {
    const rows = getClusterRows(indicator, schools)
    const index = rows.findIndex((row) => row.id === schoolId)
    if (index === -1) {
        return null
    }
    return {
        rank: index + 1,
        total: rows.length,
        meetsStandard: meetsStandard(indicator, rows[index].value),
    }
}

// Resource count: the previous count next to the latest count for every
// resource, as two bars. Grey = previous count, blue = latest count.
// The numbers are written on the bars, so small resources (2 white boards)
// can still be read next to large ones (300 books).
// rows: from getResourceComparison, [{ label, previous, latest, changeText }]
export const buildResourceCompareOptions = (rows, hasNewCounts = false) => ({
    chart: { type: 'bar', height: 140 + rows.length * 60 },
    title: { text: i18n.t('Resource counts') },
    xAxis: { categories: rows.map((row) => row.label) },
    yAxis: {
        min: 0,
        title: { text: i18n.t('Number') },
        gridLineColor: colors.grey300,
    },
    legend: { enabled: true, align: 'left', verticalAlign: 'top' },
    tooltip: {
        shared: true,
        // Both numbers and the change, when hovering a resource
        formatter() {
            const points = this.points ?? []
            const change = points[0]?.point.changeText
            return [
                `<b>${points[0]?.key ?? ''}</b>`,
                ...points.map(
                    (point) =>
                        `${point.series.name}: <b>${point.y ?? '\u2013'}</b>${point.point.recordedYear ? ` (${point.point.recordedYear})` : ''}`
                ),
                change ? `${i18n.t('Change')}: ${change}` : '',
            ].join('<br/>')
        },
    },
    plotOptions: {
        bar: {
            groupPadding: 0.15,
            pointPadding: 0.05,
            dataLabels: {
                enabled: true,
                formatter() {
                    return this.point.recordedYear
                        ? `${this.y} (${this.point.recordedYear})`
                        : this.y
                },
            },
        },
    },
    series: [
        {
            name: hasNewCounts
                ? i18n.t('Last recorded count')
                : i18n.t('Earlier count'),
            color: colors.grey500,
            data: rows.map((row) => ({
                y: row.previous,
                recordedYear: row.previousYear,
                changeText: row.changeText,
            })),
        },
        {
            name: hasNewCounts
                ? i18n.t('This count')
                : i18n.t('Last recorded count'),
            color: colors.blue600,
            data: rows.map((row) => ({
                y: row.latest,
                recordedYear: row.latestYear,
                changeText: row.changeText,
            })),
        },
    ],
})
