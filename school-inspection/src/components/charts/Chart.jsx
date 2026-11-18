import { colors } from '@dhis2/ui'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
// Adds keyboard navigation and screen reader text to every chart.
// Must be imported after 'highcharts'.
import 'highcharts/modules/accessibility'
import PropTypes from 'prop-types'
import React, { useMemo } from 'react'

// Dark text everywhere, so labels are easy to read. Highcharts' own grey
// (#666) is too light, and with a transparent background it cannot pick a
// good contrast colour for the value labels, so they looked faded.
// Colours come from the DHIS2 design system. CSS variables such as
// var(--colors-grey900) do not work here, as Highcharts draws SVG.
const TEXT = { color: colors.grey900, fontSize: '13px' }

// Shared look for all charts, so they match the rest of the app
const BASE_OPTIONS = {
    chart: {
        backgroundColor: 'transparent',
        style: { fontFamily: 'Roboto, sans-serif' },
    },
    title: {
        align: 'left',
        style: { color: colors.grey900, fontSize: '16px', fontWeight: '500' },
    },
    subtitle: { align: 'left', style: { ...TEXT, color: colors.grey800 } },
    xAxis: {
        labels: { style: TEXT },
        title: { style: { ...TEXT, fontWeight: '500' } },
    },
    yAxis: {
        labels: { style: TEXT },
        title: { style: { ...TEXT, fontWeight: '500' } },
    },
    legend: { itemStyle: { ...TEXT, fontWeight: '400' } },
    plotOptions: {
        series: {
            dataLabels: {
                // No white outline around the numbers, which made them blurry
                style: { ...TEXT, fontWeight: '500', textOutline: 'none' },
            },
        },
    },
}

// The only place Highcharts is imported. Pages and components only build
// an options object (see utils/resourceCountCharts and utils/analytics).
const Chart = ({ options }) => {
    const merged = useMemo(
        () => Highcharts.merge(BASE_OPTIONS, options),
        [options]
    )
    return <HighchartsReact highcharts={Highcharts} options={merged} />
}

Chart.propTypes = { options: PropTypes.object.isRequired }

export default Chart
