import i18n from '@dhis2/d2-i18n'
import { Button, Help, IconArrowLeft16, IconInfo16, NoticeBox } from '@dhis2/ui'
import React from 'react'
import pageClasses from '../../pages/ReviewPage.module.css'
import { validateInspectionReport } from '../../utils/inspectionReview/inspectionReport.js'
import SubmitInspectionButton from '../form/SubmitInspectionButton.jsx'
import classes from './ReviewReport.module.css'

// Save Tracker answers first, then the approved report using the returned event ID.
const ReviewSubmission = ({
    current,
    school,
    canSubmit,
    onSubmitted,
    onBack,
    plan,
    inspectionType,
    followUpReview,
    pendingReport,
    onPendingReport,
    locked = false,
    onSubmissionLockChange,
    resourceCount,
}) => {
    if (pendingReport) {
        try {
            validateInspectionReport(pendingReport.report, {
                eventId: pendingReport.eventId,
                schoolId: current.orgUnit,
            })
            if (current.event && current.event !== pendingReport.eventId) {
                throw new Error('Wrong inspection')
            }
        } catch {
            return (
                <NoticeBox
                    error
                    title={i18n.t('Could not restore the pending report')}
                >
                    {i18n.t(
                        'The inspection may already be saved. Check Previous inspections before sending anything again.'
                    )}
                </NoticeBox>
            )
        }
    }
    if (current.event && !pendingReport) {
        return (
            <div className={classes.submission}>
                <Help>
                    {i18n.t('This inspection has already been submitted.')}
                </Help>
                <Button
                    secondary
                    icon={<IconArrowLeft16 />}
                    onClick={onBack}
                    disabled={locked}
                >
                    {i18n.t('Back to check answers')}
                </Button>
            </div>
        )
    }
    const values = Object.fromEntries(
        current.dataValues.map(({ dataElement, value }) => [dataElement, value])
    )
    const observations = (current.notes ?? [])
        .map(({ value }) => value?.trim())
        .filter(Boolean)
        .join('\n\n')
    return (
        <div className={classes.submission}>
            <div className={classes.submissionActions}>
                <Button
                    secondary
                    icon={<IconArrowLeft16 />}
                    onClick={onBack}
                    disabled={locked}
                >
                    {i18n.t('Back to check answers')}
                </Button>
                <div className={classes.submitGroup}>
                    {(pendingReport || !canSubmit) && (
                        <div
                            className={`${pageClasses.continueFeedback} ${classes.submitFeedback}`}
                            role="status"
                            aria-live="polite"
                        >
                            <span
                                className={pageClasses.detailIcon}
                                aria-hidden="true"
                            >
                                <IconInfo16 />
                            </span>
                            <Help>
                                {pendingReport
                                    ? i18n.t(
                                          'Inspection saved. Only the report still needs to be saved.'
                                      )
                                    : i18n.t(
                                          'Head teacher approval needed to send the inspection'
                                      )}
                            </Help>
                        </div>
                    )}
                    <div className={classes.submitControl}>
                        <SubmitInspectionButton
                            school={
                                school?.id === current.orgUnit ? school : null
                            }
                            values={values}
                            occurredAt={current.occurredAt}
                            observations={observations}
                            disabled={!canSubmit}
                            onSubmitted={onSubmitted}
                            reportDetails={{
                                schoolId: current.orgUnit,
                                inspectionType,
                                plan,
                                occurredAt: current.occurredAt,
                                followUpReview,
                            }}
                            pendingReport={pendingReport}
                            onPendingReport={onPendingReport}
                            onSubmissionLockChange={onSubmissionLockChange}
                            resourceCount={resourceCount}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ReviewSubmission
