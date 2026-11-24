// Keep answers in the draft until the final submission. Both inspection types use this form.
import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { SECTIONS } from '../api/fields.js'
import { resourceCountStepQuery } from '../api/resourceCountQueries.js'
import ErrorSummary from '../components/form/ErrorSummary'
import FieldRow from '../components/form/FieldRow'
import FormSection from '../components/form/FormSection'
import ObservationsField from '../components/form/ObservationsField.jsx'
import PreviousVisitNotice from '../components/form/PreviousVisitNotice.jsx'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import { usePreviousInspection } from '../hooks/usePreviousInspection.js'
import { getInspectionDraft } from '../utils/inspectionReview/inspectionDraft.js'
import { getInspectionStepPath } from '../utils/inspectionSetup/inspectionNavigation.js'
import { isInspectionSchool } from '../utils/inspectionSetup/isInspectionSchool.js'
import {
    formatVisitDate,
    getToday,
    getVisitDateError,
} from '../utils/inspectionSetup/visitDate.js'
import { prepareStepResourceCounts } from '../utils/resourceCount/resourceCountStep.js'
import { validate } from '../utils/validate.js'
import classes from './InspectionFormPage.module.css'

// Check these fields as soon as the user enters a value.
const LIVE_FIELDS = ['XIgpDhDC4Ol'] // clean and secure classrooms

