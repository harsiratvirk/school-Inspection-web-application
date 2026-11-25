import React from 'react'
import InspectionReviewTable from './InspectionReviewTable.jsx'
import InspectionReviewWarnings from './InspectionReviewWarnings.jsx'
import classes from './ReviewAnswers.module.css'

// Show the warning box and one table for each inspection section.
const ReviewInspections = ({
    groups,
    historyState,
    confirmed,
    showPreviousInspection = true,
    showPreviousAnswers = showPreviousInspection,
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
            />
            {groups.map((group) => (
                <InspectionReviewTable
                    key={group.id}
                    group={group}
                    historyState={historyState}
                    showPreviousInspection={showPreviousAnswers}
                    previousVisitDate={previousVisitDate}
                    confirmed={confirmed}
                />
            ))}
        </div>
    )
}

export default ReviewInspections
