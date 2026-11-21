import { useDataMutation, useDataQuery } from '@dhis2/app-runtime'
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
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
// Added: resource counts are stored in the yearly census data set (issue #35)
import { getInspectionDraft } from '../utils/inspectionReview/inspectionDraft.js'
import { getToday } from '../utils/inspectionSetup/visitDate.js'
import {
    readTypedCounts,
    rememberTypedCounts,
} from '../utils/resourceCountDraft.js'
import {
    getInspectionCounts,
    getRequiredResources,
    getUnavailableResources,
} from '../utils/resourceCountFromInspection.js'
import { CENSUS_DATA_SET } from '@/api/config'
import InspectionProgress from '@/components/inspectionProgress/InspectionProgress'
import classes from '@/components/resourceCount/ResourceCount.module.css'
import ResourceCountComparison from '@/components/resourceCount/ResourceCountComparison'
import ResourceCountForm from '@/components/resourceCount/ResourceCountForm'
// Changed: preview data is no longer used, everything is read from DHIS2 (issue #35)
import { getResourceGroups } from '@/utils/resourceCountConfig'

// Added: how many years back we look for the latest earlier count.
// The census baseline is from 2024 (issue #35)
const YEARS_BACK = 5

// Added: flat list of all resources from the config (issue #35)
const getResources = () =>
    getResourceGroups().flatMap((group) => group.resources)

// Added: census values for the school, and the category option combos of each
// resource data element. All census resource data elements are disaggregated
// (condition, status, sex or subject/grade), so values are stored per combo (issue #35)
const RESOURCE_COUNT_QUERY = {
    dataValues: {
        resource: 'dataValueSets',
        params: ({ orgUnit, year }) => ({
            dataSet: CENSUS_DATA_SET,
            orgUnit,
            startDate: `${year - YEARS_BACK}-01-01`,
            endDate: `${year}-12-31`,
        }),
    },
    dataElements: {
        resource: 'dataElements',
        params: () => ({
            filter: `id:in:[${getResources()
                .map((resource) => resource.censusUid)
                .join(',')}]`,
            fields: 'id,categoryCombo[categoryOptionCombos[id,displayName]]',
            paging: false,
        }),
    },
}

// Added: save the count as yearly aggregate values, one per combo (issue #35)
const SAVE_MUTATION = {
    resource: 'dataValueSets',
    type: 'create',
    data: ({ orgUnit, period, dataValues }) => ({
        dataSet: CENSUS_DATA_SET,
        period,
        orgUnit,
        dataValues,
    }),
}

// Added: index values as { [dataElement]: { [period]: { [comboId]: number } } } (issue #35)
const indexDataValues = (dataValues) => {
    const index = {}
    dataValues.forEach(
        ({ dataElement, period, categoryOptionCombo, value }) => {
            if (!index[dataElement]) {
                index[dataElement] = {}
            }
            if (!index[dataElement][period]) {
                index[dataElement][period] = {}
            }
            index[dataElement][period][categoryOptionCombo] = Number(value)
        }
    )
    return index
}

// Added: total per resource for one year, summed over all combos:
// { [resourceId]: number | null } (issue #35)
const totalsForYear = (index, year) =>
    Object.fromEntries(
        getResources().map((resource) => {
            const byCombo = index[resource.censusUid]?.[String(year)]
            return [
                resource.id,
                byCombo
                    ? Object.values(byCombo).reduce((sum, v) => sum + v, 0)
                    : null,
            ]
        })
    )

// Added: values per combo for one year: { [resourceId]: { [comboId]: number } } (issue #35)
const combosForYear = (index, year) =>
    Object.fromEntries(
        getResources().map((resource) => [
            resource.id,
            index[resource.censusUid]?.[String(year)] ?? {},
        ])
    )

// Added: the latest year before this year that has any resource value.
// We compare with the last count, not just last year (issue #35)
const findPreviousYear = (dataValues, year) => {
    const years = dataValues
        .map((dv) => Number(dv.period))
        .filter((period) => period < year)
    return years.length > 0 ? Math.max(...years) : null
}

// Added: { [resourceId]: [{ id, name }] } with the combos of each data element (issue #35)
const getCombosByResource = (dataElements) => {
    const byDataElement = Object.fromEntries(
        dataElements.map((de) => [
            de.id,
            de.categoryCombo?.categoryOptionCombos ?? [],
        ])
    )
    return Object.fromEntries(
        getResources().map((resource) => [
            resource.id,
            (byDataElement[resource.censusUid] ?? []).map((combo) => ({
                id: combo.id,
                name: combo.displayName,
            })),
        ])
    )
}

// Added: convert form values { [resourceId]: { [comboId]: value } } to DHIS2
// dataValues, skipping empty fields (issue #35)
const valuesToDataValues = (values) =>
    getResources().flatMap((resource) =>
        Object.entries(values[resource.id] ?? {})
            .filter(
                ([, value]) =>
                    value !== '' && value !== null && value !== undefined
            )
            .map(([comboId, value]) => ({
                dataElement: resource.censusUid,
                categoryOptionCombo: comboId,
                value: String(value),
            }))
    )

