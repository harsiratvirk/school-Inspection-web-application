import i18n from '@dhis2/d2-i18n'
import { Button, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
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
    inspectionType = 'routine',
}) => {
    const [historyChoice, setHistoryChoice] = useState(null)
    const historyKey = `${current.orgUnit}:${current.occurredAt}:${inspectionType}:${previous?.event}`
    // Reset the view for a different visit without changing review confirmation.
    const showHistory =
        inspectionType === 'follow-up' ||
        (historyChoice?.key === historyKey && historyChoice.visible)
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
            {previous && inspectionType !== 'follow-up' && (
                <div>
                    <Button
                        small
                        secondary
                        aria-expanded={showHistory}
                        aria-controls="inspection-answer-tables"
                        onClick={() =>
                            setHistoryChoice({
                                key: historyKey,
                                visible: !showHistory,
                            })
                        }
                    >
                        {showHistory
                            ? i18n.t('Hide previous answers')
                            : i18n.t('Compare with previous inspection')}
                    </Button>
                </div>
            )}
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
            <div id="inspection-answer-tables">
                <ReviewInspections
                    groups={groups}
                    historyState={historyState}
                    showPreviousInspection={showPreviousInspection}
                    showPreviousAnswers={showPreviousInspection && showHistory}
                    previousVisitDate={getVisitDay(previous?.occurredAt)}
                    confirmed={checkedAnswers}
                    censusState={censusState}
                />
            </div>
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
