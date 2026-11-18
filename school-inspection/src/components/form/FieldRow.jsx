import i18n from '@dhis2/d2-i18n'
import React from 'react'
import { toNumber } from '../../utils/toNumber'
import ConditionField from './ConditionField'
import classes from './Form.module.css'
import LastVisitNote from './LastVisitNote'
import NumberField from './NumberField'
import YesNoField from './YesNoField'

// A condition only makes sense when the thing exists (Yes, or more than 0)
const exists = (value) => value === 'true' || toNumber(value) > 0

// One question. previousValues is null on routine and filled on follow-up,
// so the same form is used for both inspection types.
const FieldRow = ({ field, values, errors, onChange, previousValues }) => {
    const value = values[field.id]

    // An old condition must not be saved when the answer becomes No or 0
    const onMainChange = (id, newValue) => {
        onChange(id, newValue)
        if (field.conditionId && !exists(newValue)) {
            onChange(field.conditionId, undefined)
        }
    }

    return (
        // id lets the error summary scroll to this question
        <div className={classes.row} id={field.id}>
            {/* Bold title only when a question is shown under it (Norman: visibility) */}
            {field.question && (
                <h4 className={classes.fieldTitle}>{i18n.t(field.label)}</h4>
            )}
            {field.type === 'number' && (
                <NumberField
                    field={field}
                    value={value}
                    error={errors[field.id]}
                    onChange={onMainChange}
                />
            )}
            {field.type === 'yesno' && (
                <YesNoField
                    field={field}
                    value={value}
                    error={errors[field.id]}
                    onChange={onMainChange}
                />
            )}
            {/* Everything from the last visit in one place, always visible on follow-up */}
            {previousValues && (
                <LastVisitNote
                    value={previousValues[field.id]}
                    conditionValue={
                        field.conditionId && previousValues[field.conditionId]
                    }
                />
            )}

            {/* Condition is hidden until it is relevant (Norman: constraints) */}
            {field.conditionId && exists(value) && (
                <div className={classes.condition} id={field.conditionId}>
                    <ConditionField
                        id={field.conditionId}
                        value={values[field.conditionId]}
                        error={errors[field.conditionId]}
                        onChange={onChange}
                    />
                </div>
            )}
        </div>
    )
}

export default FieldRow
