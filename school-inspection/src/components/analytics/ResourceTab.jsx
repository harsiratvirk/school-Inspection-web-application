import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { buildResourceCompareOptions } from '../../utils/analytics/analyticsCharts.js'
import { getResourceComparison } from '../../utils/analytics/resourceCounts.js'
import { getResourceGroups } from '../../utils/resourceCountConfig.js'
import Chart from '../charts/Chart.jsx'
import classes from './InspectionAnalytics.module.css'

// Tab "Resources": the resource count (requirement 2) as a chart, so the
// inspector and the head teacher can see at a glance what has gone up or down.
// The table with every number is already in "1. Check answers", so it is not
// repeated here.
// resourceCounts: { counts: { [resourceId]: [previous, latest] }, year } or null
const ResourceTab = ({ resourceCounts, loading }) => {
    if (loading) {
        return <CircularLoader small />
    }
    const resources = getResourceGroups().flatMap((group) => group.resources)
    const rows = resourceCounts
        ? getResourceComparison(resourceCounts.counts, resources)
        : []

    if (rows.length === 0) {
        return (
            <NoticeBox title={i18n.t('No resource count for this school')}>
                {i18n.t(
                    'The chart is shown when resources have been counted in step 4 or the school has census numbers.'
                )}
            </NoticeBox>
        )
    }

    return (
        <div className={classes.card}>
            <Chart
                options={buildResourceCompareOptions(rows, resourceCounts.year)}
            />
            <p className={classes.note}>
                {i18n.t(
                    'All numbers and large changes are listed in "1. Check answers".'
                )}
            </p>
        </div>
    )
}

ResourceTab.propTypes = {
    loading: PropTypes.bool,
    resourceCounts: PropTypes.shape({
        counts: PropTypes.object.isRequired,
        year: PropTypes.number,
    }),
}

export default ResourceTab
