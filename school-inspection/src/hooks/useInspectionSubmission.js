import { useDataEngine, useDataMutation } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { useEffect, useRef, useState } from 'react'
import { getCreatedInspectionId } from '../api/getCreatedInspectionId.js'
import { saveInspectionReport } from '../api/inspectionReports.js'
import { saveResourceCount } from '../api/saveResourceCount.js'
import { toEvent, SUBMIT_MUTATION } from '../api/submitInspection.js'
import {
    createReportDetails,
    validateInspectionReport,
} from '../utils/inspectionReview/inspectionReport.js'
import { isInspectionSchool } from '../utils/inspectionSetup/isInspectionSchool.js'
import { getVisitDateError } from '../utils/inspectionSetup/visitDate.js'
import { validate } from '../utils/validate.js'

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

// Own the submission lifecycle separately from button rendering.
// Report-only retries reuse the saved event ID and the frozen report snapshot.
export const useInspectionSubmission = ({
    school,
    values,
    occurredAt,
    observations = '',
    onSubmitted,
    disabled = false,
    reportDetails,
    pendingReport,
    onPendingReport,
    onSubmissionLockChange,
    resourceCount,
}) => {
    const engine = useDataEngine()
    const [submit, { loading, error: mutationError }] =
        useDataMutation(SUBMIT_MUTATION)
    const [showErrors, setShowErrors] = useState(false)
    const [submitError, setSubmitError] = useState(null)
    const [savedEventId, setSavedEventId] = useState(
        pendingReport?.eventId ?? null
    )
    const [reportSaving, setReportSaving] = useState(false)
    const [reportSaved, setReportSaved] = useState(false)
    const reportSnapshot = useRef(pendingReport?.report ?? null)
    const sending = useRef(false)
    const problems = validate(values)
    const unavailable = disabled || !isInspectionSchool(school)

    // This App Runtime version stores rejected mutations in error state;
    // its Promise stays pending, so catch/finally alone cannot handle failures.
    useEffect(() => {
        if (mutationError) {
            sending.current = false
            setSubmitError(getSubmitErrorMessage(mutationError))
            onSubmissionLockChange?.(false)
        }
    }, [mutationError, onSubmissionLockChange])

    const finishReport = async (eventId) => {
        setReportSaving(true)
        try {
            await saveInspectionReport(engine, reportSnapshot.current)
            // The resource count is saved with the inspection. Saving it again is safe.
            if (resourceCount) {
                await saveResourceCount(engine, resourceCount)
            }
            setReportSaved(true)
            onSubmitted?.({ eventId, school })
        } catch (error) {
            setSubmitError(getSubmitErrorMessage(error))
        } finally {
            setReportSaving(false)
            sending.current = false
        }
    }

    const onSend = async () => {
        if (
            unavailable ||
            loading ||
            sending.current ||
            reportSaved ||
            (savedEventId && !reportDetails)
        ) {
            return
        }
        if (savedEventId && reportDetails) {
            sending.current = true
            setSubmitError(null)
            await finishReport(savedEventId)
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

        if (reportDetails) {
            try {
                reportSnapshot.current = createReportDetails(reportDetails)
            } catch (error) {
                setSubmitError(error.message)
                return
            }
        }
        sending.current = true
        onSubmissionLockChange?.(true)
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
                        'We could not confirm whether the inspection was saved. Check Previous inspections before trying again.'
                    )
                )
            }
            setSavedEventId(eventId)
            if (reportDetails) {
                reportSnapshot.current = validateInspectionReport(
                    { ...reportSnapshot.current, eventId },
                    { eventId, schoolId: school.id }
                )
                onPendingReport?.({ eventId, report: reportSnapshot.current })
            }
        } catch (error) {
            setSubmitError(getSubmitErrorMessage(error))
            sending.current = false
            onSubmissionLockChange?.(Boolean(eventId))
            return
        } finally {
            if (!eventId || !reportDetails) {
                sending.current = false
            }
        }
        if (reportDetails) {
            await finishReport(eventId)
            return
        }
        if (resourceCount) {
            try {
                await saveResourceCount(engine, resourceCount)
            } catch (error) {
                setSubmitError(getSubmitErrorMessage(error))
                return
            }
        }
        // Let the caller choose the next page; saving and navigation stay separate.
        onSubmitted?.({ eventId, school })
    }

    return {
        problems,
        showErrors,
        submitError,
        savedEventId,
        reportSaving,
        reportSaved,
        unavailable,
        loading,
        onSend,
    }
}
