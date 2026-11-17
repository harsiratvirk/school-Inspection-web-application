import i18n from '@dhis2/d2-i18n'
import { Help } from '@dhis2/ui'
import React from 'react'
import InspectionReviewTable from './InspectionReviewTable.jsx'
import InspectionReviewWarnings from './InspectionReviewWarnings.jsx'
import classes from './ReviewAnswers.module.css'

// Show the warning box and one table for each inspection section.
const ReviewInspections = ({
    groups,
    historyState,
    confirmed,
    onConfirmChange,
    censusState = 'ready',
    showPreviousInspection = true,
    previousVisitDate,
}) => {
    const flaggedRows = showPreviousInspection
        ? groups.flatMap(({ rows }) =>
              rows.filter(({ needsCheck }) => needsCheck)
          )
        : []
    return (
        <div className={classes.groups}>
            <InspectionReviewWarnings
                rows={flaggedRows}
                confirmed={confirmed}
                onConfirmChange={onConfirmChange}
            />
            <Help className={classes.censusHelp}>
                {i18n.t(
                    'School census: “—” means this question is not linked to a census field. “Not recorded” means a field is linked, but no recorded value is available for this school.'
                )}
            </Help>
            {groups.map((group) => (
                <InspectionReviewTable
                    key={group.id}
                    group={group}
                    historyState={historyState}
                    showPreviousInspection={showPreviousInspection}
                    previousVisitDate={previousVisitDate}
                    censusState={censusState}
                    confirmed={confirmed}
                />
            ))}
        </div>
    )
}

export default ReviewInspections
