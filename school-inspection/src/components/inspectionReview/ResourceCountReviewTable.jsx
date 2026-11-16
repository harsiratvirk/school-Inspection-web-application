import i18n from '@dhis2/d2-i18n'
import {
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableColumnHeader,
    DataTableHead,
    DataTableRow,
    IconWarningFilled16,
    Tag,
} from '@dhis2/ui'
import React from 'react'
import { COUNT_STATUS } from '../../utils/compareResourceCounts.js'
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

// Show the change calculated by the parent. Mark large changes for checking.
const CountChange = ({ row, state }) => {
    if (row.entered === null) {
        return '—'
    }
    if (state === 'loading') {
        return i18n.t('Loading...')
    }
    if (state === 'error') {
        return i18n.t('Unavailable')
    }
    if (!row.change || row.change.status === COUNT_STATUS.NO_PREVIOUS) {
        return i18n.t('Nothing to compare')
    }
    return (
        <>
            {row.change.changeText}
            {row.flagged && (
                <div className={classes.resourceChange}>
                    <Tag neutral icon={<IconWarningFilled16 />}>
                        {row.change.status === COUNT_STATUS.DECREASE
                            ? i18n.t('Large decrease')
                            : i18n.t('Large increase')}
                    </Tag>
                </div>
            )}
        </>
    )
}

// Scenario A: compare new, unsaved counts with the last recorded counts.
// Scenario B: compare the last two recorded counts. No new counts were entered.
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
                        width={newCounts ? '22%' : '33%'}
                    >
                        {newCounts
                            ? i18n.t('This count')
                            : i18n.t('Last recorded count')}
                    </DataTableColumnHeader>
                    <DataTableColumnHeader
                        className={classes.columnHeader}
                        width={newCounts ? '22%' : '33%'}
                    >
                        {newCounts
                            ? i18n.t('Previous count')
                            : i18n.t('Earlier count')}
                    </DataTableColumnHeader>
                    {/* Only new counts need the Change column. */}
                    {newCounts && (
                        <DataTableColumnHeader
                            className={classes.columnHeader}
                            width="22%"
                        >
                            {i18n.t('Change')}
                        </DataTableColumnHeader>
                    )}
                </DataTableRow>
            </DataTableHead>
            <DataTableBody>
                {rows.map((row) => {
                    const highlight = row.flagged
                        ? {backgroundColor:'var(--colors-yellow050, #fffaeb)',}
                        : {}
                    return (
                        <DataTableRow key={row.id}>
                            <DataTableCell
                                tag="th"
                                scope="row"
                                staticStyle
                                {...highlight}
                            >
                                {row.label}
                            </DataTableCell>
                            <DataTableCell staticStyle {...highlight}>
                                {/* A shows the new value. B shows the last recorded value and year. */}
                                {newCounts ? (
                                    <>
                                        <strong>
                                            {row.entered ??
                                                i18n.t('Not recorded')}
                                        </strong>
                                        {row.entered !== null && (
                                            <span
                                                className={classes.recordYear}
                                            >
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
                            <DataTableCell staticStyle {...highlight}>
                                <RecordedCount
                                    record={row.previous}
                                    state={historyState}
                                />
                            </DataTableCell>
                            {newCounts && (
                                <DataTableCell staticStyle {...highlight}>
                                    <CountChange
                                        row={row}
                                        state={historyState}
                                    />
                                </DataTableCell>
                            )}
                        </DataTableRow>
                    )
                })}
            </DataTableBody>
        </DataTable>
    </div>
)

export default ResourceCountReviewTable
