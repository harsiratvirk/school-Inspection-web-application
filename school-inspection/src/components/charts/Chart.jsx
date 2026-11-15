import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
// Adds keyboard navigation and screen reader text to every chart.
// Must be imported after 'highcharts'.
import 'highcharts/modules/accessibility'
import PropTypes from 'prop-types'
import React, { useMemo } from 'react'

// Shared look for all charts, so they match the rest of the app
const BASE_OPTIONS = {
    chart: {
        backgroundColor: 'transparent',
        style: { fontFamily: 'Roboto, sans-serif' },
    },
    title: { align: 'left', style: { fontSize: '16px', fontWeight: '500' } },
    subtitle: { align: 'left' },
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
