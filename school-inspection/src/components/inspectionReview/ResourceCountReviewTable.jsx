import i18n from '@dhis2/d2-i18n'
import {
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableColumnHeader,
    DataTableHead,
    DataTableRow,
} from '@dhis2/ui'
import React from 'react'
import classes from './ReviewAnswers.module.css'

// Show a recorded count and its year, or explain why it is missing.
const RecordedCount = ({ record, state }) => {
    if (state === 'loading') {
        return i18n.t('Loading...')
    }
    if (state === 'error') {
        return i18n.t('Unavailable')
    }
    if (!record) {
        return i18n.t('Not recorded')
    }
    return (
        <>
            {record.value}
            <span className={classes.recordYear}>{record.year}</span>
        </>
    )
}

// Scenario A: show new counts next to the last recorded counts.
// Scenario B: show the last two recorded counts. No new counts were entered.
const ResourceCountReviewTable = ({ rows, newCounts, historyState, year }) => (
    <div className={classes.tableScroll}>
        <DataTable layout="fixed">
            <caption className={classes.visuallyHidden}>
                {newCounts
                    ? i18n.t('New resource counts')
                    : i18n.t('Recorded resource count history')}
            </caption>
            <DataTableHead>
                <DataTableRow>
                    <DataTableColumnHeader
                        className={classes.columnHeader}
                        width="34%"
                    >
                        {i18n.t('Resource')}
                    </DataTableColumnHeader>
                    <DataTableColumnHeader
                        className={classes.columnHeader}
                        width="33%"
                    >
                        {newCounts
                            ? i18n.t('This count')
                            : i18n.t('Last recorded count')}
                    </DataTableColumnHeader>
                    <DataTableColumnHeader
                        className={classes.columnHeader}
                        width="33%"
                    >
                        {newCounts
                            ? i18n.t('Previous count')
                            : i18n.t('Earlier count')}
                    </DataTableColumnHeader>
                </DataTableRow>
            </DataTableHead>
            <DataTableBody>
                {rows.map((row) => (
                    <DataTableRow key={row.id}>
                        <DataTableCell tag="th" scope="row" staticStyle>
                            {row.label}
                        </DataTableCell>
                        <DataTableCell staticStyle>
                            {/* A shows the new value. B shows the last recorded value and year. */}
                            {newCounts ? (
                                <>
                                    <strong>
                                        {row.entered ?? i18n.t('Not recorded')}
                                    </strong>
                                    {row.entered !== null && (
                                        <span className={classes.recordYear}>
                                            {year}
                                        </span>
                                    )}
                                </>
                            ) : (
                                <RecordedCount
                                    record={row.latest}
                                    state={historyState}
                                />
                            )}
                        </DataTableCell>
                        {/* A uses the last recorded count. B uses the older count. */}
                        <DataTableCell staticStyle>
                            <RecordedCount
                                record={row.previous}
                                state={historyState}
                            />
                        </DataTableCell>
                    </DataTableRow>
                ))}
            </DataTableBody>
        </DataTable>
    </div>
)

export default ResourceCountReviewTable
