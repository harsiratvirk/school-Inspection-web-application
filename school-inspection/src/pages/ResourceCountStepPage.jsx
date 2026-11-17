import i18n from '@dhis2/d2-i18n'
import {
    Button,
    ButtonStrip,
    CssVariables,
    IconArrowLeft16,
    NoticeBox,
    Tag,
} from '@dhis2/ui'
import React, { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import { getInspectionDraft } from '../utils/inspectionReview/inspectionDraft.js'
import { getToday } from '../utils/inspectionSetup/visitDate.js'
import InspectionProgress from '@/components/inspectionProgress/InspectionProgress'
import classes from '@/components/resourceCount/ResourceCount.module.css'
import ResourceCountComparison from '@/components/resourceCount/ResourceCountComparison'
import ResourceCountForm from '@/components/resourceCount/ResourceCountForm'
import {
    PREVIEW_COUNTS,
    PREVIEW_LAST_INSPECTION,
    PREVIEW_SCHOOL_NAME,
} from '@/utils/resourceCountPreview'

// Step 4: enter resource counts before Review.
// This page still uses example data. ?scenario=filled opens the read-only example.
const ResourceCountStepPage = () => {
    const navigate = useNavigate()
    const { state } = useLocation()
    const [searchParams, setSearchParams] = useSearchParams()
    // Use the school details only when the ID matches the URL.
    const school =
        state?.school?.id === searchParams.get('schoolId') ? state.school : null
    const eventId = searchParams.get('eventId')
    const draft = getInspectionDraft(state, school?.id)
    const [resourceValues, setResourceValues] = useState(
        draft?.resourceValues ?? {}
    )
    const schoolName =
        school?.displayName ??
        searchParams.get('schoolId') ??
        PREVIEW_SCHOOL_NAME
    // Use the visit year, so a late entry stays with the year of the school visit.
    // Use the current year only when no visit date was passed.
    const year = Number((draft?.occurredAt ?? getToday()).slice(0, 4))
    const alreadyFilled =
        (searchParams.get('scenario') ?? draft?.resourceScenario) === 'filled'
    // Keep the visit date and entered counts when going back or continuing to Review.
    const navigationState = {
        ...state,
        inspectionDraft: draft
            ? {
                  ...draft,
                  resourceValues,
                  resourceScenario: alreadyFilled ? 'filled' : 'empty',
              }
            : undefined,
    }

    const showScenario = (scenario) => {
        const next = new URLSearchParams(searchParams)
        next.set('scenario', scenario)
        // Keep the school and entered values when switching examples.
        setSearchParams(next, { replace: true, state: navigationState })
    }

    const goBack = () =>
        navigate(
            school
                ? `/inspection/form?schoolId=${encodeURIComponent(school.id)}${eventId ? `&eventId=${encodeURIComponent(eventId)}` : ''}`
                : eventId
                  ? `/inspection/form?eventId=${encodeURIComponent(eventId)}`
                  : '/inspection/form',
            { state: navigationState }
        )
    const goToReview = () =>
        navigate(
            eventId
                ? `/inspection/review?eventId=${encodeURIComponent(eventId)}`
                : `/inspection/review?schoolId=${encodeURIComponent(school?.id ?? '')}`,
            { state: navigationState }
        )

    return (
        <div className={classes.page}>
            <CssVariables colors spacers theme />

            <header className={classes.header}>
                <InspectionProgress currentStep={4} />
                <PageTitle className={classes.heading}>
                    {i18n.t('Resource count')}
                </PageTitle>
                <div className={classes.meta}>
                    <Tag>{schoolName}</Tag>
                    <Tag>{i18n.t('Year {{year}}', { year })}</Tag>
                    <Tag positive={alreadyFilled} neutral={!alreadyFilled}>
                        {alreadyFilled
                            ? i18n.t('Read-only')
                            : i18n.t('Editable form')}
                    </Tag>
                </div>
            </header>

            {/* These examples and messages use the visit year; they do not check DHIS2. */}
            <div className={classes.previewSwitch}>
                <span className={classes.previewLabel}>
                    {i18n.t('Preview scenario:')}
                </span>
                <ButtonStrip>
                    <Button
                        small
                        primary={!alreadyFilled}
                        onClick={() => showScenario('empty')}
                    >
                        {i18n.t('A: No count for {{year}}', { year })}
                    </Button>
                    <Button
                        small
                        primary={alreadyFilled}
                        onClick={() => showScenario('filled')}
                    >
                        {i18n.t('B: Count already filled in')}
                    </Button>
                </ButtonStrip>
            </div>

            <div className={classes.content}>
                {alreadyFilled ? (
                    <NoticeBox
                        valid
                        title={i18n.t('Resource count already filled in')}
                    >
                        {i18n.t(
                            'Resource count already filled in for {{school}} for {{year}}. View and compare previously recorded data below.',
                            { school: schoolName, year }
                        )}
                    </NoticeBox>
                ) : (
                    <NoticeBox
                        warning
                        title={i18n.t('Resource count is missing')}
                    >
                        {i18n.t(
                            "Resource count for {{school}} doesn't exist for {{year}}. Please fill it out.",
                            { school: schoolName, year }
                        )}
                    </NoticeBox>
                )}
            </div>

            {alreadyFilled ? (
                <>
                    <ResourceCountComparison
                        counts={PREVIEW_COUNTS}
                        year={year}
                    />
                    <div className={classes.actions}>
                        <Button icon={<IconArrowLeft16 />} onClick={goBack}>
                            {i18n.t('Back to inspection form')}
                        </Button>
                        <Button primary onClick={goToReview}>
                            {i18n.t('Continue to review')}
                        </Button>
                    </div>
                </>
            ) : (
                <ResourceCountForm
                    values={resourceValues}
                    onChange={setResourceValues}
                    year={year}
                    lastInspection={PREVIEW_LAST_INSPECTION}
                    onBack={goBack}
                    onSubmit={goToReview}
                />
            )}
        </div>
    )
}

export default ResourceCountStepPage
