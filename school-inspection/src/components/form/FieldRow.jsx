import React from 'react'
import { toNumber } from '@/utils/toNumber'
import ConditionField from './ConditionField'
import classes from './Form.module.css'
import NumberField from './NumberField'
import YesNoField from './YesNoField'

// One question row: today's answer on the left, last visit on the right (follow-up only)
const FieldRow = ({ field, values, onChange, lastVisit }) => {
    const value = values[field.id]
    // Show the condition only when the thing exists (Yes, or more than 0)
    const showCondition =
        field.conditionId && (value === 'true' || toNumber(value) > 0)

    return (
        <div className={classes.row}>
            <div className={classes.today}>
                {field.type === 'number' && (
                    <NumberField
                        field={field}
                        value={value}
                        onChange={onChange}
                    />
                )}
                {field.type === 'yesno' && (
                    <YesNoField
                        field={field}
                        value={value}
                        onChange={onChange}
                    />
                )}
                {showCondition && (
                    <ConditionField
                        id={field.conditionId}
                        value={values[field.conditionId]}
                        onChange={onChange}
                    />
                )}
            </div>
            {lastVisit /* null on routine, filled by the follow-up part */}
        </div>
    )
}

export default FieldRow
