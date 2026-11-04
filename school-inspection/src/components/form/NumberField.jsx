import i18n from '@dhis2/d2-i18n'
import { InputField } from '@dhis2/ui'
import React from 'react'

// Number input. The value is kept as a string, like DHIS2 stores it.
const NumberField = ({ field, value, onChange }) => (
    <InputField
        label={i18n.t(field.label)}
        name={field.id}
        type="number"
        min="0"
        inputWidth="140px"
        required={field.required}
        value={value ?? ''}
        onChange={({ value }) => onChange(field.id, value)}
    />
)

export default NumberField
