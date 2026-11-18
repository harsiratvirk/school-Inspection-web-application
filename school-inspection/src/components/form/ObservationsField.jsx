import i18n from '@dhis2/d2-i18n'
import { TextAreaField } from '@dhis2/ui'
import React from 'react'
import FormSection from './FormSection'

// From feature/32-observations-recommendations (9911dd5).
// Free text at the end of every inspection, like the comment box on the paper form.
// A later follow-up shows it, so the next visit can build on it (task requirement).
// Defaults keep the inspection form unchanged; Review can provide planning text.
const ObservationsField = ({
    value,
    onChange,
    name,
    title = i18n.t('Observations and recommendations'),
    label = i18n.t('Observations and discussions with head teacher'),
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
