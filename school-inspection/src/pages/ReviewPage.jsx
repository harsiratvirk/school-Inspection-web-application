import i18n from '@dhis2/d2-i18n'
import { Button, Card, Checkbox, IconArrowLeft16, Tag } from '@dhis2/ui'
import React, { useState } from 'react'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import ReviewInspections from '../components/inspectionReview/ReviewInspections.jsx'
import ReviewResourceCounts from '../components/inspectionReview/ReviewResourceCounts.jsx'
import classes from './ReviewPage.module.css'

const ReviewPage = () => {
    const [checkedAnswers, setCheckedAnswers] = useState(false)

    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <h1>{i18n.t('Review inspection')}</h1>
                <InspectionProgress currentStep={5} />
            </header>
            <Card className={classes.schoolCard}>
                <div>
                    <div className={classes.schoolHeading}>
                        <h2>{i18n.t('Atta Awun Islamic LBS')}</h2>
                    </div>
                    <p>{i18n.t('Banjul')}</p>
                </div>
                <Tag neutral>{i18n.t('Routine Inspection')}</Tag>
            </Card>
            <Card className={classes.reviewCard}>
                <div className={classes.content}>
                    <div className={classes.sectionHeading}>
                        <h2>{i18n.t('Review inspection answers')}</h2>
                    </div>
                    <ReviewInspections />
                    <ReviewResourceCounts />
                    <div className={classes.confirmation}>
                        <Checkbox
                            name="reviewPreviewChecked"
                            checked={checkedAnswers}
                            onChange={({ checked }) =>
                                setCheckedAnswers(checked)
                            }
                            label={i18n.t(
                                'I have reviewed the inspection answers and resource counts.'
                            )}
                        />
                    </div>
                </div>
            </Card>
            <footer className={classes.actions}>
                <Button secondary icon={<IconArrowLeft16 />} disabled>
                    {i18n.t('Back to resource count')}
                </Button>
                <Button primary disabled>
                    {i18n.t('Continue to report')}
                </Button>
            </footer>
        </main>
    )
}

export default ReviewPage
