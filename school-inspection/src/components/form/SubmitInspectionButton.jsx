import i18n from '@dhis2/d2-i18n'
import { Button, NoticeBox } from '@dhis2/ui'
import React, { useEffect, useRef, useState } from 'react'
import { getCreatedInspectionId } from '../../api/getCreatedInspectionId.js'
import { toEvent, useSubmitInspection } from '../../api/submitInspection.js'
import { isInspectionSchool } from '../../utils/inspectionSetup/isInspectionSchool.js'
import { getVisitDateError } from '../../utils/inspectionSetup/visitDate.js'
import { validate } from '../../utils/validate.js'
import ErrorSummary from './ErrorSummary.jsx'

// Prefer the Tracker validation message over a generic HTTP error.
const getSubmitErrorMessage = (error) => {
    const report = error?.details?.response ?? error?.details
    const messages = report?.validationReport?.errorReports
        ?.map(({ message }) => message)
        .filter(Boolean)
    return messages?.length
        ? [...new Set(messages)].join(' ')
        : error?.details?.message ||
              error?.message ||
              i18n.t('Could not send the inspection')
}

// Reused from InspectionFormPage (df325db) at the end of Review.
// Validate the chosen visit date and only navigate after a confirmed save.
const SubmitInspectionButton = ({
    school,
    values,
    occurredAt,
    observations = '',
    onSubmitted,
    disabled = false,
}) => {
    const [submit, { loading, error: mutationError }] = useSubmitInspection()
    const [showErrors, setShowErrors] = useState(false)
    const [submitError, setSubmitError] = useState(null)
    const [savedEventId, setSavedEventId] = useState(null)
    const sending = useRef(false)
    const feedbackRef = useRef(null)
    const problems = validate(values)
    const unavailable = disabled || !isInspectionSchool(school)

    // This App Runtime version stores rejected mutations in error state;
    // its Promise stays pending, so catch/finally alone cannot handle failures.
    useEffect(() => {
        if (mutationError) {
            sending.current = false
            setSubmitError(getSubmitErrorMessage(mutationError))
        }
    }, [mutationError])

    useEffect(() => {
        if (submitError || (showErrors && problems.length > 0)) {
            feedbackRef.current?.focus({ preventScroll: true })
            feedbackRef.current?.scrollIntoView?.({ block: 'nearest' })
        }
    }, [submitError, showErrors, problems.length])

    const onSend = async () => {
        if (unavailable || loading || sending.current || savedEventId) {
            return
        }
        setShowErrors(true)
        setSubmitError(null)
        const dateError = getVisitDateError(occurredAt)
        if (dateError) {
            setSubmitError(dateError)
            return
        }
        if (problems.length > 0) {
            return
        }

        sending.current = true
        let eventId
        try {
            const report = await submit({
                events: [
                    toEvent({
                        orgUnit: school.id,
                        values,
                        occurredAt,
                        observations,
                    }),
                ],
            })
            eventId = getCreatedInspectionId(report)
            if (!eventId) {
                throw new Error(
                    i18n.t(
                        'DHIS2 did not confirm that the inspection was saved. Check DHIS2 before trying again.'
                    )
                )
            }
            setSavedEventId(eventId)
        } catch (error) {
            setSubmitError(getSubmitErrorMessage(error))
            return
        } finally {
            sending.current = false
        }
        // Let the caller choose the next page; saving and navigation stay separate.
        onSubmitted?.({ eventId, school })
    }

    return (
        <>
            {(submitError || (showErrors && problems.length > 0)) && (
                <div ref={feedbackRef} tabIndex={-1} role="alert">
                    {showErrors && <ErrorSummary problems={problems} />}
                    {submitError && (
                        <NoticeBox
                            error
                            title={i18n.t('Could not send the inspection')}
                        >
                            {submitError}
                        </NoticeBox>
                    )}
                </div>
            )}
            <Button
                primary
                loading={loading}
                disabled={unavailable || loading || Boolean(savedEventId)}
                onClick={onSend}
            >
                {savedEventId
                    ? i18n.t('Inspection submitted')
                    : i18n.t('Send inspection')}
            </Button>
        </>
    )
}

export default SubmitInspectionButton
