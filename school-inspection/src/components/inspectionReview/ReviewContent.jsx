import i18n from '@dhis2/d2-i18n'
import {
    Button,
    IconArrowLeft16,
    Card,
    NoticeBox,
    Tab,
    TabBar,
    IconCheckmark16,
    IconEdit16,
    IconVisualizationColumn16,
} from '@dhis2/ui'
import React, { useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useReviewComparisons } from '../../hooks/useReviewComparisons.js'
import classes from '../../pages/ReviewPage.module.css'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import ReviewAnalytics from './ReviewAnalytics.jsx'
import {
    ReviewConfirmation,
    ReviewActions,
    ReviewContinueAction,
} from './ReviewCompletion.jsx'
import ReviewInspections from './ReviewInspections.jsx'
import ReviewReport from './ReviewReport.jsx'
import { ReviewResourceCountsView } from './ReviewResourceCounts.jsx'
import ReviewSchoolSummary from './ReviewSchoolSummary.jsx'
import ReviewSubmission from './ReviewSubmission.jsx'

// Keep the confirmations and navigation for the current inspection together.
const ReviewContent = ({
    current,
    previous,
    school,
    historyState,
    draft,
    navigationState,
}) => {
    const tabsRef = useRef(null)
    const scrollToTab = useRef(false)
    const focusTab = useRef(false)
    const [activeTab, setActiveTab] = useState('answers')
    const [analyticsOpened, setAnalyticsOpened] = useState(false)
    const [reportPlan, setReportPlan] = useState(() => {
        const existingPlan = draft?.reportPlan ?? navigationState?.reportPlan
        if (existingPlan) {
            return existingPlan
        }
        // Keep any text entered with the previous report design.
        return {
            improvements: [
                {
                    id: 1,
                    description:
                        draft?.agreedActions ??
                        navigationState?.agreedActions ??
                        '',
                    responsible: '',
                    dueDate: '',
                },
            ],
            headTeacherName: '',
            approved: false,
        }
    })
    const [checkedAnswers, setCheckedAnswers] = useState(false)
    const {
        year,
        resourceValues,
        resourceHistory,
        groups,
        showPreviousInspection,
        hasWarnings,
        censusState,
    } = useReviewComparisons({ current, previous, historyState, draft })
    const canContinue = checkedAnswers
    const navigate = useNavigate()
    // Keep the report plan with the same draft when navigating back.
    // This is navigation state only; no server save or approval happens here.
    const reviewState = {
        ...navigationState,
        ...(draft
            ? { inspectionDraft: { ...draft, reportPlan } }
            : { reportPlan }),
    }
    // Scroll after React shows the new panel, so its height cannot move us back down.
    useLayoutEffect(() => {
        if (!scrollToTab.current) {
            return
        }
        scrollToTab.current = false
        tabsRef.current?.scrollIntoView?.({
            block: 'start',
            behavior: 'instant',
        })
        if (focusTab.current) {
            focusTab.current = false
            const index = ['answers', 'results', 'report'].indexOf(activeTab)
            tabsRef.current
                ?.querySelectorAll('[role="tab"]')
                [index]?.focus({ preventScroll: true })
        }
    }, [activeTab])

    // Use the same confirmation rule for tabs and the Continue button.
    const selectTab = (tab) => {
        if (tab !== 'answers' && !canContinue) {
            return false
        }
        if (tab === 'results') {
            setAnalyticsOpened(true)
        }
        if (tab !== activeTab) {
            scrollToTab.current = true
        }
        setActiveTab(tab)
        return true
    }
    const goToTab = (tab) => {
        if (selectTab(tab)) {
            focusTab.current = true
        }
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
                <div ref={tabsRef}>
                    <TabBar className={classes.reviewTabs}>
                        <Tab
                            className={classes.reviewTab}
                            icon={<IconCheckmark16 />}
                            selected={activeTab === 'answers'}
                            onClick={() => selectTab('answers')}
                        >
                            {i18n.t('1. Check answers')}
                        </Tab>
                        <Tab
                            className={classes.reviewTab}
                            icon={<IconVisualizationColumn16 />}
                            selected={activeTab === 'results'}
                            disabled={!canContinue}
                            onClick={() => selectTab('results')}
                        >
                            {i18n.t('2. View results')}
                        </Tab>
                        <Tab
                            className={classes.reviewTab}
                            icon={<IconEdit16 />}
                            selected={activeTab === 'report'}
                            disabled={!canContinue}
                            onClick={() => selectTab('report')}
                        >
                            {i18n.t('3. Report and approval')}
                        </Tab>
                    </TabBar>
                </div>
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
                            confirmed={checkedAnswers}
                            censusState={censusState}
                        />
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
                        >
                            <ReviewContinueAction
                                onContinue={() => goToTab('results')}
                                canContinue={canContinue}
                                checkedAnswers={checkedAnswers}
                            />
                        </ReviewConfirmation>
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
                            <ReviewActions
                                onBack={() => goToTab('answers')}
                                onContinue={() => goToTab('report')}
                                disabled={!canContinue}
                            />
                        </div>
                    </div>
                )}
                <div hidden={activeTab !== 'report'}>
                    <ReviewReport
                        notes={current.notes}
                        plan={reportPlan}
                        onChange={setReportPlan}
                    >
                        {/* Keep submission state when switching tabs to prevent duplicate sends. */}
                        <ReviewSubmission
                            current={current}
                            school={school}
                            canSubmit={
                                activeTab === 'report' &&
                                canContinue &&
                                reportPlan.approved &&
                                Boolean(reportPlan.headTeacherName.trim())
                            }
                            onBack={() => goToTab('results')}
                            onSubmitted={({ eventId }) =>
                                navigate(
                                    `/inspection/submitted?eventId=${encodeURIComponent(eventId)}`,
                                    {
                                        state: {
                                            ...reviewState,
                                            school,
                                            occurredAt: getVisitDay(
                                                current.occurredAt
                                            ),
                                            eventId,
                                        },
                                        replace: true,
                                    }
                                )
                            }
                        />
                    </ReviewReport>
                </div>
            </Card>
            {/* This button leaves Review, so it stays outside the tab content. */}
            <footer className={classes.actions}>
                <Button
                    secondary
                    icon={<IconArrowLeft16 />}
                    onClick={goToResourceCount}
                >
                    {i18n.t('Back to resource count')}
                </Button>
            </footer>
        </>
    )
}

export default ReviewContent
