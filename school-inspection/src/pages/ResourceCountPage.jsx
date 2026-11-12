import i18n from '@dhis2/d2-i18n'
// DHIS2 components for the overview table and summary (issue #13)
import {
    CircularLoader,
    CssVariables,
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableColumnHeader,
    DataTableHead,
    DataTableRow,
    IconWarningFilled16,
    NoticeBox,
    SingleSelectField,
    SingleSelectOption,
    Tag,
} from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import { useLocation } from 'react-router'
// Fetches schools and earlier numbers from DHIS2 (issue #13)
import useResourceCensus from '@/hooks/useResourceCensus'
// Resource list and threshold for large changes (issue #13)
import { getResourceGroups, LARGE_CHANGE_PERCENT } from './resourceCountConfig'
import classes from './ResourceCountPage.module.css'

// Additional requirement 2: read-only overview of earlier numbers (issue #13)
// New counts are registered in a separate form, not on this page.
// TODO: add counts from school visits when the form stores them (issue #13)

// The possible results of a comparison (issue #13)
const STATUS = {
    OK: 'ok',
    CHECK: 'check',
    ONE_RECORD: 'oneRecord',
    NO_DATA: 'noData',
}

// Adds + or a minus sign to a number (issue #13)
const signed = (number) => {
    if (number > 0) {
        return `+${number}`
    }
    // A true minus sign is easier to read than a hyphen
    return number < 0 ? `\u2212${Math.abs(number)}` : '0'
}

// Compares the two latest numbers for a resource (issue #13)
const compare = (record) => {
    if (!record) {
        return { status: STATUS.NO_DATA, changeText: '\u2013' }
    }
    if (!record.previous) {
        return { status: STATUS.ONE_RECORD, changeText: '\u2013' }
    }

    const earlier = record.previous.value
    const difference = record.latest.value - earlier

    if (difference === 0) {
        return { status: STATUS.OK, changeText: i18n.t('No change') }
    }

    // It is not possible to calculate a percentage from 0
    if (earlier === 0) {
        return { status: STATUS.CHECK, changeText: signed(difference) }
    }

    const percent = Math.round((difference / earlier) * 100)

    return {
        status:
            Math.abs(percent) >= LARGE_CHANGE_PERCENT
                ? STATUS.CHECK
                : STATUS.OK,
        changeText: `${signed(percent)}% (${signed(difference)})`,
    }
}

// Status uses both text and an icon, so it does not depend on color alone (issue #13)
const StatusLabel = ({ status }) => {
    switch (status) {
        case STATUS.CHECK:
            return (
                <Tag negative icon={<IconWarningFilled16 />}>
                    {i18n.t('Large change')}
                </Tag>
            )
        case STATUS.ONE_RECORD:
            return <Tag neutral>{i18n.t('Nothing to compare')}</Tag>
        case STATUS.NO_DATA:
            return <Tag neutral>{i18n.t('No data')}</Tag>
        default:
            return <span className={classes.ok}>{i18n.t('OK')}</span>
    }
}

StatusLabel.propTypes = {
    status: PropTypes.string.isRequired,
}

// A number with its year. A missing number is not shown as 0 (issue #13)
const NumberWithYear = ({ record }) =>
    record ? (
        <>
            {record.value}{' '}
            <span className={classes.year}>({record.year})</span>
        </>
    ) : (
        '\u2013'
    )

NumberWithYear.propTypes = {
    record: PropTypes.shape({
        value: PropTypes.number,
        year: PropTypes.string,
    }),
}

