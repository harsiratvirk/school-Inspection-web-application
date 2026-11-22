import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox, Tag } from '@dhis2/ui'
import React from 'react'
import useInspectionHistory from '../../hooks/useInspectionHistory.js'
import classes from '../../pages/ReviewPage.module.css'
import { prepareReviewAnalytics } from '../../utils/analytics/reviewAnalytics.js'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import InspectionAnalytics from '../analytics/InspectionAnalytics.jsx'

// Adapter for the analytics from feature/school-analytics; the current visit may be unsaved.
const ReviewAnalytics = ({ current, previous, school }) => {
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
    return (
        <>
            <div
                className={`${classes.sectionHeading} ${classes.headingDivider}`}
            >
                <h2>{i18n.t('Discuss the results with head teacher')}</h2>
                <p>
                    {i18n.t(
                        'Review the findings and agree on school improvements with the head teacher.'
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
                />
            )}
        </>
    )
}
export default ReviewAnalytics
