// Use the visit year to decide whether to enter counts or show counts already recorded.
import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    ButtonStrip,
    CssVariables,
    IconArrowLeft16,
    NoticeBox,
} from '@dhis2/ui'
import React, { useState } from 'react'
import {
    Navigate,
    useLocation,
    useNavigate,
    useSearchParams,
} from 'react-router'
import { resourceCountStepQuery } from '../api/resourceCountQueries.js'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
// Resource counts belong to an annual dataset, separate from inspection events.
import { getInspectionDraft } from '../utils/inspectionReview/inspectionDraft.js'
import { getInspectionStepPath } from '../utils/inspectionSetup/inspectionNavigation.js'
import { getToday } from '../utils/inspectionSetup/visitDate.js'
import {
    readTypedCounts,
    rememberTypedCounts,
} from '../utils/resourceCount/resourceCountDraft.js'
import {
    getInspectionCounts,
    getRequiredResources,
    getUnavailableResources,
} from '../utils/resourceCount/resourceCountFromInspection.js'
import { valuesToDataValues } from '../utils/resourceCount/resourceCountSave.js'
import { prepareStepResourceCounts } from '../utils/resourceCount/resourceCountStep.js'
import InspectionProgress from '@/components/inspectionProgress/InspectionProgress'
import classes from '@/components/resourceCount/ResourceCount.module.css'
import ResourceCountComparison from '@/components/resourceCount/ResourceCountComparison'
import ResourceCountForm from '@/components/resourceCount/ResourceCountForm'
// Load real annual counts for this step; local demos do not mount this page.
import { getResourceGroups } from '@/utils/resourceCount/resourceCountConfig'

