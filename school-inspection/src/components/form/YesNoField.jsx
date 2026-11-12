import i18n from '@dhis2/d2-i18n'
import { Field, Radio } from '@dhis2/ui'
import React from 'react'
import classes from './Form.module.css'

// DHIS2 stores Yes/No (BOOLEAN) as the strings 'true' and 'false'
const OPTIONS = [
    { value: 'true', label: 'Yes' },
    { value: 'false', label: 'No' },
]

// Radio buttons: the standard control for one of two, as in DHIS2 Capture (Norman: consistency)
const YesNoField = ({ field, value, error, onChange }) => (
    // The question is the label, so screen readers read it out.
    // error comes from validate(); shown as red text under the choices.
    <Field
        label={i18n.t(field.question ?? field.label)}
        error={Boolean(error)}
        validationText={error}
    >
        <div className={classes.radios}>
            {OPTIONS.map((option) => (
                <Radio
                    key={option.value}
                    name={field.id}
                    label={i18n.t(option.label)}
                    value={option.value}
                    checked={value === option.value}
                    error={Boolean(error)}
                    onChange={() => onChange(field.id, option.value)}
                />
            ))}
        </div>
    </Field>
)

export default YesNoField
