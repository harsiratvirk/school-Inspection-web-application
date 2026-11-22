import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import { buildResourceCompareOptions } from '../../utils/analytics/analyticsCharts.js'
import { getResourceComparison } from '../../utils/analytics/resourceCounts.js'
import { getResourceGroups } from '../../utils/resourceCountConfig.js'
import Chart from '../charts/Chart.jsx'
import classes from './ResourceCount.module.css'

// Reuses the original analytics graph with the same recorded counts as the table above.
const ResourceCountChart = ({ resourceCounts, loading, error }) => {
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
            <p className={classes.formHint}>
                {i18n.t('No recorded counts available to show in a chart.')}
            </p>
        )
    }

    return (
        <section
            className={classes.development}
            aria-label={i18n.t('Resource development')}
        >
            {historyNotice}
            <Chart
                options={buildResourceCompareOptions(
                    rows,
                    resourceCounts.hasNewCounts
                )}
            />
            <p className={classes.formHint}>
                {i18n.t(
                    'Recorded years are shown with the counts. See the table above for changes.'
                )}
            </p>
        </section>
    )
}

ResourceCountChart.propTypes = {
    loading: PropTypes.bool,
    error: PropTypes.bool,
    resourceCounts: PropTypes.shape({
        counts: PropTypes.object.isRequired,
        year: PropTypes.number,
        years: PropTypes.object,
        hasNewCounts: PropTypes.bool,
    }),
}

export default ResourceCountChart
