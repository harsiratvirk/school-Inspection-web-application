import i18n from '@dhis2/d2-i18n'
import {
    CircularLoader,
    NoticeBox,
    Tab,
    TabBar,
    SingleSelectField,
    SingleSelectOption,
} from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import { buildResourceCompareOptions } from '../../utils/analytics/analyticsCharts.js'
import { getResourceComparison } from '../../utils/analytics/resourceCounts.js'
import {
    getResourceTrends,
    buildResourceTrendOptions,
} from '../../utils/analytics/resourceTrends.js'
import { getResourceGroups } from '../../utils/resourceCountConfig.js'
import Chart from '../charts/Chart.jsx'
import classes from './ResourceCount.module.css'

// Reuses the original analytics graph with the same recorded counts as the table above.
const ResourceCountChart = ({
    resourceCounts,
    dataValues = [],
    loading,
    error,
}) => {
    const [tab, setTab] = useState('comparison')
    const [selected, setSelected] = useState(null)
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

    const trends = getResourceTrends(dataValues, resources)
    const available = resources.filter(
        (resource) => trends[resource.id]?.length > 0
    )
    const resource = available.find(({ id }) => id === selected) ?? available[0]
    const records = resource ? trends[resource.id] : []
    const comparisonOptions = buildResourceCompareOptions(
        rows,
        resourceCounts?.hasNewCounts
    )
    comparisonOptions.title = { text: null }
    comparisonOptions.accessibility = {
        description: i18n.t('Resource count comparison'),
    }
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
            <h2 className={classes.chartHeading}>
                {i18n.t('Resource charts')}
            </h2>
            <TabBar>
                <Tab
                    selected={tab === 'comparison'}
                    onClick={() => setTab('comparison')}
                >
                    {i18n.t('Compare counts')}
                </Tab>
                <Tab selected={tab === 'trend'} onClick={() => setTab('trend')}>
                    {i18n.t('Progress over time')}
                </Tab>
            </TabBar>
            {tab === 'comparison' ? (
                <>
                    <Chart options={comparisonOptions} />
                    <p className={classes.formHint}>
                        {i18n.t(
                            'Recorded years are shown with the counts. See the table above for changes.'
                        )}
                    </p>
                </>
            ) : resource ? (
                <>
                    <SingleSelectField
                        className={classes.trendSelector}
                        label={i18n.t('Resource')}
                        selected={resource.id}
                        onChange={({ selected }) => setSelected(selected)}
                    >
                        {available.map(({ id, label }) => (
                            <SingleSelectOption
                                key={id}
                                value={id}
                                label={label}
                            />
                        ))}
                    </SingleSelectField>
                    {records.length === 1 && (
                        <p className={classes.formHint}>
                            {i18n.t(
                                'Only one year is recorded for this resource.'
                            )}
                        </p>
                    )}
                    <Chart
                        options={buildResourceTrendOptions(resource, records)}
                    />
                    <p className={classes.formHint}>
                        {i18n.t(
                            'Missing years are shown as gaps. Totals include recorded categories only.'
                        )}
                    </p>
                </>
            ) : (
                <p className={classes.formHint}>
                    {i18n.t('No recorded counts available to show in a chart.')}
                </p>
            )}
        </section>
    )
}

ResourceCountChart.propTypes = {
    dataValues: PropTypes.array,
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
