import i18n from '@dhis2/d2-i18n'
import { Button, ButtonStrip, Field } from '@dhis2/ui'
import React from 'react'

// DHIS2 stores Yes/No (BOOLEAN) as the strings 'true' and 'false'
const OPTIONS = [
    { value: 'true', label: 'Yes' },
    { value: 'false', label: 'No' },
]

// Two big buttons instead of a checkbox: easier on a tablet
const YesNoField = ({ field, value, onChange }) => (
    <Field label={i18n.t(field.label)} required={field.required}>
        <ButtonStrip>
            {OPTIONS.map((option) => (
                <Button
                    key={option.value}
                    large
                    primary={value === option.value}
                    onClick={() => onChange(field.id, option.value)}
                >
                    {i18n.t(option.label)}
                </Button>
            ))}
        </ButtonStrip>
    </Field>
)

export default YesNoField
