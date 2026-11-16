import i18n from '@dhis2/d2-i18n'
import { Button, Card, InputField, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import InspectionTypeSelector from '../components/inspectionSetup/InspectionTypeSelector.jsx'
import { getInspectionText } from '../utils/inspectionSetup/getInspectionText.js'
import classes from './StartInspectionPage.module.css'

// Choose an inspection type for the selected school.
const StartInspectionPage = () => {
    const { state } = useLocation()
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const [inspectionType, setInspectionType] = useState(
        state?.inspectionType ?? 'routine'
    )
    // Show this school only when its ID matches the URL.
    const school =
        state?.school?.id === searchParams.get('schoolId') ? state.school : null
    const selectedInspectionType =
        school?.inspection?.state === 'recorded' &&
        school.inspection.followUpPossible === true
            ? inspectionType
            : 'routine'

    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <h1 className={classes.title}>
                    {i18n.t('Choose Inspection Type')}
                </h1>
                <InspectionProgress currentStep={2} />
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
                            {getInspectionText(school.inspection)}
                        </p>
                        {school.isDemo && (
                            <NoticeBox title={i18n.t('Demo')}>
                                {i18n.t(
                                    'This is a fictional school. Inspection submission is disabled.'
                                )}
                            </NoticeBox>
                        )}
                        <div className={classes.fields}>
                            <InspectionTypeSelector
                                value={selectedInspectionType}
                                onChange={setInspectionType}
                                inspection={school.inspection}
                            />
                            {/* Date entry is read-only for now. */}
                            <InputField
                                className={classes.visitDate}
                                label={i18n.t('Date of visit')}
                                name="visitDate"
                                type="date"
                                value=""
                                readOnly
                                inputWidth="240px"
                            />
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
                        {i18n.t('Back')}
                    </Button>
                    <Button
                        primary
                        disabled={school.isDemo === true}
                        onClick={() => {
                            if (school.isDemo) {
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
