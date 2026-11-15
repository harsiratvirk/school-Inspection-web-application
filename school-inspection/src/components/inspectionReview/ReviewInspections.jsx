import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Checkbox,
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableColumnHeader,
    DataTableHead,
    DataTableRow,
    NoticeBox,
} from '@dhis2/ui'
import React, { useState } from 'react'
import classes from './ReviewAnswers.module.css'
import ReviewChangeIndicator from './ReviewChangeIndicator.jsx'

// These examples mirror the sections and answer types in api/fields.js.
// These are just dummy data as of now, will be replaced with real data.
const getExampleGroups = () => [
    {
        id: 'classrooms',
        title: i18n.t('Classrooms'),
        rows: [
            [i18n.t('Number of classrooms'), 6, 6],
            [i18n.t('Clean and secure classrooms'), 5, 4],
        ],
    },
    {
        id: 'water',
        title: i18n.t('Water and sanitation'),
        rows: [
            // The flag is a fixed design example, not a calculated quality rule.
            [i18n.t('Number of toilets'), 2, 10, true],
            [
                i18n.t('Toilet condition'),
                i18n.t('Needs improvement'),
                i18n.t('Not good'),
            ],
            [i18n.t('Clean water'), i18n.t('Yes'), i18n.t('Yes')],
            [i18n.t('Clean water condition'), i18n.t('Good'), i18n.t('Good')],
            [i18n.t('Handwashing facilities'), i18n.t('Yes'), i18n.t('Yes')],
            [
                i18n.t('Handwashing condition'),
                i18n.t('Good'),
                i18n.t('Needs improvement'),
            ],
        ],
    },
    {
        id: 'facilities',
        title: i18n.t('Facilities'),
        rows: [
            [i18n.t('Electricity'), i18n.t('Yes'), i18n.t('Yes')],
            [i18n.t('Electricity condition'), i18n.t('Good'), i18n.t('Good')],
            [i18n.t('Computer lab'), i18n.t('Yes'), i18n.t('No')],
            [i18n.t('Computer lab condition'), i18n.t('Good'), null],
            [i18n.t('Library'), i18n.t('Yes'), i18n.t('Yes')],
            [
                i18n.t('Library condition'),
                i18n.t('Needs improvement'),
                i18n.t('Good'),
            ],
            [i18n.t('Playground'), i18n.t('Yes'), i18n.t('Yes')],
            [i18n.t('Playground condition'), i18n.t('Good'), i18n.t('Good')],
        ],
    },
    {
        id: 'policies',
        title: i18n.t('School policies'),
        rows: [[i18n.t('Anti-bullying policy'), i18n.t('Yes'), i18n.t('Yes')]],
    },
]

const ReviewInspections = () => {
    const [confirmedExample, setConfirmedExample] = useState(false)

    return (
        <div className={classes.groups}>
            {/* Static warning preview; no threshold checks or submission constraints yet. */}
            <NoticeBox
                warning
                title={i18n.t('Example · 1 answer to double-check')}
            >
                <p className={classes.warningText}>
                    {i18n.t(
                        'Number of toilets changed from 10 to 2 since the previous inspection. Check that the number is correct.'
                    )}
                </p>
                <p className={classes.warningText}>
                    {i18n.t(
                        'Please review the highlighted answer and correct it if needed.'
                    )}
                </p>
                <Checkbox
                    name="reviewPreviewQualityConfirmed"
                    checked={confirmedExample}
                    onChange={({ checked }) => setConfirmedExample(checked)}
                    label={i18n.t(
                        'I have checked this value and confirm it is correct.'
                    )}
                />
            </NoticeBox>
            {getExampleGroups().map((group) => (
                <section
                    key={group.id}
                    className={classes.group}
                    aria-labelledby={`review-${group.id}`}
                >
                    <div className={classes.groupHeader}>
                        <h3 id={`review-${group.id}`}>{group.title}</h3>
                        <Button small secondary disabled>
                            {i18n.t('Edit section')}
                        </Button>
                    </div>
                    <div className={classes.tableScroll}>
                        <DataTable>
                            <DataTableHead>
                                <DataTableRow>
                                    <DataTableColumnHeader
                                        className={classes.columnHeader}
                                        width="46%"
                                    >
                                        {i18n.t('Question')}
                                    </DataTableColumnHeader>
                                    <DataTableColumnHeader
                                        className={classes.columnHeader}
                                        width="27%"
                                    >
                                        {i18n.t('This visit')}
                                    </DataTableColumnHeader>
                                    <DataTableColumnHeader
                                        className={classes.columnHeader}
                                        width="27%"
                                    >
                                        {i18n.t('Previous inspection')}
                                    </DataTableColumnHeader>
                                </DataTableRow>
                            </DataTableHead>
                            <DataTableBody>
                                {group.rows.map(
                                    ([
                                        question,
                                        current,
                                        previous,
                                        needsCheck,
                                    ]) => (
                                        <DataTableRow key={question}>
                                            <DataTableCell
                                                tag="th"
                                                scope="row"
                                                staticStyle
                                                backgroundColor={
                                                    needsCheck
                                                        ? 'var(--colors-yellow050, #fff8e1)'
                                                        : undefined
                                                }
                                            >
                                                {question}
                                                {needsCheck && (
                                                    <span
                                                        className={
                                                            classes.checkLabel
                                                        }
                                                    >
                                                        {i18n.t(
                                                            'To double-check'
                                                        )}
                                                    </span>
                                                )}
                                            </DataTableCell>
                                            <DataTableCell
                                                staticStyle
                                                backgroundColor={
                                                    needsCheck
                                                        ? 'var(--colors-yellow050, #fff8e1)'
                                                        : undefined
                                                }
                                            >
                                                <div
                                                    className={
                                                        classes.answerValue
                                                    }
                                                >
                                                    <strong>{current}</strong>
                                                    <ReviewChangeIndicator
                                                        current={current}
                                                        previous={previous}
                                                    />
                                                </div>
                                            </DataTableCell>
                                            <DataTableCell
                                                muted
                                                staticStyle
                                                backgroundColor={
                                                    needsCheck
                                                        ? 'var(--colors-yellow050, #fff8e1)'
                                                        : undefined
                                                }
                                            >
                                                {previous ??
                                                    i18n.t('Not recorded')}
                                            </DataTableCell>
                                        </DataTableRow>
                                    )
                                )}
                            </DataTableBody>
                        </DataTable>
                    </div>
                </section>
            ))}
        </div>
    )
}

export default ReviewInspections
