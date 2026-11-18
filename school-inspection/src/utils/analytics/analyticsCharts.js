import i18n from '@dhis2/d2-i18n'
import { colors } from '@dhis2/ui'
import {
    getConditionLabels,
    getStandardText,
    meetsStandard,
    STANDARDS,
} from './inspectionSummary'

// Builds the Highcharts options for the analytics page (requirement 5).
// No React here: data in, options object out.

const conditionColor = (score) => {
    if (score === 0) {
        return colors.red600
    }
    return score >= STANDARDS.goodCondition ? colors.green700 : colors.yellow700
}

// Dashed line that shows the standard for the indicator
const standardLine = (indicator) => ({
    value: indicator.standard,
    width: 2,
    dashStyle: 'Dash',
    color: colors.grey700,
    zIndex: 4,
})

// "2026-05-12" -> "May 2026"
const formatMonth = (date) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    })

// Summary: the condition of each item, from Missing to Very good.
// items: [{ label, score }] from getConditionItems
export const buildConditionOptions = (items) => {
    const labels = getConditionLabels()
    return {
        chart: { type: 'bar', height: 110 + items.length * 38 },
        title: { text: i18n.t('Condition of facilities') },
        xAxis: { categories: items.map((item) => item.label) },
        // The axis shows the words from the form instead of the numbers 0-4
        yAxis: {
            min: 0,
            // One step of extra room, so the label after the longest bar fits
            max: labels.length,
            endOnTick: false,
            tickInterval: 1,
            title: { text: null },
            labels: {
                formatter() {
                    return labels[this.value] ?? ''
                },
            },
        },
        legend: { enabled: false },
        tooltip: { pointFormat: '<b>{point.conditionLabel}</b>' },
        // The label says the condition in words, so colour is not the only signal
        plotOptions: {
            bar: {
                minPointLength: 4,
                dataLabels: { enabled: true, format: '{point.conditionLabel}' },
            },
        },
        series: [
            {
                name: i18n.t('Condition'),
                data: items.map((item) => ({
                    y: item.score,
                    color: conditionColor(item.score),
                    conditionLabel:
                        item.score === null
                            ? i18n.t('Not recorded')
                            : labels[item.score],
                })),
            },
        ],
    }
}

// Progress over time: one indicator for every visit to the school.
// visits: [{ date, values }], oldest first. The last one is this visit.
export const buildProgressOptions = (indicator, visits, learners) => ({
    chart: { type: 'line', height: 360 },
    title: { text: indicator.label },
    subtitle: {
        text: indicator.higherIsBetter
            ? i18n.t('Higher is better')
            : i18n.t('Lower is better'),
    },
    xAxis: {
        categories: visits.map((visit, index) =>
            index === visits.length - 1
                ? i18n.t('This visit')
                : formatMonth(visit.date)
        ),
    },
    yAxis: {
        min: 0,
        title: { text: indicator.label },
        plotLines: [
            {
                ...standardLine(indicator),
                label: { text: getStandardText(indicator) },
            },
        ],
    },
    legend: { enabled: false },
    plotOptions: { line: { dataLabels: { enabled: true } } },
    series: [
        {
            name: indicator.label,
            color: colors.blue600,
            data: visits.map(({ values }) =>
                indicator.getValue({ values, learners })
            ),
        },
    ],
})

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
export const buildClusterOptions = (indicator, schools, schoolId) => {
    const rows = getClusterRows(indicator, schools)
    return {
        chart: { type: 'bar', height: 150 + rows.length * 40 },
        title: { text: indicator.label },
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
