import i18n from '@dhis2/d2-i18n'
import { Button, ButtonStrip, Field } from '@dhis2/ui'
import React from 'react'
import { CONDITION_OPTIONS } from '@/api/fields'

// Condition scale: four fixed choices, so only valid codes can be saved (Norman:constraints)
const ConditionField = ({ id, value, error, onChange }) => (
    <Field
        label={i18n.t('What is the condition?')}
        error={Boolean(error)}
        validationText={error}
    >
        <ButtonStrip>
            {CONDITION_OPTIONS.map((option) => (
                <Button
                    key={option.code}
                    primary={value === option.code}
                    onClick={() => onChange(id, option.code)}
                >
                    {i18n.t(option.label)}
                </Button>
            ))}
        </ButtonStrip>
    </Field>
)

export default ConditionField
