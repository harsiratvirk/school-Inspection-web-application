import i18n from '@dhis2/d2-i18n'
import { TextAreaField } from '@dhis2/ui'
import React from 'react'
import FormSection from './FormSection'

// From feature/32-observations-recommendations (9911dd5).
// Shared text field for inspection comments. The parent keeps the entered text.
// Review can reuse it with a different title and label.
const ObservationsField = ({
    value,
    onChange,
    name,
    title = i18n.t('Inspector’s comments'),
    label = i18n.t(
        'Describe what you found and discussed with the head teacher.'
    ),
    helpText,
    rows = 4,
}) => (
    <FormSection title={title}>
        <TextAreaField
            name={name}
            label={label}
            helpText={helpText}
            rows={rows}
            value={value}
            onChange={({ value }) => onChange(value)}
        />
    </FormSection>
)

export default ObservationsField
