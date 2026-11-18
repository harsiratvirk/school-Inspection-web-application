import i18n from '@dhis2/d2-i18n'
import React from 'react'
import { formatValue } from '../../utils/formatValue'
import classes from './Form.module.css'

// Previous answer under the question it belongs to, on follow-up only (Norman: mapping).
// The condition is shown on the same line, so it is visible before the inspector answers
// (Norman: visibility).
const LastVisitNote = ({ value, conditionValue }) => (
    <span className={classes.lastVisitNote}>
        {i18n.t('Last visit')}: <strong>{formatValue(value)}</strong>
        {conditionValue && (
            <>
                {' · '}
                <strong>{formatValue(conditionValue, true)}</strong>
            </>
        )}
    </span>
)

export default LastVisitNote
