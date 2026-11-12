import i18n from '@dhis2/d2-i18n'
import { Button, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import { SECTIONS } from '@/api/fields'
import { toEvent, useSubmitInspection } from '@/api/submitInspection'
import ErrorSummary from '@/components/form/ErrorSummary'
import FieldRow from '@/components/form/FieldRow'
import FormSection from '@/components/form/FormSection'
import { validate } from '@/utils/validate'

// Temporary until Choose a school passes the chosen school
const TEST_SCHOOL_ID = 'RVonF1pqAyH' // Atta Awun Islamic LBS

// Fields whose rule can be checked as soon as they have a value
const LIVE_FIELDS = ['XIgpDhDC4Ol'] // clean and secure classrooms

// Step 3: the inspection form, used for both routine and follow-up
const InspectionFormPage = () => {
    const navigate = useNavigate()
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

    // Invalid data never reaches DHIS2 (Norman: constraints)
    const onSend = async () => {
        setShowErrors(true)
        setSubmitError(null) // clear an old error on a new try
        if (problems.length > 0) return
        try {
            const report = await submit({
                events: [toEvent({ orgUnit: TEST_SCHOOL_ID, values })],
            })
            if (report.status !== 'OK')
                throw new Error(i18n.t('DHIS2 did not save the inspection'))
            navigate('/inspection/submitted')
        } catch (error) {
            setSubmitError(error.message)
        }
    }

    return (
        <div>
            <h2>{i18n.t('Inspection form')}</h2>
            <p>
                {i18n.t(
                    'Answer all questions. If something is missing, it is shown in red.'
                )}
            </p>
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

            {/* loading shows a spinner on slow connections */}
            <Button primary large loading={loading} onClick={onSend}>
                {i18n.t('Send inspection')}
            </Button>
        </div>
    )
}

export default InspectionFormPage
