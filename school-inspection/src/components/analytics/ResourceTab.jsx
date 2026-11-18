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
// Counts and their recorded years come from the same data as the review table.
const ResourceTab = ({ resourceCounts, loading, error }) => {
    if (loading) {
        return <CircularLoader small />
    }
    const resources = getResourceGroups().flatMap((group) => group.resources)
    const rows = resourceCounts
        ? getResourceComparison(
              resourceCounts.counts,
              resources,
              resourceCounts.years
          )
        : []

    const historyNotice = error ? (
        <NoticeBox warning title={i18n.t('Resource count history unavailable')}>
            {i18n.t(
                'Recorded counts could not be loaded. Refresh the page to try again.'
            )}
        </NoticeBox>
    ) : null
    if (rows.length === 0 && historyNotice) {
        return historyNotice
    }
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
        <>
            {historyNotice}
            <div className={classes.card}>
                <Chart
                    options={buildResourceCompareOptions(
                        rows,
                        resourceCounts.hasNewCounts
                    )}
                />
                <p className={classes.note}>
                    {i18n.t(
                        'All numbers and large changes are listed in "1. Check answers".'
                    )}
                </p>
            </div>
        </>
    )
}

ResourceTab.propTypes = {
    loading: PropTypes.bool,
    error: PropTypes.bool,
    resourceCounts: PropTypes.shape({
        counts: PropTypes.object.isRequired,
        year: PropTypes.number,
    }),
}

export default ResourceTab
