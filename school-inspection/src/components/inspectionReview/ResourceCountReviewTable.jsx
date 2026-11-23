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
import {
    COUNT_STATUS,
    compareResourceCounts,
} from '../../utils/resourceCount/compareResourceCounts.js'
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

// Compare the two counts shown in the row, as a percentage and an absolute number.
// A large change is highlighted, like the large changes in the inspection answers.
const getChange = (row, newCounts) => {
    const toNumber = (value) =>
        value === null || value === undefined || value === ''
            ? NaN
            : Number(value)
    const current = toNumber(newCounts ? row.entered : row.latest?.value)
    const previous = toNumber(row.previous?.value)
    if (!Number.isFinite(current) || !Number.isFinite(previous)) {
        return null
    }
    const change = compareResourceCounts(previous, current)
    return {
        ...change,
        large:
            change.status === COUNT_STATUS.DECREASE ||
            change.status === COUNT_STATUS.INCREASE,
    }
}

// Scenario A: show new counts next to the last recorded counts.
// Scenario B: show the last two recorded counts. No new counts were entered.
// latestOnly: show only the last recorded count, without comparing it.
const ResourceCountReviewTable = ({
    rows,
    newCounts,
    historyState,
    year,
    confirmed = false,
    latestOnly = false,
}) => (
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
                        width={latestOnly ? '50%' : '28%'}
                    >
                        {i18n.t('Resource')}
                    </DataTableColumnHeader>
                    <DataTableColumnHeader
                        className={classes.columnHeader}
                        width={latestOnly ? '50%' : '24%'}
                    >
                        {newCounts
                            ? i18n.t('This count')
                            : i18n.t('Last recorded count')}
                    </DataTableColumnHeader>
                    {!latestOnly && (
                        <>
                            <DataTableColumnHeader
                                className={classes.columnHeader}
                                width="24%"
                            >
                                {newCounts
                                    ? i18n.t('Previous count')
                                    : i18n.t('Earlier count')}
                            </DataTableColumnHeader>
                            <DataTableColumnHeader
                                className={classes.columnHeader}
                                width="24%"
                            >
                                {i18n.t('Change')}
                            </DataTableColumnHeader>
                        </>
                    )}
                </DataTableRow>
            </DataTableHead>
            <DataTableBody>
                {rows.map((row) => {
                    const change = latestOnly ? null : getChange(row, newCounts)
                    const background = change?.large
                        ? confirmed
                            ? 'var(--colors-green050, #f4fbf3)'
                            : 'var(--colors-yellow050, #fff8e1)'
                        : undefined
                    return (
                        <DataTableRow key={row.id}>
                            <DataTableCell
                                tag="th"
                                scope="row"
                                staticStyle
                                backgroundColor={background}
                            >
                                {row.label}
                                {change?.large && (
                                    <span className={classes.checkLabel}>
                                        {confirmed
                                            ? i18n.t('Checked')
                                            : i18n.t('Check this answer')}
                                    </span>
                                )}
                            </DataTableCell>
                            <DataTableCell
                                staticStyle
                                backgroundColor={background}
                            >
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
                            {!latestOnly && (
                                <>
                                    {/* A uses the last recorded count. B uses the older count. */}
                                    <DataTableCell
                                        staticStyle
                                        backgroundColor={background}
                                    >
                                        <RecordedCount
                                            record={row.previous}
                                            state={historyState}
                                        />
                                    </DataTableCell>
                                    <DataTableCell
                                        staticStyle
                                        backgroundColor={background}
                                    >
                                        {change ? (
                                            <strong>{change.changeText}</strong>
                                        ) : (
                                            '\u2013'
                                        )}
                                    </DataTableCell>
                                </>
                            )}
                        </DataTableRow>
                    )
                })}
            </DataTableBody>
        </DataTable>
    </div>
)

export default ResourceCountReviewTable
