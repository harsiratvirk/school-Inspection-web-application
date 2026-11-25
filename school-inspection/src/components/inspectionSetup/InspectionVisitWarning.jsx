import i18n from '@dhis2/d2-i18n'
import { Button, IconFileDocument16, NoticeBox } from '@dhis2/ui'
import React from 'react'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import classes from './SchoolInspectionSetup.module.css'

// A recent visit may be a duplicate, but it can also be a valid new inspection.
const InspectionVisitWarning = ({
    inspection,
    visitDate,
    onViewInspection,
}) => {
    const previousDay = getVisitDay(inspection.date)
    const selectedDay = getVisitDay(visitDate)
    if (inspection.state !== 'recorded' || !previousDay || !selectedDay) {
        return null
    }
    // Compare calendar visit dates, including backdated entries, not registration dates.
    const days =
        (Date.parse(`${selectedDay}T00:00:00Z`) -
            Date.parse(`${previousDay}T00:00:00Z`)) /
        86400000
    // Seven days is our assumed window for a helpful reminder, not a required waiting period.
    if (days < 0 || days > 7) {
        return null
    }
    return (
        <NoticeBox
            className={classes.recentWarning}
            warning
            title={i18n.t('This school was already inspected on {{date}}.', {
                date: formatVisitDate(previousDay),
            })}
        >
            <p>
                {i18n.t(
                    'Check whether this visit has already been recorded. You can continue if it is a different visit.'
                )}
            </p>
            {inspection.previousEventId && onViewInspection && (
                <div className={classes.recentWarningAction}>
                    <Button
                        icon={<IconFileDocument16 />}
                        onClick={onViewInspection}
                    >
                        {i18n.t('View previous inspection')}
                    </Button>
                </div>
            )}
        </NoticeBox>
    )
}

export default InspectionVisitWarning
