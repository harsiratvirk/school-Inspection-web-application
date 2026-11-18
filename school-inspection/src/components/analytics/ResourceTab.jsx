import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import classes from './InspectionAnalytics.module.css'
import Chart from '@/components/charts/Chart'
import ResourceCountComparison from '@/components/resourceCount/ResourceCountComparison'
import { buildResourceCompareOptions } from '@/utils/analytics/analyticsCharts'
import { getResourceComparison } from '@/utils/analytics/resourceCounts'
import { getResourceGroups } from '@/utils/resourceCountConfig'

// Tab 4: the resource count (requirement 2) shown in the analytics, so the
// inspector and the head teacher also talk about resources.
// Reuses the table from the resource count step, so both show the same thing.
// resourceCounts: { counts: { [resourceId]: [previous, latest] }, year } or null
const ResourceTab = ({ resourceCounts, loading }) => {
    if (loading) {
        return <CircularLoader small />
    }
    if (!resourceCounts) {
        return (
            <NoticeBox title={i18n.t('No resource count for this school')}>
                {i18n.t(
                    'The resources are shown here when the school has numbers from the census or a resource count.'
                )}
            </NoticeBox>
        )
    }

    const resources = getResourceGroups().flatMap((group) => group.resources)
    const rows = getResourceComparison(resourceCounts.counts, resources)

    return (
        <>
            {rows.length > 0 && (
                <div className={classes.card}>
                    <Chart
                        options={buildResourceCompareOptions(
                            rows,
                            resourceCounts.year
                        )}
                    />
                </div>
            )}
            <ResourceCountComparison
                counts={resourceCounts.counts}
                year={resourceCounts.year}
            />
        </>
    )
}

ResourceTab.propTypes = {
    loading: PropTypes.bool,
    resourceCounts: PropTypes.shape({
        counts: PropTypes.object.isRequired,
        year: PropTypes.number.isRequired,
    }),
}

export default ResourceTab
