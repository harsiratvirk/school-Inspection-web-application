import i18n from '@dhis2/d2-i18n'
import { Button, Card, IconCheckmark24 } from '@dhis2/ui'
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
    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <InspectionProgress currentStep={6} />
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
                        <dt>{i18n.t('Visit date')}</dt>
                        <dd>{state.occurredAt}</dd>
                    </dl>
                )}
                <footer className={classes.actions}>
                    <Button primary onClick={() => navigate('/')}>
                        {i18n.t('Back to dashboard')}
                    </Button>
                </footer>
            </Card>
        </main>
    )
}

export default SubmittedPage
