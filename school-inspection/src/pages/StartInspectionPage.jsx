import i18n from '@dhis2/d2-i18n'
import { Button, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import InspectionSetupContext from '../components/inspectionSetup/InspectionSetupContext.jsx'
import InspectionTypeSummary from '../components/inspectionSetup/InspectionTypeSummary.jsx'
import SchoolInspectionSetup from '../components/inspectionSetup/SchoolInspectionSetup.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import { useFollowUpImprovements } from '../hooks/useFollowUpImprovements.js'
import { useInspectionTypeSelection } from '../hooks/useInspectionTypeSelection.js'
import { useLatestInspection } from '../hooks/useLatestInspection.js'
import { useVisitInspection } from '../hooks/useVisitInspection.js'
import { getVisitDay } from '../utils/inspectionReview/inspectionComparison.js'
import { getInspectionDraft } from '../utils/inspectionReview/inspectionDraft.js'
import { getInspectionText } from '../utils/inspectionSetup/getInspectionText.js'
import { isInspectionSchool } from '../utils/inspectionSetup/isInspectionSchool.js'
import {
    getToday,
    getVisitDateError,
} from '../utils/inspectionSetup/visitDate.js'
import classes from './StartInspectionPage.module.css'

// This route handles only schools assigned to the real inspection program.
const StartInspectionPage = () => {
    const { state } = useLocation()
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const school =
        state?.school?.id === searchParams.get('schoolId') &&
        isInspectionSchool(state.school)
            ? state.school
            : null
    const draft = getInspectionDraft(state, school?.id)
    const today = getToday()
    const [visitDate, setVisitDate] = useState(draft?.occurredAt ?? today)
    const dateError = getVisitDateError(visitDate, today)
    const inspection = useVisitInspection(school, visitDate)
    // Share the latest visit between the school heading and recommendations.
    const latest = useLatestInspection(school?.id)
    const latestSummary =
        latest.state === 'ready'
            ? {
                  state: latest.event ? 'recorded' : 'none',
                  date: getVisitDay(latest.event?.occurredAt),
              }
            : latest
    const { inspectionType, feedback, clearFeedback, onTypeChange } =
        useInspectionTypeSelection(
            inspection,
            state?.inspectionType ?? draft?.inspectionType ?? null
        )
    const followUp = useFollowUpImprovements({
        schoolId: school?.id,
        latest,
        visitDate,
        inspectionType,
        initial: draft?.followUpReview,
    })
    const cannotContinue =
        Boolean(dateError) ||
        inspection.state === 'loading' ||
        (inspectionType === 'follow-up' && latest.state === 'loading') ||
        (followUp.enabled && followUp.report.state === 'loading')
    const onStart = () => {
        if (
            !isInspectionSchool(school) ||
            getVisitDateError(visitDate) ||
            cannotContinue
        ) {
            return
        }
        const path =
            inspectionType === 'follow-up'
                ? '/inspection/follow-up'
                : '/inspection/form'
        navigate(`${path}?schoolId=${encodeURIComponent(school.id)}`, {
            state: {
                ...state,
                school,
                inspectionType,
                inspectionDraft: {
                    ...draft,
                    schoolId: school.id,
                    school,
                    occurredAt: visitDate,
                    inspectionType,
                    followUpReview: followUp.review,
                    // Changed confirmations must be approved again in the new report.
                    ...(draft?.reportPlan &&
                    JSON.stringify(draft.followUpReview ?? null) !==
                        JSON.stringify(followUp.review)
                        ? {
                              reportPlan: {
                                  ...draft.reportPlan,
                                  approved: false,
                                  approvedAt: null,
                              },
                          }
                        : {}),
                    values: draft?.values ?? {},
                },
            },
        })
    }
    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <InspectionProgress currentStep={2} />
                <PageTitle className={classes.title}>
                    {i18n.t('Choose inspection type')}
                </PageTitle>
            </header>
            {school ? (
                <>
                    <SchoolInspectionSetup
                        school={school}
                        inspection={inspection}
                        inspectionText={getInspectionText(latestSummary, {
                            latest: true,
                        })}
                        visitDate={visitDate}
                        today={today}
                        dateError={dateError}
                        onDateChange={(value) => {
                            setVisitDate(value)
                            clearFeedback()
                        }}
                        inspectionType={inspectionType}
                        onTypeChange={onTypeChange}
                        feedback={feedback}
                        typeSelector={
                            <InspectionTypeSummary
                                inspection={inspection}
                                value={inspectionType}
                                onChange={onTypeChange}
                            />
                        }
                    >
                        <InspectionSetupContext
                            schoolId={school.id}
                            inspection={inspection}
                            visitDate={visitDate}
                            latest={latest}
                            followUp={followUp}
                        />
                    </SchoolInspectionSetup>
                    <div className={classes.actions}>
                        <Button onClick={() => navigate('/schools')}>
                            {i18n.t('Back to school selection')}
                        </Button>
                        <Button
                            primary
                            disabled={cannotContinue}
                            onClick={onStart}
                        >
                            {inspectionType === 'follow-up'
                                ? i18n.t('Start follow-up inspection')
                                : i18n.t('Start routine inspection')}
                        </Button>
                    </div>
                </>
            ) : (
                <NoticeBox title={i18n.t('Choose a school')}>
                    <p>
                        {i18n.t(
                            'Select a school before starting an inspection.'
                        )}
                    </p>
                    <Button onClick={() => navigate('/schools')}>
                        {i18n.t('Choose a school')}
                    </Button>
                </NoticeBox>
            )}
        </main>
    )
}
export default StartInspectionPage
