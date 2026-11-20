import i18n from '@dhis2/d2-i18n'
import { NoticeBox } from '@dhis2/ui'
import React from 'react'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import classes from './SchoolInspectionSetup.module.css'

// Check the selected visit date, even when the inspector is entering an older visit.
const InspectionVisitWarning = ({ inspection, visitDate }) => {
    const days = inspection.date
        ? (Date.parse(`${visitDate}T00:00:00Z`) -
              Date.parse(`${inspection.date}T00:00:00Z`)) /
          86400000
        : null
    const sameDay = Boolean(inspection.sameDayEventId)
    const recent = days >= 1 && days <= 7
    if (!sameDay && !recent) {
        return null
    }
    return (
        <NoticeBox
            className={classes.recentWarning}
            warning
            title={i18n.t('This school was already inspected on {{date}}.', {
                date: formatVisitDate(sameDay ? visitDate : inspection.date),
            })}
        >
            <p>
                {i18n.t(
                    'Check the previous inspection before recording another visit. You can still continue if this is a different visit.'
                )}
            </p>
        </NoticeBox>
    )
}

export default InspectionVisitWarning
