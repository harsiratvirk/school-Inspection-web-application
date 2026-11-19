import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox, Tag } from '@dhis2/ui'
import React from 'react'
import useInspectionHistory from '../../hooks/useInspectionHistory.js'
import classes from '../../pages/ReviewPage.module.css'
import { toResourceCounts } from '../../utils/analytics/resourceCounts.js'
import { prepareReviewAnalytics } from '../../utils/analytics/reviewAnalytics.js'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import { getResourceGroups } from '../../utils/resourceCountConfig.js'
import InspectionAnalytics from '../analytics/InspectionAnalytics.jsx'

// Adapter for the analytics from feature/school-analytics; the current visit may be unsaved.
// resourceValues, resourceHistory and year come from ReviewContent, so the
// Resources tab uses the same resource numbers as "1. Check answers".
const ReviewAnalytics = ({
    current,
    previous,
    school,
    resourceValues,
    resourceHistory,
    year,
}) => {
    const day = getVisitDay(current.occurredAt)
    const history = useInspectionHistory(school.id, day)
    if (!day) {
        return (
            <NoticeBox title={i18n.t('Visit date unavailable')}>
                {i18n.t('Choose a valid visit date to view the results.')}
            </NoticeBox>
        )
    }
    const analytics = prepareReviewAnalytics(current, school, {
        ...history,
        reference: previous,
    })
    const resourceCounts = toResourceCounts({
        records: resourceHistory?.records,
        values: resourceValues,
        year,
        resources: getResourceGroups().flatMap((group) => group.resources),
    })
    return (
        <>
            <div className={classes.sectionHeading}>
                <h2>{i18n.t('Discuss the results with the head teacher')}</h2>
                <p>
                    {i18n.t(
                        'These results use the same answers and visit date as the answer review. Comparison schools are from the same district. Reference targets are project assumptions.'
                    )}
                </p>
                {analytics.school.learners !== null && (
                    <Tag neutral>
                        {i18n.t('Learner numbers are example data')}
                    </Tag>
                )}
            </div>
            {history.loading && (
                <div role="status">
                    <CircularLoader small />
                    <p>{i18n.t('Loading earlier inspections...')}</p>
                </div>
            )}
            {history.error && (
                <NoticeBox
                    warning
                    title={i18n.t('Could not load earlier inspections')}
                >
                    {i18n.t(
                        'Current answers are shown. Historical and school comparisons are unavailable. Refresh the page to try again.'
                    )}
                </NoticeBox>
            )}
            {!history.loading && (
                <InspectionAnalytics
                    {...analytics}
                    historyAvailable={!history.error}
                    clusterName={history.clusterName}
                    resourceCounts={resourceCounts}
                    resourcesLoading={resourceHistory?.state === 'loading'}
                    resourcesError={resourceHistory?.state === 'error'}
                />
            )}
        </>
    )
}
export default ReviewAnalytics
