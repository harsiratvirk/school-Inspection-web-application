import i18n from '@dhis2/d2-i18n'
import { Card, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import { useReviewComparisons } from '../../hooks/useReviewComparisons.js'
import classes from '../../pages/ReviewPage.module.css'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import { ReviewConfirmation, ReviewActions } from './ReviewCompletion.jsx'
import ReviewInspections from './ReviewInspections.jsx'
import { ReviewResourceCountsView } from './ReviewResourceCounts.jsx'
import ReviewSchoolSummary from './ReviewSchoolSummary.jsx'

// Keep the confirmations and navigation for the current inspection together.
const ReviewContent = ({
    current,
    previous,
    school,
    historyState,
    draft,
    navigationState,
}) => {
    const [checkedAnswers, setCheckedAnswers] = useState(false)
    const [checkedValues, setCheckedValues] = useState(false)
    const {
        year,
        resourceValues,
        resourceHistory,
        groups,
        showPreviousInspection,
        hasWarnings,
        censusState,
    } = useReviewComparisons({ current, previous, historyState, draft })
    const canContinue = checkedAnswers && (!hasWarnings || checkedValues)
    const navigate = useNavigate()
    const goToReport = () => {
        // Continue only after the required boxes are checked.
        if (!canContinue) {
            return
        }
        navigate(
            current.event
                ? `/report?eventId=${encodeURIComponent(current.event)}`
                : `/report?schoolId=${encodeURIComponent(current.orgUnit)}`,
            {
                state: draft
                    ? navigationState
                    : { ...navigationState, school, eventId: current.event },
            }
        )
    }
    const goToResourceCount = () =>
        navigate(
            `/inspection/resource-count?schoolId=${encodeURIComponent(current.orgUnit)}${current.event ? `&eventId=${encodeURIComponent(current.event)}` : ''}`,
            {
                state: draft
                    ? navigationState
                    : {
                          school: {
                              ...school,
                              districtName: school.parent?.displayName,
                          },
                          eventId: current.event,
                      },
            }
        )
    const inspectionType =
        draft?.inspectionType ?? navigationState?.inspectionType
    return (
        <>
            <ReviewSchoolSummary
                school={school}
                occurredAt={current.occurredAt}
                inspectionType={inspectionType}
            />
            <Card className={classes.reviewCard}>
                <div className={classes.content}>
                    <div className={classes.sectionHeading}>
                        <h2>{i18n.t('Check inspection answers')}</h2>
                    </div>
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
                        confirmed={checkedValues}
                        onConfirmChange={setCheckedValues}
                        censusState={censusState}
                    />
                    <ReviewResourceCountsView
                        onEdit={goToResourceCount}
                        schoolId={current.orgUnit}
                        year={year}
                        values={resourceValues}
                        history={resourceHistory}
                    />
                    <ReviewConfirmation
                        checked={checkedAnswers}
                        onChange={setCheckedAnswers}
                        hasWarnings={hasWarnings}
                    />
                </div>
            </Card>
            <ReviewActions
                onBack={goToResourceCount}
                onContinue={goToReport}
                canContinue={canContinue}
                checkedAnswers={checkedAnswers}
                checkedValues={checkedValues}
                hasWarnings={hasWarnings}
            />
        </>
    )
}

export default ReviewContent
