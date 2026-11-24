import i18n from '@dhis2/d2-i18n'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import React from 'react'
import { useLocation, useSearchParams } from 'react-router'
import InspectionProgress from '../components/inspectionProgress/InspectionProgress.jsx'
import ReviewContent from '../components/inspectionReview/ReviewContent.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import { useInspectionReview } from '../hooks/useInspectionReview.js'
import { getInspectionDraft } from '../utils/inspectionReview/inspectionDraft.js'
import classes from './ReviewPage.module.css'

// Open a saved inspection by ID, or use the unsaved answers from the form.
const ReviewPage = () => {
    const [searchParams] = useSearchParams()
    const { state } = useLocation()
    const eventId = searchParams.get('eventId')
    const draft = getInspectionDraft(state, searchParams.get('schoolId'))
    const review = useInspectionReview(eventId, draft)
    return (
        <main className={classes.page}>
            {review.state !== 'ready' && (
                <header className={classes.header}>
                    <InspectionProgress
                        currentStep={5}
                        skipResourceCount={draft?.skipResourceCount}
                    />
                    <PageTitle>{i18n.t('Review inspection')}</PageTitle>
                </header>
            )}
            {review.state === 'loading' && (
                <div role="status">
                    <CircularLoader small />
                    <p>{i18n.t('Loading inspection...')}</p>
                </div>
            )}
            {review.state === 'missing-id' && (
                <NoticeBox title={i18n.t('No inspection selected')}>
                    {i18n.t(
                        'Complete the inspection form to review your answers.'
                    )}
                </NoticeBox>
            )}
            {review.state === 'error' && (
                <NoticeBox
                    error
                    title={i18n.t('Could not load the inspection')}
                >
                    {i18n.t(
                        'Check that the inspection exists and you have access, then refresh the page.'
                    )}
                </NoticeBox>
            )}
            {review.state === 'ready' && (
                <ReviewContent
                    key={eventId ?? JSON.stringify(draft)}
                    {...review}
                    draft={draft}
                    navigationState={state}
                />
            )}
        </main>
    )
}

export default ReviewPage
