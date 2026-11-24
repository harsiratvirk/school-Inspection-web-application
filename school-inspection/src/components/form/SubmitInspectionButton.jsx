import i18n from '@dhis2/d2-i18n'
import { Button, Help, NoticeBox } from '@dhis2/ui'
import React, { useEffect, useRef } from 'react'
import { useInspectionSubmission } from '../../hooks/useInspectionSubmission.js'
import ErrorSummary from './ErrorSummary.jsx'
import classes from './SubmitInspectionButton.module.css'

// Render submission feedback and keep error focus in the presentation layer.
const SubmitInspectionButton = (props) => {
    const { reportDetails } = props
    const {
        problems,
        showErrors,
        submitError,
        savedEventId,
        reportSaving,
        reportSaved,
        unavailable,
        loading,
        onSend,
    } = useInspectionSubmission(props)
    const isSending = loading || reportSaving
    const feedbackRef = useRef(null)
    useEffect(() => {
        if (submitError || (showErrors && problems.length > 0)) {
            feedbackRef.current?.focus({ preventScroll: true })
            feedbackRef.current?.scrollIntoView?.({ block: 'nearest' })
        }
    }, [submitError, showErrors, problems.length])

    return (
        <>
            {(submitError || (showErrors && problems.length > 0)) && (
                <div ref={feedbackRef} tabIndex={-1} role="alert">
                    {showErrors && <ErrorSummary problems={problems} />}
                    {submitError && (
                        <NoticeBox
                            error
                            title={
                                savedEventId
                                    ? i18n.t(
                                          'Inspection saved. Some details still need saving.'
                                      )
                                    : i18n.t('Could not send the inspection')
                            }
                        >
                            {savedEventId && (
                                <p>
                                    {i18n.t(
                                        'Your inspection is saved. Select “Retry saving” to save the remaining details without sending it again.'
                                    )}
                                </p>
                            )}
                            {submitError}
                        </NoticeBox>
                    )}
                </div>
            )}
            <Button
                primary
                loading={isSending}
                disabled={
                    unavailable ||
                    loading ||
                    reportSaving ||
                    reportSaved ||
                    Boolean(savedEventId && !reportDetails)
                }
                onClick={onSend}
            >
                {isSending
                    ? i18n.t('Sending inspection…')
                    : savedEventId && reportDetails && !reportSaved
                      ? i18n.t('Retry saving')
                      : savedEventId
                        ? i18n.t('Inspection submitted')
                        : i18n.t('Send inspection')}
            </Button>
            <div role="status" aria-live="polite" className={classes.status}>
                {isSending && (
                    <Help>
                        {i18n.t(
                            'Please wait. Keep this page open while the inspection is being saved.'
                        )}
                    </Help>
                )}
            </div>
        </>
    )
}

export default SubmitInspectionButton
