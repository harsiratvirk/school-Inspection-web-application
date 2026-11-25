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
import { formatInspectionAnswer } from '../../utils/inspectionReview/formatInspectionAnswer.js'
import classes from './ReviewAnswers.module.css'
import ReviewChangeIndicator from './ReviewChangeIndicator.jsx'

// Show current answers next to previous answers.
const InspectionReviewRow = ({
    row,
    confirmed,
    historyUnavailable,
    showPreviousInspection,
}) => {
    const background = row.needsCheck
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
                {i18n.t(row.label)}
                {row.needsCheck && (
                    <span className={classes.checkLabel}>
                        {confirmed
                            ? i18n.t('Checked')
                            : i18n.t('Check this answer')}
                    </span>
                )}
            </DataTableCell>
            <DataTableCell staticStyle backgroundColor={background}>
                <div className={classes.answerValue}>
                    <strong>
                        {formatInspectionAnswer(row.current, row.type)}
                    </strong>
                    {showPreviousInspection && (
                        <ReviewChangeIndicator
                            current={row.current}
                            previous={row.previous}
                        />
                    )}
                </div>
            </DataTableCell>
            {showPreviousInspection && (
                <DataTableCell muted staticStyle backgroundColor={background}>
                    {historyUnavailable
                        ? i18n.t('Unavailable')
                        : formatInspectionAnswer(row.previous, row.type)}
                </DataTableCell>
            )}
        </DataTableRow>
    )
}

// Render one section with the same columns as the other inspection tables.
const InspectionReviewTable = ({
    group,
    historyState,
    confirmed,
    showPreviousInspection = true,
    previousVisitDate,
}) => {
    const valueWidth = showPreviousInspection ? '33%' : '66%'
    const historyUnavailable = historyState !== 'ready'
    return (
        <section
            key={group.id}
            className={classes.group}
            aria-labelledby={`review-${group.id}`}
        >
            <div className={classes.groupHeader}>
                <h3 id={`review-${group.id}`}>{i18n.t(group.title)}</h3>
            </div>
            <div className={classes.tableScroll}>
                <DataTable layout="fixed">
                    <DataTableHead>
                        <DataTableRow>
                            <DataTableColumnHeader
                                className={classes.columnHeader}
                                width="34%"
                            >
                                {i18n.t('Question')}
                            </DataTableColumnHeader>
                            <DataTableColumnHeader
                                className={classes.columnHeader}
                                width={valueWidth}
                            >
                                {i18n.t('This visit')}
                            </DataTableColumnHeader>
                            {showPreviousInspection && (
                                <DataTableColumnHeader
                                    className={classes.columnHeader}
                                    width={valueWidth}
                                >
                                    {previousVisitDate
                                        ? i18n.t(
                                              'Previous inspection ({{date}})',
                                              { date: previousVisitDate }
                                          )
                                        : i18n.t('Previous inspection')}
                                </DataTableColumnHeader>
                            )}
                        </DataTableRow>
                    </DataTableHead>
                    <DataTableBody>
                        {group.rows.map((row) => (
                            <InspectionReviewRow
                                key={row.id}
                                row={row}
                                confirmed={confirmed}
                                historyUnavailable={historyUnavailable}
                                showPreviousInspection={showPreviousInspection}
                            />
                        ))}
                    </DataTableBody>
                </DataTable>
            </div>
        </section>
    )
}

export default InspectionReviewTable
