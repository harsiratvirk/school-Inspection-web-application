import i18n from '@dhis2/d2-i18n'
import { Button, Card, NoticeBox } from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import InspectionProgress from '../components/InspectionProgress.jsx'
import { getInspectionText } from '../utils/getInspectionText.js'
import classes from './StartInspectionPage.module.css'

// Step 1 of the inspection flow: choose school, date and routine/follow-up (placeholder, issue #2)
const StartInspectionPage = () => {
    const { state } = useLocation()
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    // Only display the passed school when it matches the ID in this page's URL.
    const school =
        state?.school?.id === searchParams.get('schoolId') ? state.school : null

    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <InspectionProgress currentStep={1} />
            </header>
            <Card className={classes.card}>
                {school ? (
                    <>
                        <h1 className={classes.schoolName}>
                            {school.displayName}
                        </h1>
                        <p className={classes.schoolDetails}>
                            {school.districtName && (
                                <>
                                    {school.districtName}
                                    {' · '}
                                </>
                            )}
                            {getInspectionText(school.inspection)}
                        </p>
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
        </main>
    )
}

export default StartInspectionPage
