import i18n from '@dhis2/d2-i18n'
import { NoticeBox } from '@dhis2/ui'
import React from 'react'
import classes from '../../pages/ReviewPage.module.css'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import InspectorComments from './InspectorComments.jsx'
import {
    ReviewConfirmation,
    ReviewContinueAction,
} from './ReviewCompletion.jsx'
import ReviewInspections from './ReviewInspections.jsx'
import { ReviewResourceCountsView } from './ReviewResourceCounts.jsx'

// Show the inspection and resource comparisons, followed by the review confirmation.
const ReviewAnswersPanel = ({
    current,
    previous,
    historyState,
    resourceSkipped,
    comparisons,
    checkedAnswers,
    onCheckedChange,
    onContinue,
}) => {
    const {
        year,
        resourceValues,
        resourceHistory,
        groups,
        showPreviousInspection,
        hasWarnings,
        censusState,
    } = comparisons
    return (
        <div className={classes.content}>
            <div
                className={`${classes.sectionHeading} ${classes.headingDivider}`}
            >
                <h2>{i18n.t('Review inspection answers')}</h2>
            </div>
            <InspectorComments notes={current.notes} />
            {historyState === 'error' && (
                <NoticeBox
                    warning
                    title={i18n.t('Previous inspection unavailable')}
                >
                    {i18n.t(
                        'The current answers are shown, but historical comparisons could not be loaded. Refresh the page to try again.'
                    )}
                </NoticeBox>
            )}
            {historyState === 'date-unavailable' && (
                <NoticeBox
                    warning
                    title={i18n.t('Inspection date unavailable')}
                >
                    {i18n.t(
                        'The inspection has no valid visit date, so a previous inspection cannot be selected reliably.'
                    )}
                </NoticeBox>
            )}
            <ReviewInspections
                groups={groups}
                historyState={historyState}
                showPreviousInspection={showPreviousInspection}
                previousVisitDate={getVisitDay(previous?.occurredAt)}
                confirmed={checkedAnswers}
                censusState={censusState}
            />
            {/* Not shown when the user chose not to fill out a missing count. */}
            {!resourceSkipped && (
                <ReviewResourceCountsView
                    schoolId={current.orgUnit}
                    year={year}
                    values={resourceValues}
                    history={resourceHistory}
                    confirmed={checkedAnswers}
                />
            )}
            <ReviewConfirmation
                checked={checkedAnswers}
                onChange={onCheckedChange}
                hasWarnings={hasWarnings}
            />
            <ReviewContinueAction
                onContinue={onContinue}
                canContinue={checkedAnswers}
                checkedAnswers={checkedAnswers}
            />
        </div>
    )
}

export default ReviewAnswersPanel
