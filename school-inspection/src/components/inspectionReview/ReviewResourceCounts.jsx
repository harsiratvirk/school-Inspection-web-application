import i18n from '@dhis2/d2-i18n'
import { Button, CircularLoader, IconEdit16, NoticeBox } from '@dhis2/ui'
import React from 'react'
import { CENSUS_LIBRARY } from '../../api/config.js'
import { useResourceCountReview } from '../../hooks/useResourceCountReview.js'
import {
    COUNT_STATUS,
    compareResourceCounts,
} from '../../utils/compareResourceCounts.js'
import { hasEnteredResourceCounts } from '../../utils/inspectionReview/resourceCountHistory.js'
import { getResourceGroups } from '../../utils/resourceCountConfig.js'
import ResourceCountReviewTable from './ResourceCountReviewTable.jsx'
import classes from './ReviewAnswers.module.css'

// Show either new counts or recorded counts in the review table.
export const ReviewResourceCountsView = ({ values, year, onEdit, history }) => {
    const hasNewCounts = hasEnteredResourceCounts(values)
    const resources = getResourceGroups().flatMap((group) => group.resources)
    // Library is not a form field. Show its counts only in the history view.
    const reviewResources = hasNewCounts
        ? resources
        : [
              ...resources,
              {
                  id: 'library',
                  label: i18n.t('Library'),
                  censusUid: CENSUS_LIBRARY,
              },
          ]
    const rows = reviewResources
        .map((resource) => {
            const record = history.records?.[resource.censusUid]
            const raw = values?.[resource.id]
            const entered =
                raw != null && String(raw).trim() !== '' ? Number(raw) : null
            const previous = hasNewCounts ? record?.latest : record?.previous
            // Use the same change limits as the resource overview.
            const change =
                hasNewCounts && entered !== null && history.state === 'ready'
                    ? compareResourceCounts(previous?.value, entered)
                    : null
            const flagged =
                change?.status === COUNT_STATUS.DECREASE ||
                change?.status === COUNT_STATUS.INCREASE
            return {
                ...resource,
                entered,
                latest: record?.latest,
                previous,
                change,
                flagged,
            }
        })
        .filter((row) => row.latest || (hasNewCounts && row.entered !== null))
    return (
        <details className={classes.group}>
            <summary className={classes.groupSummary}>
                <span className={classes.groupSummaryText}>
                    <h3 id="review-resource-counts">
                        {i18n.t('Review resource counts')}
                    </h3>
                    <span className={classes.groupDescription}>
                        {hasNewCounts
                            ? i18n.t(
                                  'Counts entered during this visit. Not saved yet.'
                              )
                            : i18n.t(
                                  'No new resource count was entered during this visit.'
                              )}
                    </span>
                </span>
            </summary>
            {hasNewCounts && onEdit && (
                <div className={classes.groupActions}>
                    <Button
                        small
                        secondary
                        icon={<IconEdit16 />}
                        onClick={onEdit}
                    >
                        {i18n.t('Edit resource count')}
                    </Button>
                </div>
            )}
            {history.state === 'loading' && (
                <div className={classes.resourceStatus} role="status">
                    <CircularLoader small />
                    <p>{i18n.t('Loading earlier counts...')}</p>
                </div>
            )}
            {history.state === 'error' && (
                <div className={classes.resourceStatus}>
                    <NoticeBox
                        warning
                        title={i18n.t('Could not load earlier counts')}
                    >
                        {i18n.t('Refresh the page to try again.')}
                    </NoticeBox>
                </div>
            )}
            {rows.length > 0 && (hasNewCounts || history.state === 'ready') ? (
                <ResourceCountReviewTable
                    rows={rows}
                    newCounts={hasNewCounts}
                    historyState={history.state}
                    year={year}
                />
            ) : (
                history.state === 'ready' && (
                    <p className={classes.resourceStatus}>
                        {i18n.t('Not recorded')}
                    </p>
                )
            )}
        </details>
    )
}

// This wrapper can load counts on its own. ReviewPage shares its loaded data.
const ReviewResourceCounts = (props) => {
    const history = useResourceCountReview(
        props.schoolId,
        props.year,
        hasEnteredResourceCounts(props.values)
    )
    return <ReviewResourceCountsView {...props} history={history} />
}

export default ReviewResourceCounts
