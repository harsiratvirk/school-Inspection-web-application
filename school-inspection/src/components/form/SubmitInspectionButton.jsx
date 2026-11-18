import i18n from '@dhis2/d2-i18n'
import { Button, NoticeBox } from '@dhis2/ui'
import React, { useRef, useState } from 'react'
import { getCreatedInspectionId } from '../../api/getCreatedInspectionId.js'
import { toEvent, useSubmitInspection } from '../../api/submitInspection.js'
import { isInspectionSchool } from '../../utils/inspectionSetup/isInspectionSchool.js'
import { getVisitDateError } from '../../utils/inspectionSetup/visitDate.js'
import { validate } from '../../utils/validate.js'
import ErrorSummary from './ErrorSummary.jsx'

// Submission logic kept from InspectionFormPage (df325db), for later use.
// Takes in occuredAt (chosen visit date), checks that it's valid, and sends it.
const SubmitInspectionButton = ({
    school,
    values,
    occurredAt,
    observations = '',
    onSubmitted,
    disabled = false,
}) => {
    const [submit, { loading }] = useSubmitInspection()
    const [showErrors, setShowErrors] = useState(false)
    const [submitError, setSubmitError] = useState(null)
    const [savedEventId, setSavedEventId] = useState(null)
    const sending = useRef(false)
    const problems = validate(values)
    const unavailable = disabled || !isInspectionSchool(school)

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
            setSubmitError(
                error.message || i18n.t('Could not send the inspection')
            )
            return
        } finally {
            sending.current = false
        }
        // Let the caller choose the next page; saving and navigation stay separate.
        onSubmitted?.({ eventId, school })
    }

    return (
        <>
            {showErrors && <ErrorSummary problems={problems} />}
            {submitError && (
                <NoticeBox
                    error
                    title={i18n.t('Could not send the inspection')}
                >
                    {submitError}
                </NoticeBox>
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
