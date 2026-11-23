import i18n from '@dhis2/d2-i18n'
import React, { useState } from 'react'
import { useInspectionReport } from '../../hooks/useInspectionReport.js'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import classes from './ReviewReport.module.css'

// Routine can read older actions without changing their saved follow-up status.
const PreviousImprovementsReference = ({ previous, schoolId }) => {
    const [open, setOpen] = useState(false)
    const result = useInspectionReport(previous.event, schoolId, open)
    const items = result.state === 'ready' ? result.report.improvements : []
    return (
        <details
            className={classes.section}
            onToggle={(event) => setOpen(event.currentTarget.open)}
        >
            <summary className={classes.previousSummary}>
                {i18n.t('Previous agreed improvements')}
            </summary>
            {open && (
                <>
                    <p>
                        {i18n.t('From the inspection on {{date}}.', {
                            date: formatVisitDate(
                                previous.occurredAt.slice(0, 10)
                            ),
                        })}
                    </p>
                    {result.state === 'loading' ? (
                        <p role="status">{i18n.t('Loading report...')}</p>
                    ) : result.state === 'error' ? (
                        <p role="status">
                            {i18n.t(
                                'Previous recommendations could not be loaded. You can still continue.'
                            )}
                        </p>
                    ) : items.length ? (
                        <ul>
                            {items.map((item) => (
                                <li key={item.id}>{item.description}</li>
                            ))}
                        </ul>
                    ) : (
                        <p>
                            {i18n.t(
                                'No saved recommendations are available for this visit.'
                            )}
                        </p>
                    )}
                </>
            )}
        </details>
    )
}

export default PreviousImprovementsReference
