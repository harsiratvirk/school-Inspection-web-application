import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Card,
    NoticeBox,
    Tab,
    TabBar,
    IconCheckmark16,
    IconEdit16,
    IconVisualizationColumn16,
} from '@dhis2/ui'
import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import { useReviewComparisons } from '../../hooks/useReviewComparisons.js'
import classes from '../../pages/ReviewPage.module.css'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import ReviewAnalytics from './ReviewAnalytics.jsx'
import { ReviewConfirmation, ReviewActions } from './ReviewCompletion.jsx'
import ReviewInspections from './ReviewInspections.jsx'
import ReviewReport from './ReviewReport.jsx'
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
    const [activeTab, setActiveTab] = useState('answers')
    const [analyticsOpened, setAnalyticsOpened] = useState(false)
    const [agreedActions, setAgreedActions] = useState(
        draft?.agreedActions ?? navigationState?.agreedActions ?? ''
    )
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
    // Keep the report plan with the same draft when navigating back.
    // This is navigation state only; no server save or approval happens here.
    const reviewState = {
        ...navigationState,
        ...(draft
            ? { inspectionDraft: { ...draft, agreedActions } }
            : { agreedActions }),
    }
    const goToReport = () => {
        // Continue only after the required boxes are checked.
        if (!canContinue) {
            return
        }
        setActiveTab('report')
    }
    const goToResourceCount = () =>
        navigate(
            `/inspection/resource-count?schoolId=${encodeURIComponent(current.orgUnit)}${current.event ? `&eventId=${encodeURIComponent(current.event)}` : ''}`,
            {
                state: draft
                    ? reviewState
                    : {
                          ...reviewState,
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
                <TabBar className={classes.reviewTabs}>
                    <Tab
                        className={classes.reviewTab}
                        icon={<IconCheckmark16 />}
                        selected={activeTab === 'answers'}
                        onClick={() => setActiveTab('answers')}
                    >
                        {i18n.t('1. Check answers')}
                    </Tab>
                    <Tab
                        className={classes.reviewTab}
                        icon={<IconVisualizationColumn16 />}
                        selected={activeTab === 'results'}
                        onClick={() => {
                            setAnalyticsOpened(true)
                            setActiveTab('results')
                        }}
                    >
                        {i18n.t('2. Discuss results')}
                    </Tab>
                    <Tab
                        className={classes.reviewTab}
                        icon={<IconEdit16 />}
                        selected={activeTab === 'report'}
                        disabled={!canContinue}
                        onClick={() => setActiveTab('report')}
                    >
                        {i18n.t('3. Report and approval')}
                    </Tab>
                </TabBar>
                {/* Keep the answer panel mounted so confirmations survive tab changes. */}
                <div hidden={activeTab !== 'answers'}>
                    <div className={classes.content}>
                        <div className={classes.sectionHeading}>
                            <h2>{i18n.t('Check inspection answers')}</h2>
                        </div>
                        {historyState === 'error' && (
                            <NoticeBox
                                warning
                                title={i18n.t(
                                    'Previous inspection unavailable'
                                )}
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
                            previousVisitDate={getVisitDay(
                                previous?.occurredAt
                            )}
                            confirmed={checkedValues}
                            onConfirmChange={setCheckedValues}
                            censusState={censusState}
                        />
                        {current.notes?.some((note) => note.value?.trim()) && (
                            <section
                                className={classes.observations}
                                aria-labelledby="review-observations-heading"
                            >
                                <h2 id="review-observations-heading">
                                    {i18n.t('Observations and recommendations')}
                                </h2>
                                {current.notes
                                    .filter((note) => note.value?.trim())
                                    .map((note, index) => (
                                        <p key={index}>{note.value}</p>
                                    ))}
                            </section>
                        )}
                        {/* Not shown when the user chose not to fill out a missing count. */}
                        {!navigationState?.resourceSkipped && (
                            <ReviewResourceCountsView
                                schoolId={current.orgUnit}
                                year={year}
                                values={resourceValues}
                                history={resourceHistory}
                            />
                        )}
                        <ReviewConfirmation
                            checked={checkedAnswers}
                            onChange={setCheckedAnswers}
                            hasWarnings={hasWarnings}
                        />
                    </div>
                </div>
                {analyticsOpened && (
                    <div hidden={activeTab !== 'results'}>
                        <div className={classes.content}>
                            <ReviewAnalytics
                                current={current}
                                school={school}
                                resourceValues={resourceValues}
                                resourceHistory={resourceHistory}
                                year={year}
                            />
                            {!canContinue && (
                                <div>
                                    <Button
                                        onClick={() => setActiveTab('answers')}
                                    >
                                        {i18n.t('Return to check answers')}
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
                <div hidden={activeTab !== 'report'}>
                    <ReviewReport
                        value={agreedActions}
                        onChange={setAgreedActions}
                    />
                </div>
            </Card>
            <ReviewActions
                showContinue={activeTab !== 'report'}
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
