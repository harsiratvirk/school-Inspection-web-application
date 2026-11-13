import i18n from '@dhis2/d2-i18n'
import {
    Button,
    ButtonStrip,
    CssVariables,
    IconArrowLeft16,
    NoticeBox,
    Tag,
} from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import InspectionProgress from '@/components/inspectionProgress/InspectionProgress'
import classes from '@/components/resourceCount/ResourceCount.module.css'
import ResourceCountComparison from '@/components/resourceCount/ResourceCountComparison'
import ResourceCountForm from '@/components/resourceCount/ResourceCountForm'
import {
    PREVIEW_COUNTS,
    PREVIEW_LAST_INSPECTION,
    PREVIEW_SCHOOL_NAME,
} from '@/utils/resourceCountPreview'

// Step 4 of the inspection flow, shown after the inspection is sent
// (phase 1: static UI preview, no DHIS2 calls).
// Add ?scenario=filled to show scenario B.
const ResourceCountStepPage = () => {
    const navigate = useNavigate()
    const { state } = useLocation()
    const [searchParams, setSearchParams] = useSearchParams()
    // Only use the passed school when it matches the ID in this page's URL.
    const school =
        state?.school?.id === searchParams.get('schoolId') ? state.school : null
    const schoolName = school?.displayName ?? PREVIEW_SCHOOL_NAME
    const year = new Date().getFullYear()
    const alreadyFilled = searchParams.get('scenario') === 'filled'

    const showScenario = (scenario) => {
        const next = new URLSearchParams(searchParams)
        next.set('scenario', scenario)
        // Keep the school in the router state when only the query changes
        setSearchParams(next, { replace: true, state })
    }

    const goBack = () =>
        navigate(
            school
                ? `/inspection/form?schoolId=${encodeURIComponent(school.id)}`
                : '/inspection/form',
            { state }
        )
    const goToReview = () => navigate('/inspection/review', { state })

    return (
        <div className={classes.page}>
            <CssVariables colors spacers theme />

            <header className={classes.header}>
                <InspectionProgress currentStep={4} />
                <h1 className={classes.heading}>{i18n.t('Resource count')}</h1>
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

            {/* Only for the local preview, replaced by the real check later */}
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
                        {i18n.t('A: No count for this year')}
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
                            'Resource count already filled in for {{school}} for the current year. View and compare previously recorded data below.',
                            { school: schoolName }
                        )}
                    </NoticeBox>
                ) : (
                    <NoticeBox
                        warning
                        title={i18n.t('Resource count is missing')}
                    >
                        {i18n.t(
                            "Resource count for {{school}} doesn't exist for the current year. Please fill it out.",
                            { school: schoolName }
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
                        <Button
                            large
                            icon={<IconArrowLeft16 />}
                            onClick={goBack}
                        >
                            {i18n.t('Back to inspection form')}
                        </Button>
                        <Button primary large onClick={goToReview}>
                            {i18n.t('Continue')}
                        </Button>
                    </div>
                </>
            ) : (
                <ResourceCountForm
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