// Replaces the placeholder page from issue #2 (issue #13)
const ResourceCountPage = () => {
    // A school sent from the previous page is selected automatically (issue #13)
    const schoolFromFlow = useLocation().state?.school?.id
    const [schoolId, setSchoolId] = useState(schoolFromFlow)

    const {
        schools,
        schoolsLoading,
        schoolsError,
        censusByUid,
        censusLoading,
        censusError,
        // True when an example school is selected (issue #13)
        isDemo,
    } = useResourceCensus(schoolId)

    // Combines the resource list with the numbers for the school (issue #13)
    const groups = getResourceGroups().map((group) => ({
        ...group,
        rows: group.resources.map((resource) => {
            const record = censusByUid[resource.censusUid]
            return { ...resource, record, ...compare(record) }
        }),
    }))

    // Numbers for the summary at the top of the page (issue #13)
    const allRows = groups.flatMap((group) => group.rows)
    const flaggedCount = allRows.filter(
        (row) => row.status === STATUS.CHECK
    ).length
    const comparedCount = allRows.filter((row) => row.record?.previous).length
    const hasData = allRows.some((row) => row.record)

    const summaryTitle = () => {
        if (!hasData) {
            return i18n.t('No earlier numbers for this school')
        }
        if (comparedCount === 0) {
            return i18n.t('Nothing to compare yet')
        }
        return flaggedCount > 0
            ? i18n.t('{{flagged}} of {{compared}} resources changed a lot', {
                  flagged: flaggedCount,
                  compared: comparedCount,
              })
            : i18n.t('No large changes')
    }

    return (
        <div className={classes.page}>
            {/* Makes DHIS2 colors and spacers available as CSS variables (issue #13) */}
            <CssVariables colors spacers theme />

            <header className={classes.header}>
                <h1 className={classes.heading}>{i18n.t('Resource count')}</h1>
                <p className={classes.subtitle}>
                    {i18n.t(
                        'See how the resources at a school have changed since the last time they were recorded.'
                    )}
                </p>
            </header>

            {schoolsError && (
                <NoticeBox error title={i18n.t('Could not load the schools')}>
                    {i18n.t('Check your connection and reload the page.')}
                </NoticeBox>
            )}

            {/* School select, with search as the list is long (issue #13) */}
            <div className={classes.school}>
                <SingleSelectField
                    label={i18n.t('School')}
                    filterable
                    noMatchText={i18n.t('No schools found')}
                    placeholder={i18n.t('Choose a school')}
                    loading={schoolsLoading}
                    // The select cannot show a school that is not in the list yet
                    selected={schools.length > 0 ? schoolId : undefined}
                    onChange={({ selected }) => setSchoolId(selected)}
                >
                    {schools.map(({ id, displayName }) => (
                        <SingleSelectOption
                            key={id}
                            value={id}
                            label={displayName}
                        />
                    ))}
                </SingleSelectField>
            </div>

            {schoolId && censusLoading && (
                <CircularLoader
                    small
                    aria-label={i18n.t('Loading resource numbers')}
                />
            )}

            {schoolId && !censusLoading && censusError && (
                <NoticeBox
                    error
                    title={i18n.t('Could not load the resource numbers')}
                >
                    {i18n.t('Check your connection and try again.')}
                </NoticeBox>
            )}

            {schoolId && !censusLoading && !censusError && (
                <>
                    {/* Example schools are clearly marked, so made-up numbers are not taken as real (issue #13) */}
                    {isDemo && (
                        <NoticeBox title={i18n.t('Example data')}>
                            {i18n.t(
                                'These numbers are made up to show how the page works. They are not stored in DHIS2.'
                            )}
                        </NoticeBox>
                    )}

                    {/* Summary of the comparison (issue #13) */}
                    <NoticeBox
                        warning={flaggedCount > 0}
                        valid={comparedCount > 0 && flaggedCount === 0}
                        title={summaryTitle()}
                    >
                        {/* Example schools do not say the numbers come from the census (issue #13) */}
                        {isDemo
                            ? i18n.t(
                                  'A change of {{percent}}% or more is marked as large.',
                                  { percent: LARGE_CHANGE_PERCENT }
                              )
                            : i18n.t(
                                  'Numbers from the yearly school census. A change of {{percent}}% or more is marked as large.',
                                  { percent: LARGE_CHANGE_PERCENT }
                              )}
                    </NoticeBox>

                    {/* Comparison table in a white card, like the dashboard cards (issue #13) */}
                    <div className={classes.tableCard}>
                        <DataTable>
                            <DataTableHead>
                                <DataTableRow>
                                    <DataTableColumnHeader width="28%">
                                        {i18n.t('Resource')}
                                    </DataTableColumnHeader>
                                    {/* The align prop does not move the header text, so CSS is used (issue #13) */}
                                    <DataTableColumnHeader
                                        width="16%"
                                        className={classes.numberHeader}
                                    >
                                        {i18n.t('Previous')}
                                    </DataTableColumnHeader>
                                    <DataTableColumnHeader
                                        width="16%"
                                        className={classes.numberHeader}
                                    >
                                        {i18n.t('Latest')}
                                    </DataTableColumnHeader>
                                    <DataTableColumnHeader
                                        width="16%"
                                        className={classes.numberHeader}
                                    >
                                        {i18n.t('Change')}
                                    </DataTableColumnHeader>
                                    <DataTableColumnHeader width="24%">
                                        {i18n.t('Status')}
                                    </DataTableColumnHeader>
                                </DataTableRow>
                            </DataTableHead>
                            <DataTableBody>
                                {groups.map((group) => (
                                    <React.Fragment key={group.id}>
                                        {/* Group heading, for example "Furniture" (issue #13) */}
                                        <DataTableRow>
                                            <DataTableCell
                                                colSpan="5"
                                                backgroundColor="var(--colors-grey100)"
                                            >
                                                <span
                                                    className={
                                                        classes.groupLabel
                                                    }
                                                >
                                                    {group.label}
                                                </span>
                                            </DataTableCell>
                                        </DataTableRow>
                                        {group.rows.map((row) => (
                                            <DataTableRow key={row.id}>
                                                <DataTableCell>
                                                    {row.label}
                                                </DataTableCell>
                                                <DataTableCell align="right">
                                                    <NumberWithYear
                                                        record={
                                                            row.record?.previous
                                                        }
                                                    />
                                                </DataTableCell>
                                                <DataTableCell align="right">
                                                    <NumberWithYear
                                                        record={
                                                            row.record?.latest
                                                        }
                                                    />
                                                </DataTableCell>
                                                <DataTableCell align="right">
                                                    <span
                                                        className={
                                                            row.status ===
                                                            STATUS.CHECK
                                                                ? classes.largeChange
                                                                : undefined
                                                        }
                                                    >
                                                        {row.changeText}
                                                    </span>
                                                </DataTableCell>
                                                <DataTableCell>
                                                    <StatusLabel
                                                        status={row.status}
                                                    />
                                                </DataTableCell>
                                            </DataTableRow>
                                        ))}
                                    </React.Fragment>
                                ))}
                            </DataTableBody>
                        </DataTable>
                    </div>
                </>
            )}
        </div>
    )
}

export default ResourceCountPage