// Step data is queried through the API module and adapted by pure helpers.
// Resource counting between the inspection form and Review.
const ResourceCountStepPage = () => {
    const navigate = useNavigate()
    const { state } = useLocation()
    const [searchParams] = useSearchParams()
    // Use the selected school ID for the count request.
    const schoolId = searchParams.get('schoolId')
    // Only use the passed school when it matches the ID in this page's URL.
    const school = state?.school?.id === schoolId ? state.school : null
    // Avoid showing invented school details when navigation state is missing.
    const schoolName = school?.displayName ?? i18n.t('Selected school')
    const eventId = searchParams.get('eventId')
    const draft = getInspectionDraft(state, school?.id)
    // Use the visit year, so a late entry stays with the year of the school visit.
    const year = Number((draft?.occurredAt ?? getToday()).slice(0, 4))

    // Load annual values and their category IDs together.
    const { data, loading, error } = useDataQuery(resourceCountStepQuery, {
        variables: { orgUnit: schoolId, year },
        lazy: !schoolId,
    })
    const [saveError, setSaveError] = useState(null)
    const rememberTypedValues = (typed) => {
        rememberTypedCounts(schoolId, draft?.occurredAt, typed)
        setTypedValues(typed)
    }
    // Keep the progress links in sync with counts still being edited.
    const [typedValues, setTypedValues] = useState(
        () =>
            draft?.resourceFormValues ??
            readTypedCounts(schoolId, draft?.occurredAt)
    )
    // Missing counts are optional: null until the user answers the question.
    // Numbers typed before count as an answer, so the question is not asked again.
    const [fillOut, setFillOut] = useState(typedValues ? true : null)

    const prepared = prepareStepResourceCounts(data, year, schoolId)
    const {
        previousYear,
        previousYears,
        previousTotals,
        previousCombos,
        combosByResource,
        alreadyFilled,
        savedValues,
        counts,
    } = prepared
    const editingThisVisit =
        Boolean(typedValues) ||
        (alreadyFilled && draft?.resourceScenario === 'empty')
    const showForm = !alreadyFilled || editingThisVisit
    const asking = !alreadyFilled && fillOut === null

    // Keep the visit date, category values and totals in the navigation draft.
    // Nothing is saved here. Skipping hides resource counts in Review.
    const getNavigationState = (
        enteredTotals,
        skipped = false,
        formValues
    ) => ({
        ...state,
        resourceSkipped: skipped,
        inspectionDraft: draft
            ? {
                  ...(enteredTotals
                      ? {
                            ...draft,
                            resourceScenario: 'empty',
                            resourceValues: enteredTotals,
                        }
                      : {
                            ...draft,
                            resourceScenario:
                                draft.resourceScenario === 'empty'
                                    ? 'empty'
                                    : 'filled',
                        }),
                  ...(formValues ? { resourceFormValues: formValues } : {}),
                  skipResourceCount: false,
              }
            : undefined,
    })

    const goBack = (formValues) =>
        navigate(
            getInspectionStepPath(3, {
                schoolId: school?.id,
                eventId,
                inspectionType: draft?.inspectionType ?? state?.inspectionType,
            }),
            { state: getNavigationState(undefined, false, formValues) }
        )
    const goToReview = (enteredTotals, skipped, formValues) =>
        navigate(
            getInspectionStepPath(5, eventId ? { eventId } : { schoolId }),
            { state: getNavigationState(enteredTotals, skipped, formValues) }
        )

    // The count is not saved here. It goes to Review with the other answers and is
    // saved when the inspection is sent, so a left inspection leaves no count behind.
    const handleSubmit = (values) => {
        setSaveError(null)
        const newDataValues = valuesToDataValues(values)
        if (newDataValues.length === 0) {
            setSaveError(i18n.t('Enter at least one number before continuing.'))
            return
        }
        goToReview(
            Object.fromEntries(
                getResourceGroups()
                    .flatMap(({ resources }) => resources)
                    .map((resource) => {
                        const entered = newDataValues.filter(
                            (item) => item.dataElement === resource.censusUid
                        )
                        return [
                            resource.id,
                            entered.length > 0
                                ? entered.reduce(
                                      (sum, item) => sum + Number(item.value),
                                      0
                                  )
                                : null,
                        ]
                    })
                    .filter(([, total]) => total !== null)
            ),
            undefined,
            values
        )
    }

    // Ask the user to select a school if this page has no matching school ID.
    if (!schoolId) {
        return (
            <div className={classes.page}>
                <NoticeBox error title={i18n.t('No school selected')}>
                    {i18n.t(
                        'Go back to the inspection form and select a school.'
                    )}
                </NoticeBox>
            </div>
        )
    }

    // A failed request is different from a school with no recorded counts.
    if (loading) {
        return (
            <div className={classes.page}>
                <CircularLoader />
            </div>
        )
    }
    if (error) {
        return (
            <div className={classes.page}>
                <NoticeBox
                    error
                    title={i18n.t('Could not load resource counts')}
                >
                    {error.message}
                </NoticeBox>
                <div className={classes.actions}>
                    <Button icon={<IconArrowLeft16 />} onClick={() => goBack()}>
                        {i18n.t('Back to inspection form')}
                    </Button>
                </div>
            </div>
        )
    }

    // Apply the same any-recorded-count rule when this route is opened directly.
    if (data && alreadyFilled && draft) {
        return (
            <Navigate
                replace
                to={getInspectionStepPath(5, { schoolId })}
                state={{
                    ...getNavigationState(),
                    resourceSkipped: true,
                    inspectionDraft: { ...draft, skipResourceCount: true },
                }}
            />
        )
    }

    return (
        <div className={classes.page}>
            <CssVariables colors spacers theme />

            <header className={classes.header}>
                <InspectionProgress
                    currentStep={4}
                    navigationState={getNavigationState(
                        undefined,
                        false,
                        typedValues
                    )}
                    // Counts are checked and summed by the buttons at the bottom,
                    // so a click on Review scrolls there instead of skipping the check
                    canGoForward={false}
                    onBlockedForward={() =>
                        window.scrollTo({
                            top: document.body.scrollHeight,
                            behavior: 'smooth',
                        })
                    }
                />
                <PageTitle>{i18n.t('Resource count')}</PageTitle>
            </header>

            {/* Removed: preview scenario switch, replaced by the real check above (issue #35) */}

            <div className={classes.content}>
                {editingThisVisit && !asking ? (
                    <NoticeBox
                        warning
                        title={i18n.t('Resource count is missing')}
                    >
                        <p className={classes.questionText}>
                            {i18n.t(
                                'Resource count for {{school}} does not exist for {{year}}.',
                                { school: schoolName, year }
                            )}
                        </p>
                        <p className={classes.questionText}>
                            {i18n.t(
                                'Clicked yes by mistake? You can continue without filling it out.'
                            )}
                        </p>
                        <Button
                            small
                            // Skipping excludes typed resource counts from the submission.
                            onClick={() => goToReview(undefined, true)}
                        >
                            {i18n.t("I don't want to fill it out")}
                        </Button>
                    </NoticeBox>
                ) : alreadyFilled ? (
                    <NoticeBox
                        valid
                        title={i18n.t('Counts already recorded for {{year}}', {
                            year,
                        })}
                    >
                        {i18n.t(
                            '{{school}} has recorded counts for {{year}}. You can view them below.',
                            { school: schoolName, year }
                        )}
                    </NoticeBox>
                ) : asking ? (
                    <NoticeBox
                        warning
                        title={i18n.t('Resource count for {{year}}', {
                            year,
                        })}
                    >
                        <p className={classes.questionText}>
                            {i18n.t(
                                'No counts are recorded for {{year}}. Would you like to enter them now?',
                                { school: schoolName, year }
                            )}
                        </p>
                        <ButtonStrip className={classes.questionButtons}>
                            <Button primary onClick={() => setFillOut(true)}>
                                {i18n.t('Enter counts')}
                            </Button>
                            <Button onClick={() => goToReview(undefined, true)}>
                                {i18n.t('Skip and continue to review')}
                            </Button>
                        </ButtonStrip>
                    </NoticeBox>
                ) : (
                    <NoticeBox
                        warning
                        title={i18n.t('Resource count is missing')}
                    >
                        <p className={classes.questionText}>
                            {i18n.t(
                                'Resource count for this school does not exist for {{year}}.',
                                { year }
                            )}
                        </p>
                        <p className={classes.questionText}>
                            {i18n.t(
                                'Clicked yes by mistake? You can continue without filling it out.'
                            )}
                        </p>
                        <Button onClick={() => goToReview(undefined, true)}>
                            {i18n.t("I don't want to fill it out")}
                        </Button>
                    </NoticeBox>
                )}

                {/* Added: show import errors from DHIS2 (issue #35) */}
                {saveError && (
                    <NoticeBox error title={i18n.t('Could not save')}>
                        {saveError}
                    </NoticeBox>
                )}
            </div>

            {!showForm ? (
                <>
                    {/* Changed: uses counts from DHIS2 and the year of the last count (issue #35) */}
                    <details className={classes.comparisonDetails}>
                        <summary className={classes.comparisonSummary}>
                            {i18n.t('Earlier resource counts')}
                        </summary>
                        <ResourceCountComparison
                            counts={counts}
                            year={year}
                            previousYear={previousYear}
                            previousYears={previousYears}
                        />
                    </details>
                    <div className={classes.actions}>
                        <Button
                            icon={<IconArrowLeft16 />}
                            onClick={() => goBack()}
                        >
                            {i18n.t('Back to inspection form')}
                        </Button>
                        <Button primary onClick={() => goToReview()}>
                            {i18n.t('Continue to review')}
                        </Button>
                    </div>
                </>
            ) : asking ? (
                // Only the question is shown, so give a way back to the inspection form.
                <div className={classes.actions}>
                    <Button icon={<IconArrowLeft16 />} onClick={() => goBack()}>
                        {i18n.t('Back to inspection form')}
                    </Button>
                </div>
            ) : (
                // Keep category values in the draft; final submission saves them.
                <ResourceCountForm
                    year={year}
                    combosByResource={combosByResource}
                    previous={{
                        year: previousYear,
                        years: previousYears,
                        totals: previousTotals,
                        combos: previousCombos,
                    }}
                    inspectionCounts={getInspectionCounts(draft?.values)}
                    requiredResources={getRequiredResources(draft?.values)}
                    unavailableResources={getUnavailableResources(
                        draft?.values
                    )}
                    initialValues={typedValues ?? savedValues}
                    onValuesChange={rememberTypedValues}
                    saving={false}
                    onBack={goBack}
                    onSubmit={handleSubmit}
                />
            )}
        </div>
    )
}

export default ResourceCountStepPage
