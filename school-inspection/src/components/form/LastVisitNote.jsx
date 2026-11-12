import i18n from '@dhis2/d2-i18n'
import React from 'react'
import { formatValue } from '@/utils/formatValue'
import classes from './Form.module.css'

// Previous answer under the field it belongs to, on follow-up only (Norman: visibility and mapping)
const LastVisitNote = ({ value, isCondition = false }) => (
    <span className={classes.lastVisitNote}>
        {i18n.t('Last visit')}:{' '}
        <strong>{formatValue(value, isCondition)}</strong>
    </span>
)

export default LastVisitNote
