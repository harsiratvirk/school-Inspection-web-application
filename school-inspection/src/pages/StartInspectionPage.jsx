import i18n from '@dhis2/d2-i18n'
import { Button, NoticeBox } from '@dhis2/ui'
import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import InspectionTypeSummary from '../components/inspectionSetup/InspectionTypeSummary.jsx'
import InspectionVisitWarning from '../components/inspectionSetup/InspectionVisitWarning.jsx'
import SchoolInspectionSetup from '../components/inspectionSetup/SchoolInspectionSetup.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import { useInspectionTypeSelection } from '../hooks/useInspectionTypeSelection.js'
import { useResourceStepRequired } from '../hooks/useResourceStepRequired.js'
import { useVisitInspection } from '../hooks/useVisitInspection.js'
import { getInspectionDraft } from '../utils/inspectionReview/inspectionDraft.js'
import { getInspectionText } from '../utils/inspectionSetup/getInspectionText.js'
import { getInspectionStepPath } from '../utils/inspectionSetup/inspectionNavigation.js'
import { isInspectionSchool } from '../utils/inspectionSetup/isInspectionSchool.js'
import {
    getToday,
    getVisitDateError,
} from '../utils/inspectionSetup/visitDate.js'
import { clearTypedCounts } from '../utils/resourceCount/resourceCountDraft.js'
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
    // No draft means a new inspection, which must not reuse earlier resource numbers.
    useEffect(() => {
        if (!draft) {
            clearTypedCounts()
        }
    }, [draft])
    const today = getToday()
    const [visitDate, setVisitDate] = useState(draft?.occurredAt ?? today)
    const dateError = getVisitDateError(visitDate, today)
    const inspection = useVisitInspection(school, visitDate)
    const resourceStepRequired = useResourceStepRequired(school, visitDate)
    const { inspectionType, recommended, onTypeChange } =
        useInspectionTypeSelection(
            inspection,
            state?.inspectionType ?? draft?.inspectionType ?? null
        )
    const cannotContinue = Boolean(dateError) || inspection.state === 'loading'
    // Keep the same reference visit and draft when starting the form or opening history.
    const referenceEventId =
        inspection.state === 'error'
            ? undefined
            : (inspection.previousEventId ?? null)
    const navigationState = {
        ...state,
        school,
        inspectionType,
        inspectionDraft: {
            ...draft,
            schoolId: school?.id,
            school,
            occurredAt: visitDate,
            inspectionType,
            referenceEventId,
            // Confirm earlier improvements in Review, after inspecting the school.
            followUpReview:
                inspectionType === 'follow-up' &&
                draft?.referenceEventId === referenceEventId
                    ? draft?.followUpReview
                    : null,
            // Changed confirmations must be approved again in the new report.
            ...(draft?.reportPlan &&
            (draft.occurredAt !== visitDate ||
                draft.inspectionType !== inspectionType ||
                draft.referenceEventId !== referenceEventId)
                ? {
                      reportPlan: {
                          ...draft.reportPlan,
                          approved: false,
                          approvedAt: null,
                      },
                  }
                : {}),
            values: draft?.values ?? {},
            // A new date or type can change the later steps, so they must be passed again
            furthestStep:
                draft &&
                (draft.occurredAt !== visitDate ||
                    draft.inspectionType !== inspectionType)
                    ? 2
                    : draft?.furthestStep,
        },
    }
    const onStart = () => {
        if (
            !isInspectionSchool(school) ||
            getVisitDateError(visitDate) ||
            cannotContinue
        ) {
            return
        }
        navigate(
            getInspectionStepPath(3, { schoolId: school.id, inspectionType }),
            {
                state: navigationState,
            }
        )
    }
    const onViewInspection = () => {
        const setupPath = getInspectionStepPath(2, { schoolId: school.id })
        // Browser Back must restore the current choices, not the original entry state.
        navigate(setupPath, { replace: true, state: navigationState })
        navigate(
            `/previous-inspections?schoolId=${encodeURIComponent(school.id)}&eventId=${encodeURIComponent(inspection.previousEventId)}`,
            {
                state: {
                    inspectionReturn: {
                        path: setupPath,
                        state: navigationState,
                    },
                },
            }
        )
    }
    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <InspectionProgress
                    currentStep={2}
                    skipResourceCount={!resourceStepRequired}
                    navigationState={navigationState}
                    canGoForward={!cannotContinue && isInspectionSchool(school)}
                />
                <PageTitle className={classes.title}>
                    {i18n.t('Visit details')}
                </PageTitle>
            </header>
            {school ? (
                <>
                    <SchoolInspectionSetup
                        school={school}
                        inspection={inspection}
                        inspectionText={getInspectionText(inspection)}
                        visitDate={visitDate}
                        today={today}
                        dateError={dateError}
                        onDateChange={setVisitDate}
                        notice={
                            !dateError && (
                                <InspectionVisitWarning
                                    inspection={inspection}
                                    visitDate={visitDate}
                                    onViewInspection={onViewInspection}
                                />
                            )
                        }
                        typeSelector={
                            <InspectionTypeSummary
                                inspection={inspection}
                                value={inspectionType}
                                recommended={recommended}
                                onChange={onTypeChange}
                            />
                        }
                    />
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