// Added: find problems in the import summary. Newer DHIS2 versions wrap
// the summary in "response" (issue #35)
const getImportProblem = (result) => {
    const summary = result?.response ?? result
    if (summary?.conflicts?.length) {
        return summary.conflicts.map((conflict) => conflict.value).join(' ')
    }
    if (summary?.status === 'ERROR') {
        return summary.description ?? i18n.t('The import failed')
    }
    if (summary?.importCount?.ignored > 0) {
        return i18n.t('{{count}} values were ignored by DHIS2', {
            count: summary.importCount.ignored,
        })
    }
    return null
}

// Step 4 of the inspection flow, shown after the inspection is sent.
// Changed: reads and saves resource counts through the DHIS2 API (issue #35)
const ResourceCountStepPage = () => {
    const navigate = useNavigate()
    const { state } = useLocation()
    const [searchParams] = useSearchParams()
    // Added: the school ID from the URL is used as the org unit in API calls (issue #35)
    const schoolId = searchParams.get('schoolId')
    // Only use the passed school when it matches the ID in this page's URL.
    const school = state?.school?.id === schoolId ? state.school : null
    // Changed: fall back to a generic label instead of the preview name (issue #35)
    const schoolName = school?.displayName ?? i18n.t('Selected school')
    const eventId = searchParams.get('eventId')
    const draft = getInspectionDraft(state, school?.id)
    // Use the visit year, so a late entry stays with the year of the school visit.
    const year = Number((draft?.occurredAt ?? getToday()).slice(0, 4))

    // Added: load census values and combos (issue #35)
    const { data, loading, error } = useDataQuery(RESOURCE_COUNT_QUERY, {
        variables: { orgUnit: schoolId, year },
        lazy: !schoolId,
    })
    const [mutate, { loading: saving }] = useDataMutation(SAVE_MUTATION)
    const [saveError, setSaveError] = useState(null)
    const rememberTypedValues = (typed) =>
        rememberTypedCounts(schoolId, draft?.occurredAt, typed)
    const typedValues =
        draft?.resourceFormValues ??
        readTypedCounts(schoolId, draft?.occurredAt)
    // Missing counts are optional: null until the user answers the question.
    // Numbers typed before count as an answer, so the question is not asked again.
    const [fillOut, setFillOut] = useState(typedValues ? true : null)

    // Added: the census data set also has learner data, so keep only resource values (issue #35)
    const resourceUids = new Set(getResources().map((r) => r.censusUid))
    const dataValues = (data?.dataValues?.dataValues ?? []).filter((dv) =>
        resourceUids.has(dv.dataElement)
    )
    const index = indexDataValues(dataValues)
    const currentTotals = totalsForYear(index, year)
    const previousYear = findPreviousYear(dataValues, year)
    const previousTotals = previousYear
        ? totalsForYear(index, previousYear)
        : {}
    const previousCombos = previousYear
        ? combosForYear(index, previousYear)
        : {}
    const combosByResource = getCombosByResource(
        data?.dataElements?.dataElements ?? []
    )

    // Changed: replaces the preview scenario switch. The count is filled in
    // when any resource has a value for this year (issue #35)
    const alreadyFilled = Object.values(currentTotals).some(
        (value) => value !== null
    )

    // A count entered during this visit can be edited again from Review,
    // even though it is already saved.
    const editingThisVisit =
        alreadyFilled && draft?.resourceScenario === 'empty'
    const showForm = !alreadyFilled || editingThisVisit
    const asking = !alreadyFilled && fillOut === null
    const savedValues = Object.fromEntries(
        Object.entries(combosForYear(index, year)).map(([id, byCombo]) => [
            id,
            Object.fromEntries(
                Object.entries(byCombo).map(([combo, value]) => [
                    combo,
                    String(value),
                ])
            ),
        ])
    )

    // Changed: shape expected by ResourceCountComparison:
    // { [resourceId]: [previous, current] } (issue #35)
    const counts = Object.fromEntries(
        getResources().map((resource) => [
            resource.id,
            [previousTotals[resource.id] ?? null, currentTotals[resource.id]],
        ])
    )

    // Keep the visit date and entered answers when going back or continuing to Review.
    // The count is saved to DHIS2 before Review, so Review reads it from there.
    // Counts entered in this visit are passed on as totals, so Review can show
    // them as new instead of as already registered counts.
    // skipped: the user chose not to fill out the missing count, so Review
    // should not show resource counts at all.
    // formValues: what is typed in the form, kept so it is still there when the
    // inspector comes back from the inspection form or from Review.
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
              }
            : undefined,
    })

    const goBack = (formValues) =>
        navigate(
            school
                ? `/inspection/form?schoolId=${encodeURIComponent(school.id)}${eventId ? `&eventId=${encodeURIComponent(eventId)}` : ''}`
                : eventId
                  ? `/inspection/form?eventId=${encodeURIComponent(eventId)}`
                  : '/inspection/form',
            { state: getNavigationState(undefined, false, formValues) }
        )
    const goToReview = (enteredTotals, skipped, formValues) =>
        navigate(
            eventId
                ? `/inspection/review?eventId=${encodeURIComponent(eventId)}`
                : `/inspection/review?schoolId=${encodeURIComponent(schoolId)}`,
            { state: getNavigationState(enteredTotals, skipped, formValues) }
        )

    // Added: save one value per combo, then continue to review (issue #35)
    const handleSubmit = async (values) => {
        setSaveError(null)
        const newDataValues = valuesToDataValues(values)
        if (newDataValues.length === 0) {
            setSaveError(i18n.t('Enter at least one number before saving.'))
            return
        }
        // DHIS2 ignores values that are unchanged, which would look like a failed save.
        const changedDataValues = newDataValues.filter(
            (item) =>
                index[item.dataElement]?.[String(year)]?.[
                    item.categoryOptionCombo
                ] !== Number(item.value)
        )
        try {
            if (changedDataValues.length > 0) {
                const result = await mutate({
                    orgUnit: schoolId,
                    period: String(year),
                    dataValues: changedDataValues,
                })
                // A successful HTTP response can still contain conflicts
                const problem = getImportProblem(result)
                if (problem) {
                    setSaveError(problem)
                    return
                }
            }
            rememberTypedValues({})
            goToReview(
                Object.fromEntries(
                    getResources()
                        .map((resource) => {
                            const entered = newDataValues.filter(
                                (item) =>
                                    item.dataElement === resource.censusUid
                            )
                            return [
                                resource.id,
                                entered.length > 0
                                    ? entered.reduce(
                                          (sum, item) =>
                                              sum + Number(item.value),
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
        } catch (e) {
            setSaveError(
                getImportProblem(e?.details) ??
                    e?.message ??
                    i18n.t('Could not save the resource count')
            )
        }
    }

    // Added: the page cannot load or save data without a school (issue #35)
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

    // Added: loading and error states for the initial fetch (issue #35)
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
            </div>
        )
    }

    return (
        <div className={classes.page}>
            <CssVariables colors spacers theme />

            <header className={classes.header}>
                <InspectionProgress currentStep={4} />
                <PageTitle>{i18n.t('Resource count')}</PageTitle>
            </header>

            {/* Removed: preview scenario switch, replaced by the real check above (issue #35) */}

            <div className={classes.content}>
                {editingThisVisit ? (
                    <NoticeBox title={i18n.t('Editing resource count')}>
                        {i18n.t(
                            'You can change the resource count you entered during this visit. Saving updates the values for {{year}}.',
                            { year }
                        )}
                    </NoticeBox>
                ) : alreadyFilled ? (
                    <NoticeBox
                        valid
                        title={i18n.t('Resource count already filled in')}
                    >
                        {i18n.t(
                            'Resource count already filled in for {{school}} for {{year}}. View and compare previously recorded data below.',
                            { school: schoolName, year }
                        )}
                    </NoticeBox>
                ) : asking ? (
                    <NoticeBox
                        warning
                        title={i18n.t('Resource count is missing')}
                    >
                        <p className={classes.questionText}>
                            {i18n.t(
                                "Resource count for {{school}} doesn't exist for {{year}}. Do you want to fill it out this inspection?",
                                { school: schoolName, year }
                            )}
                        </p>
                        <ButtonStrip className={classes.questionButtons}>
                            <Button primary onClick={() => setFillOut(true)}>
                                {i18n.t('Yes, fill it out')}
                            </Button>
                            <Button onClick={() => goToReview(undefined, true)}>
                                {i18n.t('No, continue to review')}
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
                                "Resource count for {{school}} doesn't exist for {{year}}. Please fill it out.",
                                { school: schoolName, year }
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
                            {i18n.t('Previously recorded data')}
                        </summary>
                        <ResourceCountComparison
                            counts={counts}
                            year={year}
                            previousYear={previousYear}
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
            ) : asking ? null : (
                // Changed: the form gets combos and the last count from DHIS2,
                // and saves before continuing to review (issue #35)
                <ResourceCountForm
                    year={year}
                    combosByResource={combosByResource}
                    previous={{
                        year: previousYear,
                        totals: previousTotals,
                        combos: previousCombos,
                    }}
                    inspectionCounts={getInspectionCounts(draft?.values)}
                    requiredResources={getRequiredResources(draft?.values)}
                    unavailableResources={getUnavailableResources(
                        draft?.values
                    )}
                    initialValues={
                        typedValues ??
                        (editingThisVisit ? savedValues : undefined)
                    }
                    onValuesChange={rememberTypedValues}
                    saving={saving}
                    onBack={goBack}
                    onSubmit={handleSubmit}
                />
            )}
        </div>
    )
}

export default ResourceCountStepPage
