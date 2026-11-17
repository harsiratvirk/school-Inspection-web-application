import i18n from '@dhis2/d2-i18n'
import { Button, Card, InputField, NoticeBox } from '@dhis2/ui'
import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import InspectionTypeSelector from '../components/inspectionSetup/InspectionTypeSelector.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import { useVisitInspection } from '../hooks/useVisitInspection.js'
import { getInspectionDraft } from '../utils/inspectionReview/inspectionDraft.js'
import { getInspectionText } from '../utils/inspectionSetup/getInspectionText.js'
import {
    getToday,
    getVisitDateError,
} from '../utils/inspectionSetup/visitDate.js'
import classes from './StartInspectionPage.module.css'

// Choose an inspection type for the selected school.
const StartInspectionPage = () => {
    const { state } = useLocation()
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    // Show this school only when its ID matches the URL.
    const school =
        state?.school?.id === searchParams.get('schoolId') ? state.school : null
    const draft = getInspectionDraft(state, school?.id)
    const [inspectionType, setInspectionType] = useState(
        state?.inspectionType ?? draft?.inspectionType ?? null
    )
    const today = getToday()
    const [visitDate, setVisitDate] = useState(draft?.occurredAt ?? today)
    const [dateFeedback, setDateFeedback] = useState('')
    const dateError = getVisitDateError(visitDate, today)
    const inspection = useVisitInspection(school, visitDate)
    const followUpAvailable = inspection.followUpPossible === true
    const selectedInspectionType = followUpAvailable
        ? (inspectionType ?? 'follow-up')
        : 'routine'

    useEffect(() => {
        // Choose a default only after history is loaded.
        if (inspectionType === null && inspection.state !== 'loading') {
            setInspectionType(followUpAvailable ? 'follow-up' : 'routine')
            return
        }
        // Wait for the new date's history before changing the user's choice.
        if (
            inspectionType === 'follow-up' &&
            inspection.state !== 'loading' &&
            !followUpAvailable
        ) {
            setInspectionType('routine')
            setDateFeedback(
                i18n.t(
                    'Follow-up is no longer available for this visit date. Routine inspection has been selected.'
                )
            )
        }
    }, [inspectionType, inspection.state, followUpAvailable])

    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <InspectionProgress currentStep={2} />
                <PageTitle className={classes.title}>
                    {i18n.t('Choose inspection type')}
                </PageTitle>
            </header>
            <Card className={classes.card}>
                {school ? (
                    <>
                        <h2 className={classes.schoolName}>
                            {school.displayName}
                        </h2>
                        <p className={classes.schoolDetails}>
                            {school.districtName && (
                                <>
                                    {school.districtName}
                                    {' · '}
                                </>
                            )}
                            {getInspectionText(
                                dateError ? school.inspection : inspection
                            )}
                        </p>
                        {school.isDemo && (
                            <NoticeBox
                                className={classes.demoNotice}
                                title={i18n.t('Demo')}
                            >
                                {i18n.t(
                                    'This is a fictional school. Inspection submission is disabled.'
                                )}
                            </NoticeBox>
                        )}
                        <div className={classes.fields}>
                            <InputField
                                className={classes.visitDate}
                                label={i18n.t('Date of visit')}
                                name="visitDate"
                                type="date"
                                value={visitDate}
                                max={today}
                                required
                                error={Boolean(dateError)}
                                validationText={dateError ?? undefined}
                                helpText={i18n.t(
                                    'Select the actual date you visited the school, even if you are filling out the form later.'
                                )}
                                onChange={({ value }) => {
                                    setVisitDate(value)
                                    setDateFeedback('')
                                }}
                                inputWidth="240px"
                            />
                            <InspectionTypeSelector
                                value={selectedInspectionType}
                                onChange={(value) => {
                                    setInspectionType(value)
                                    setDateFeedback('')
                                }}
                                inspection={inspection}
                            />
                            {dateFeedback && (
                                <p role="status">{dateFeedback}</p>
                            )}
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
            </Card>
            {school && (
                <div className={classes.actions}>
                    <Button onClick={() => navigate('/schools')}>
                        {i18n.t('Back to school selection')}
                    </Button>
                    <Button
                        primary
                        disabled={
                            school.isDemo === true ||
                            Boolean(dateError) ||
                            inspection.state === 'loading'
                        }
                        onClick={() => {
                            if (
                                school.isDemo ||
                                getVisitDateError(visitDate) ||
                                inspection.state === 'loading'
                            ) {
                                return
                            }
                            const path =
                                selectedInspectionType === 'follow-up'
                                    ? '/inspection/follow-up'
                                    : '/inspection/form'
                            navigate(
                                `${path}?schoolId=${encodeURIComponent(school.id)}`,
                                {
                                    state: {
                                        ...state,
                                        school,
                                        inspectionType: selectedInspectionType,
                                        inspectionDraft: {
                                            ...draft,
                                            schoolId: school.id,
                                            school,
                                            occurredAt: visitDate,
                                            inspectionType:
                                                selectedInspectionType,
                                            values: draft?.values ?? {},
                                        },
                                    },
                                }
                            )
                        }}
                    >
                        {selectedInspectionType === 'follow-up'
                            ? i18n.t('Start follow-up inspection')
                            : i18n.t('Start routine inspection')}
                    </Button>
                </div>
            )}
        </main>
    )
}

export default StartInspectionPage
