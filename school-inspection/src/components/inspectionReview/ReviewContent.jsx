import i18n from '@dhis2/d2-i18n'
import {
    Button,
    IconArrowLeft16,
    Card,
    Tab,
    TabBar,
    IconCheckmark16,
    IconVisualizationColumn16,
} from '@dhis2/ui'
import React from 'react'
import { useReviewComparisons } from '../../hooks/useReviewComparisons.js'
import { useReviewFlow } from '../../hooks/useReviewFlow.js'
import classes from '../../pages/ReviewPage.module.css'
import { valuesToDataValues } from '../../utils/resourceCount/resourceCountSave.js'
import InspectionProgress from '../inspectionProgress/InspectionProgress.jsx'
import PageTitle from '../pageTitle/PageTitle.jsx'
import ReviewAnalytics from './ReviewAnalytics.jsx'
import ReviewAnswersPanel from './ReviewAnswersPanel.jsx'
import ReviewReport from './ReviewReport.jsx'
import ReviewSchoolSummary from './ReviewSchoolSummary.jsx'
import ReviewSubmission from './ReviewSubmission.jsx'

// Arrange the review tabs. useReviewFlow keeps their state and handles navigation.
const ReviewContent = ({
    current,
    previous,
    school,
    historyState,
    draft,
    navigationState,
}) => {
    const comparisons = useReviewComparisons({
        current,
        previous,
        historyState,
        draft,
    })
    const { year } = comparisons
    const {
        reviewState,
        tabsRef,
        activeTab,
        analyticsOpened,
        submissionLocked,
        setSubmissionLocked,
        reportPlan,
        followUp,
        followUpReview,
        onFollowUpChange,
        setReportPlan,
        checkedAnswers,
        setCheckedAnswers,
        canContinue,
        pendingReport,
        inspectionType,
        selectTab,
        goToTab,
        goToResourceCount,
        savePendingReport,
        onSubmitted,
    } = useReviewFlow({
        current,
        previous,
        school,
        draft,
        navigationState,
        historyState,
    })
    // A count typed in step 4 is saved together with the inspection when it is sent.
    const resourceDataValues =
        draft?.resourceScenario === 'empty' && !navigationState?.resourceSkipped
            ? valuesToDataValues(draft.resourceFormValues)
            : []
    const resourceCount =
        resourceDataValues.length > 0
            ? {
                  orgUnit: current.orgUnit,
                  period: String(year),
                  dataValues: resourceDataValues,
              }
            : null
    return (
        <>
            <header className={classes.header}>
                <InspectionProgress
                    currentStep={5}
                    skipResourceCount={draft?.skipResourceCount}
                    navigationState={reviewState}
                    disabled={submissionLocked}
                />
                <PageTitle>{i18n.t('Review inspection')}</PageTitle>
            </header>
            <div className={classes.reviewContent}>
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
                                disabled={submissionLocked}
                                onClick={() => selectTab('answers')}
                            >
                                {i18n.t('1. Check answers')}
                            </Tab>
                            <Tab
                                className={classes.reviewTab}
                                icon={<IconVisualizationColumn16 />}
                                selected={activeTab === 'results'}
                                disabled={!canContinue || submissionLocked}
                                onClick={() => selectTab('results')}
                            >
                                {i18n.t('2. View results')}
                            </Tab>
                        </TabBar>
                    </div>
                    {/* Keep the answer panel mounted so confirmations survive tab changes. */}
                    <div hidden={activeTab !== 'answers'}>
                        <ReviewAnswersPanel
                            current={current}
                            previous={previous}
                            historyState={historyState}
                            resourceSkipped={navigationState?.resourceSkipped}
                            comparisons={comparisons}
                            inspectionType={inspectionType}
                            checkedAnswers={checkedAnswers}
                            onCheckedChange={setCheckedAnswers}
                            onContinue={() => goToTab('results')}
                        />
                    </div>
                    {analyticsOpened && (
                        <div hidden={activeTab !== 'results'}>
                            <div className={classes.content}>
                                <ReviewAnalytics
                                    current={current}
                                    previous={previous}
                                    school={school}
                                />
                                <ReviewReport
                                    key={`${current.orgUnit}:${current.occurredAt}:${inspectionType}`}
                                    inspectionType={inspectionType ?? 'routine'}
                                    followUpState={
                                        followUp.enabled
                                            ? followUp.report.state
                                            : null
                                    }
                                    onFollowUpChange={
                                        !pendingReport
                                            ? onFollowUpChange
                                            : undefined
                                    }
                                    followUpReview={followUpReview}
                                    plan={reportPlan}
                                    onChange={setReportPlan}
                                    disabled={submissionLocked}
                                >
                                    {/* Keep submission state while this panel is hidden to prevent duplicate sends. */}
                                    <ReviewSubmission
                                        followUpReview={followUpReview}
                                        current={current}
                                        school={school}
                                        plan={reportPlan}
                                        inspectionType={inspectionType}
                                        pendingReport={pendingReport}
                                        locked={submissionLocked}
                                        onSubmissionLockChange={
                                            setSubmissionLocked
                                        }
                                        onPendingReport={savePendingReport}
                                        canSubmit={
                                            activeTab === 'results' &&
                                            canContinue &&
                                            !(
                                                followUp.enabled &&
                                                followUp.report.state ===
                                                    'loading'
                                            ) &&
                                            reportPlan.approved &&
                                            Boolean(
                                                reportPlan.headTeacherName.trim()
                                            )
                                        }
                                        onBack={() => goToTab('answers')}
                                        onSubmitted={onSubmitted}
                                        resourceCount={resourceCount}
                                    />
                                </ReviewReport>
                            </div>
                        </div>
                    )}
                </Card>
                {/* This button leaves Review, so it stays outside the tab content. */}
                <footer className={classes.actions}>
                    <Button
                        secondary
                        icon={<IconArrowLeft16 />}
                        onClick={goToResourceCount}
                        disabled={submissionLocked}
                    >
                        {draft?.skipResourceCount
                            ? i18n.t('Back to inspection form')
                            : i18n.t('Back to resource count')}
                    </Button>
                </footer>
            </div>
        </>
    )
}

export default ReviewContent
