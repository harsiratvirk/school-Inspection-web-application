import i18n from '@dhis2/d2-i18n'
import { InputField } from '@dhis2/ui'
import React from 'react'

// Number input. The value is kept as a string, like DHIS2 stores it.
// No asterisk: the intro text says all questions must be answered.
const NumberField = ({ field, value, error, onChange }) => (
    <InputField
        label={i18n.t(field.label)}
        name={field.id}
        type="number"
        min="0"
        inputWidth="140px"
        value={value ?? ''}
        // Grey hint explains the rule before (Norman: constraints).
        // Hidden when the red error shows, so the same rule is not said twice.
        helpText={!error && field.help ? i18n.t(field.help) : undefined}
        // Red border and the error text under the field (Norman: feedback)
        error={Boolean(error)}
        validationText={error}
        onChange={({ value }) => onChange(field.id, value)}
    />
)

export default NumberField