// Step 3: the inspection form, used for both routine and follow-up
const InspectionFormPage = ({ inspectionType: routeType }) => {
    const navigate = useNavigate()
    const { state } = useLocation()
    const [searchParams] = useSearchParams()
    const savedEventId = searchParams.get('eventId')
    const school =
        state?.school?.id === searchParams.get('schoolId') ? state.school : null
    const draft = getInspectionDraft(state, school?.id)
    const inspectionType =
        routeType ?? state?.inspectionType ?? draft?.inspectionType ?? 'routine'
    const isFollowUp = inspectionType === 'follow-up'
    const visitDate = draft?.occurredAt ?? getToday()
    const previousVisit = usePreviousInspection({
        school,
        visitDate,
        isFollowUp: isFollowUp && !savedEventId,
        referenceEventId: draft?.referenceEventId,
    })
    const [observations, setObservations] = useState(draft?.observations ?? '')
    // Restore unsaved answers when the user comes back.
    const [values, setValues] = useState(draft?.values ?? {})
    // Show missing required answers only after Continue is pressed.
    const [showErrors, setShowErrors] = useState(false)
    const [errorAttempt, setErrorAttempt] = useState(0)
    const [navigationError, setNavigationError] = useState(null)
    const updatedDraft = {
        ...draft,
        schoolId: school?.id,
        school,
        values,
        inspectionType,
        observations,
        // Keep the date chosen in setup. Use the local date only if none was passed.
        occurredAt: draft?.occurredAt ?? getToday(),
    }

    const resourceYear = Number(visitDate.slice(0, 4))
    const resourceQuery = useDataQuery(resourceCountStepQuery, {
        variables: { orgUnit: school?.id, year: resourceYear },
        lazy: !isInspectionSchool(school) || Boolean(savedEventId),
    })
    // Any saved resource count for the visit year skips annual capture.
    const skipResourceCount =
        !resourceQuery.error &&
        prepareStepResourceCounts(resourceQuery.data, resourceYear, school?.id)
            .alreadyFilled
    // Show Resources only after a successful check confirms no counts for this year.
    const showResourceStep =
        Boolean(resourceQuery.data) &&
        !resourceQuery.loading &&
        !resourceQuery.fetching &&
        !resourceQuery.error &&
        !skipResourceCount

    const problems = validate(values)
    // Show invalid values while typing. Check empty fields on Continue.
    const errors = Object.fromEntries(
        problems
            .filter(
                (p) =>
                    showErrors ||
                    (LIVE_FIELDS.includes(p.fieldId) && values[p.fieldId])
            )
            .map((p) => [p.fieldId, p.message])
    )

    const onChange = (id, value) =>
        setValues((prev) => ({ ...prev, [id]: value }))

    const onBack = () => {
        // Send the same school details back without loading them again.
        if (school) {
            navigate(getInspectionStepPath(2, { schoolId: school.id }), {
                state: {
                    school,
                    inspectionDraft: updatedDraft,
                    inspectionType: updatedDraft.inspectionType,
                },
            })
        } else {
            navigate('/schools')
        }
    }

    // Pass unsaved answers to the next step. Do not submit here.
    const onContinue = () => {
        if (
            resourceQuery.loading ||
            resourceQuery.fetching ||
            resourceQuery.error ||
            !resourceQuery.data
        ) {
            return
        }
        if (isFollowUp && !previousVisit.followUpPossible) {
            return
        }
        if (!isInspectionSchool(school)) {
            setNavigationError(
                i18n.t('Choose an available school before continuing.')
            )
            return
        }
        // Stop here if the visit date is invalid or in the future.
        const dateError = getVisitDateError(updatedDraft.occurredAt)
        if (dateError) {
            setNavigationError(dateError)
            return
        }
        setShowErrors(true)
        if (problems.length > 0) {
            setErrorAttempt((attempt) => attempt + 1)
            return
        }
        // Recorded annual counts need no extra stop between the form and Review.
        navigate(
            getInspectionStepPath(skipResourceCount ? 5 : 4, {
                schoolId: school.id,
            }),
            {
                state: {
                    ...state,
                    school,
                    inspectionType,
                    resourceSkipped: skipResourceCount
                        ? true
                        : state?.resourceSkipped,
                    inspectionDraft: { ...updatedDraft, skipResourceCount },
                },
            }
        )
    }

    // Keep the saved inspection ID when the user goes back.
    if (savedEventId) {
        return (
            <main className={classes.page}>
                <header className={classes.header}>
                    <InspectionProgress currentStep={3} />
                    <PageTitle className={classes.title}>
                        {i18n.t('Saved inspection')}
                    </PageTitle>
                </header>
                <NoticeBox
                    title={i18n.t('This inspection has already been saved')}
                >
                    <p>
                        {i18n.t(
                            'You can view the saved answers in the review. Editing saved answers is not available here yet.'
                        )}
                    </p>
                    <Button
                        onClick={() =>
                            navigate(
                                getInspectionStepPath(5, {
                                    eventId: savedEventId,
                                })
                            )
                        }
                    >
                        {i18n.t('Review saved inspection')}
                    </Button>
                </NoticeBox>
            </main>
        )
    }

    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <InspectionProgress
                    currentStep={3}
                    skipResourceCount={!showResourceStep}
                    navigationState={{
                        ...state,
                        school,
                        inspectionType,
                        inspectionDraft: updatedDraft,
                    }}
                    // Later steps open only when the answers are valid (Norman: constraints)
                    canGoForward={
                        problems.length === 0 &&
                        isInspectionSchool(school) &&
                        !(isFollowUp && !previousVisit.followUpPossible)
                    }
                    // Otherwise show what must be fixed, as Continue does (Norman: feedback)
                    onBlockedForward={() => {
                        setShowErrors(true)
                        setErrorAttempt((attempt) => attempt + 1)
                    }}
                />
                <PageTitle className={classes.title}>
                    {isFollowUp
                        ? i18n.t('Follow-up inspection form')
                        : i18n.t('Routine inspection form')}
                </PageTitle>
                <p className={classes.description}>
                    {i18n.t(
                        'Answer every question. Missing answers are marked in red.'
                    )}
                </p>
            </header>
            <div className={classes.formContent}>
                {isFollowUp && previousVisit.previous && (
                    <p className={classes.historyReference}>
                        {i18n.t('Previous inspection: {{date}}', {
                            nsSeparator: false,
                            date: formatVisitDate(
                                previousVisit.previous.date.slice(0, 10)
                            ),
                        })}
                    </p>
                )}
                {isFollowUp &&
                    (previousVisit.loading ||
                        previousVisit.error ||
                        !previousVisit.followUpPossible) && (
                        <div className={classes.previousVisit}>
                            <PreviousVisitNotice {...previousVisit} />
                        </div>
                    )}
                <div id="inspection-questions">
                    {SECTIONS.map((section) => (
                        <FormSection key={section.id} title={section.title}>
                            {section.fields.map((field) => (
                                <FieldRow
                                    key={field.id}
                                    field={field}
                                    values={values}
                                    errors={errors}
                                    onChange={onChange}
                                    previousValues={
                                        isFollowUp
                                            ? previousVisit.previous?.values
                                            : null
                                    }
                                />
                            ))}
                        </FormSection>
                    ))}
                </div>
                <ObservationsField
                    value={observations}
                    onChange={setObservations}
                />
                {showErrors && (
                    <ErrorSummary
                        problems={problems}
                        focusRequest={errorAttempt}
                    />
                )}
                {navigationError && (
                    <NoticeBox error title={i18n.t('Could not continue')}>
                        {navigationError}
                    </NoticeBox>
                )}

                {resourceQuery.error && (
                    <NoticeBox
                        error
                        title={i18n.t('Could not load resource counts')}
                    >
                        <p>
                            {i18n.t(
                                'Check your connection and try again before continuing.'
                            )}
                        </p>
                        <Button onClick={() => resourceQuery.refetch()}>
                            {i18n.t('Try again')}
                        </Button>
                    </NoticeBox>
                )}

                {skipResourceCount && !resourceQuery.fetching && (
                    <p className={classes.description} role="status">
                        {i18n.t(
                            'Resource counts for {{year}} are already recorded. Continue to review.',
                            { year: resourceYear }
                        )}
                    </p>
                )}

                <div className={classes.actions}>
                    <Button icon={<IconArrowLeft16 />} onClick={onBack}>
                        {i18n.t('Back to visit details')}
                    </Button>
                    <Button
                        primary
                        disabled={
                            !isInspectionSchool(school) ||
                            resourceQuery.loading ||
                            resourceQuery.fetching ||
                            Boolean(resourceQuery.error) ||
                            !resourceQuery.data ||
                            (isFollowUp && !previousVisit.followUpPossible)
                        }
                        onClick={onContinue}
                    >
                        {resourceQuery.loading || resourceQuery.fetching
                            ? i18n.t('Checking resource counts...')
                            : skipResourceCount
                              ? i18n.t('Continue to review')
                              : i18n.t('Continue to resource count')}
                    </Button>
                </div>
            </div>
        </main>
    )
}

export default InspectionFormPage
