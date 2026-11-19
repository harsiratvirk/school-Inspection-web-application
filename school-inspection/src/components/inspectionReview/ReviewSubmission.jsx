import i18n from '@dhis2/d2-i18n'
import { Button, Help, IconArrowLeft16 } from '@dhis2/ui'
import React from 'react'
import SubmitInspectionButton from '../form/SubmitInspectionButton.jsx'
import classes from './ReviewReport.module.css'

// Reuse the original Tracker submission; report planning is not part of its payload.
const ReviewSubmission = ({
    current,
    school,
    canSubmit,
    onSubmitted,
    onBack,
}) => {
    if (current.event) {
        return (
            <div className={classes.submission}>
                <Help>
                    {i18n.t('This inspection has already been submitted.')}
                </Help>
                <Button secondary icon={<IconArrowLeft16 />} onClick={onBack}>
                    {i18n.t('Back to view results')}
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
            <div role="status" aria-live="polite">
                <Help>
                    {canSubmit
                        ? i18n.t('Ready to send the inspection.')
                        : i18n.t(
                              'Confirm the review and head teacher approval to send the inspection.'
                          )}
                </Help>
            </div>
            <div className={classes.submissionActions}>
                <Button secondary icon={<IconArrowLeft16 />} onClick={onBack}>
                    {i18n.t('Back to view results')}
                </Button>
                <div className={classes.submitControl}>
                    <SubmitInspectionButton
                        school={school?.id === current.orgUnit ? school : null}
                        values={values}
                        occurredAt={current.occurredAt}
                        observations={observations}
                        disabled={!canSubmit}
                        onSubmitted={onSubmitted}
                    />
                </div>
            </div>
        </div>
    )
}

export default ReviewSubmission
