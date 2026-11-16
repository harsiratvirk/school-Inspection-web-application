import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import classes from './InspectionFormPage.module.css'
import { SECTIONS } from '@/api/fields'
import { toEvent, useSubmitInspection } from '@/api/submitInspection'
import ErrorSummary from '@/components/form/ErrorSummary'
import FieldRow from '@/components/form/FieldRow'
import FormSection from '@/components/form/FormSection'
import InspectionProgress from '@/components/inspectionProgress/InspectionProgress.jsx'
import { validate } from '@/utils/validate'

// Temporary until Choose a school passes the chosen school
const TEST_SCHOOL_ID = 'RVonF1pqAyH' // Atta Awun Islamic LBS

// Fields whose rule can be checked as soon as they have a value
const LIVE_FIELDS = ['XIgpDhDC4Ol'] // clean and secure classrooms

// Step 3: the inspection form, used for both routine and follow-up
const InspectionFormPage = () => {
    const navigate = useNavigate()
    const { state } = useLocation()
    const [searchParams] = useSearchParams()
    const school =
        state?.school?.id === searchParams.get('schoolId') ? state.school : null
    // Today's answers: { dataElementId: value }, kept as strings like in DHIS2
    const [values, setValues] = useState({})
    // "Required" errors appear after the first try to send, not while typing
    const [showErrors, setShowErrors] = useState(false)
    const [submitError, setSubmitError] = useState(null)
    const [submit, { loading }] = useSubmitInspection()

    const problems = validate(values)
    // A rule that is broken is shown at once, where it happens (Norman: feedback).
    // Empty fields wait until Send, so unanswered questions are not red too early.
    const errors = Object.fromEntries(
        problems
            .filter(
                (p) =>
                    showErrors ||
                    (LIVE_FIELDS.includes(p.fieldId) && values[p.fieldId])
            )
            .map((p) => [p.fieldId, p.message])
    )

    const onChange = (id, value) =>
        setValues((prev) => ({ ...prev, [id]: value }))

    const onBack = () => {
        // Setup needs the same school and history; reuse them without another API call.
        if (school) {
            navigate(
                `/inspection/start?schoolId=${encodeURIComponent(school.id)}`,
                {
                    state: { school },
                }
            )
        } else {
            navigate('/schools')
        }
    }

    // Invalid data never reaches DHIS2 (Norman: constraints)
    const onSend = async () => {
        setShowErrors(true)
        setSubmitError(null) // clear an old error on a new try
        if (problems.length > 0) {
            return
        }
        try {
            const report = await submit({
                events: [toEvent({ orgUnit: TEST_SCHOOL_ID, values })],
            })
            if (report.status !== 'OK') {
                throw new Error(i18n.t('DHIS2 did not save the inspection'))
            }
            // The resource count is step 4, right after the inspection is sent.
            // The answers follow along, so the review step can show them.
            navigate(
                school
                    ? `/inspection/resource-count?schoolId=${encodeURIComponent(school.id)}`
                    : '/inspection/resource-count',
                { state: { school, values } }
            )
        } catch (error) {
            setSubmitError(error.message)
        }
    }

    return (
        <main className={classes.page}>
            <header className={classes.header}>
                <h1 className={classes.title}>
                    {i18n.t('Routine Inspection Form')}
                </h1>
                <InspectionProgress currentStep={3} />
                <p className={classes.description}>
                    {i18n.t(
                        'Answer all questions. If something is missing, it is shown in red.'
                    )}
                </p>
            </header>
            {SECTIONS.map((section) => (
                <FormSection key={section.id} title={section.title}>
                    {section.fields.map((field) => (
                        <FieldRow
                            key={field.id}
                            field={field}
                            values={values}
                            errors={errors}
                            onChange={onChange}
                            previousValues={null}
                        />
                    ))}
                </FormSection>
            ))}
            {showErrors && <ErrorSummary problems={problems} />}
            {/* A failed save is shown, not hidden (Norman: feedback) */}
            {submitError && (
                <NoticeBox
                    error
                    title={i18n.t('Could not send the inspection')}
                >
                    {submitError}
                </NoticeBox>
            )}

            <div className={classes.actions}>
                <Button
                    large
                    icon={<IconArrowLeft16 />}
                    disabled={loading}
                    onClick={onBack}
                >
                    {i18n.t('Back to inspection type')}
                </Button>
                {/* loading shows a spinner on slow connections */}
                <Button primary large loading={loading} onClick={onSend}>
                    {i18n.t('Send inspection')}
                </Button>
            </div>
        </main>
    )
}

export default InspectionFormPage
