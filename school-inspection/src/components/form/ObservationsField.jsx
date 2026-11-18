import i18n from '@dhis2/d2-i18n'
import { TextAreaField } from '@dhis2/ui'
import React from 'react'
import FormSection from './FormSection'

// From feature/32-observations-recommendations (9911dd5).
// Free text at the end of every inspection, like the comment box on the paper form.
// A later follow-up shows it, so the next visit can build on it (task requirement).
const ObservationsField = ({ value, onChange }) => (
    <FormSection title={i18n.t('Observations and recommendations')}>
        <TextAreaField
            label={i18n.t(
                'What did you see, and what should the school do next?'
            )}
            helpText={i18n.t(
                'Discuss this with the head teacher before you send.'
            )}
            rows={4}
            value={value}
            onChange={({ value }) => onChange(value)}
        />
    </FormSection>
)

export default ObservationsField
