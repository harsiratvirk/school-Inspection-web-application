import i18n from '@dhis2/d2-i18n'
import { Button, Card, IconCheckmark24, IconFileDocument16 } from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate } from 'react-router'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import classes from './SubmittedPage.module.css'

// Confirmation after the inspection has been saved in DHIS2.
const SubmittedPage = () => {
    const navigate = useNavigate()
    const { state } = useLocation()
    const schoolName = state?.school?.displayName
    const schoolId = state?.school?.id
    const eventId = state?.eventId
    const canViewInspection = [schoolId, eventId].every((id) =>
        /^[A-Za-z][A-Za-z0-9]{10}$/.test(id ?? '')
    )
    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <InspectionProgress
                    currentStep={6}
                    skipResourceCount={
                        state?.inspectionDraft?.skipResourceCount
                    }
                />
            </header>
            <Card className={classes.card}>
                <div className={classes.titleRow}>
                    <span className={classes.successIcon} aria-hidden="true">
                        <IconCheckmark24 />
                    </span>
                    <PageTitle className={classes.title}>
                        {i18n.t('Inspection submitted')}
                    </PageTitle>
                </div>
                <p className={classes.message}>
                    {i18n.t('The inspection has been submitted.')}
                </p>
                {schoolName && (
                    <dl className={classes.summary}>
                        <dt>{i18n.t('School')}</dt>
                        <dd>{schoolName}</dd>
                        <dt>{i18n.t('Date of visit')}</dt>
                        <dd>{state.occurredAt}</dd>
                    </dl>
                )}
                <footer className={classes.actions}>
                    {canViewInspection && (
                        <Button
                            secondary
                            icon={<IconFileDocument16 />}
                            onClick={() =>
                                navigate(
                                    `/previous-inspections?schoolId=${encodeURIComponent(schoolId)}&eventId=${encodeURIComponent(eventId)}`
                                )
                            }
                        >
                            {i18n.t('View this inspection')}
                        </Button>
                    )}
                    <Button primary onClick={() => navigate('/')}>
                        {i18n.t('Back to dashboard')}
                    </Button>
                </footer>
            </Card>
        </main>
    )
}

export default SubmittedPage
