import i18n from '@dhis2/d2-i18n'
import { Button, IconFileDocument16, NoticeBox } from '@dhis2/ui'
import React from 'react'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'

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
    if (days < 0 || days > 7) {
        return null
    }
    return (
        <NoticeBox
            warning
            title={i18n.t('This school was already inspected on {{date}}.', {
                date: formatVisitDate(previousDay),
            })}
        >
            <p>
                {i18n.t(
                    'Check the previous inspection to avoid recording the same visit twice. You can still continue if this is a different visit.'
                )}
            </p>
            {inspection.previousEventId && onViewInspection && (
                <Button
                    icon={<IconFileDocument16 />}
                    onClick={onViewInspection}
                >
                    {i18n.t('View previous inspection')}
                </Button>
            )}
        </NoticeBox>
    )
}

export default InspectionVisitWarning
