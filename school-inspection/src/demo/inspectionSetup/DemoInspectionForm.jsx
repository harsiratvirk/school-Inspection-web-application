import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16 } from '@dhis2/ui'
import React, { useState } from 'react'
import { SECTIONS } from '../../api/fields.js'
import ErrorSummary from '../../components/form/ErrorSummary.jsx'
import FieldRow from '../../components/form/FieldRow.jsx'
import FormSection from '../../components/form/FormSection.jsx'
import ObservationsField from '../../components/form/ObservationsField.jsx'
import { validate } from '../../utils/validate.js'
import classes from './DemoInspectionSetup.module.css'

// Reuse the actual questions and validation, without mounting the route's data hooks.
const DemoInspectionForm = ({
    values,
    onChange,
    observations,
    onObservationsChange,
    onBack,
    onContinue,
}) => {
    const [showErrors, setShowErrors] = useState(false)
    const problems = validate(values)
    const errors = Object.fromEntries(
        problems
            .filter(
                (problem) =>
                    showErrors ||
                    (problem.fieldId === 'XIgpDhDC4Ol' &&
                        values[problem.fieldId])
            )
            .map((problem) => [problem.fieldId, problem.message])
    )
    return (
        <div className={classes.section}>
            <h3 className={classes.heading}>
                {i18n.t('Routine inspection form')}
            </h3>
            <p>
                {i18n.t(
                    'Answer every question. Missing answers are marked in red.'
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
                        />
                    ))}
                </FormSection>
            ))}
            <ObservationsField
                value={observations}
                onChange={onObservationsChange}
            />
            {showErrors && (
                <ErrorSummary
                    problems={problems}
                    getTitle={() =>
                        i18n.t('Check the answers before continuing.')
                    }
                />
            )}
            <div className={classes.actions}>
                <Button icon={<IconArrowLeft16 />} onClick={onBack}>
                    {i18n.t('Back to visit details')}
                </Button>
                <Button
                    primary
                    onClick={() => {
                        setShowErrors(true)
                        if (problems.length === 0) {
                            onContinue()
                        }
                    }}
                >
                    {i18n.t('Continue to review')}
                </Button>
            </div>
        </div>
    )
}
export default DemoInspectionForm
