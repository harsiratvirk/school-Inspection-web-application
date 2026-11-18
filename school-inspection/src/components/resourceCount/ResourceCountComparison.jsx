import i18n from '@dhis2/d2-i18n'
import {
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableColumnHeader,
    DataTableHead,
    DataTableRow,
    IconWarningFilled16,
    NoticeBox,
    Tag,
} from '@dhis2/ui'
import PropTypes from 'prop-types'
import React from 'react'
import classes from './ResourceCount.module.css'
import {
    COUNT_STATUS,
    compareResourceCounts,
} from '@/utils/compareResourceCounts'
import {
    getResourceGroups,
    LARGE_DECREASE_PERCENT,
    LARGE_INCREASE_PERCENT,
} from '@/utils/resourceCountConfig'

// Text and an icon are used, so status does not depend on colour alone
const StatusLabel = ({ status }) => {
    switch (status) {
        case COUNT_STATUS.DECREASE:
            return (
                <Tag negative icon={<IconWarningFilled16 />}>
                    {i18n.t('Large decrease')}
                </Tag>
            )
        case COUNT_STATUS.INCREASE:
            return (
                <Tag neutral icon={<IconWarningFilled16 />}>
                    {i18n.t('Large increase, check the count')}
                </Tag>
            )
        case COUNT_STATUS.NO_PREVIOUS:
            return <Tag neutral>{i18n.t('Nothing to compare')}</Tag>
        default:
            return <span className={classes.ok}>{i18n.t('OK')}</span>
    }
}

StatusLabel.propTypes = { status: PropTypes.string.isRequired }

const NumberWithYear = ({ value, year }) =>
    value === null || value === undefined ? (
        '\u2013'
    ) : (
        <>
            {value} <span className={classes.year}>({year})</span>
        </>
    )

NumberWithYear.propTypes = {
    value: PropTypes.number,
    year: PropTypes.number.isRequired,
}

const CHANGE_CLASS = {
    [COUNT_STATUS.DECREASE]: classes.largeDecrease,
    [COUNT_STATUS.INCREASE]: classes.largeIncrease,
}

// Scenario B: read-only comparison of this year's count with the previous year.
// counts: { [resourceId]: [previousYearValue, currentYearValue] }
// Changed: previousYear is the year of the last count, not always year - 1 (issue #35)
const ResourceCountComparison = ({ counts, year, previousYear }) => {
    const groups = getResourceGroups().map((group) => ({
        ...group,
        rows: group.resources.map((resource) => {
            const [previous, latest] = counts[resource.id] ?? [null, null]
            return {
                ...resource,
                previous,
                latest,
                ...compareResourceCounts(previous, latest),
            }
        }),
    }))

    const rows = groups.flatMap((group) => group.rows)
    const flagged = rows.filter(
        (row) =>
            row.status === COUNT_STATUS.DECREASE ||
            row.status === COUNT_STATUS.INCREASE
    ).length
    const compared = rows.filter(
        (row) => row.status !== COUNT_STATUS.NO_PREVIOUS
    ).length

    return (
        <div className={classes.content}>
            <NoticeBox
                warning={flagged > 0}
                valid={flagged === 0}
                title={
                    flagged > 0
                        ? i18n.t(
                              '{{flagged}} of {{compared}} resources changed a lot',
                              { flagged, compared }
                          )
                        : i18n.t('No large changes')
                }
            >
                {i18n.t(
                    'A decrease of {{decrease}}% or an increase of {{increase}}% or more is marked as large.',
                    {
                        decrease: LARGE_DECREASE_PERCENT,
                        increase: LARGE_INCREASE_PERCENT,
                    }
                )}
            </NoticeBox>

            <div className={classes.tableCard}>
                <DataTable>
                    <DataTableHead>
                        <DataTableRow>
                            <DataTableColumnHeader width="28%">
                                {i18n.t('Resource')}
                            </DataTableColumnHeader>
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
                                <DataTableRow>
                                    <DataTableCell
                                        colSpan="5"
                                        backgroundColor="var(--colors-grey100)"
                                    >
                                        <span className={classes.groupLabel}>
                                            {group.label}
                                        </span>
                                    </DataTableCell>
                                </DataTableRow>
                                {group.rows.map((row) => {
                                    const decrease =
                                        row.status === COUNT_STATUS.DECREASE
                                    const increase =
                                        row.status === COUNT_STATUS.INCREASE
                                    return (
                                        <DataTableRow key={row.id}>
                                            <DataTableCell
                                                error={decrease}
                                                warning={increase}
                                            >
                                                {row.label}
                                            </DataTableCell>
                                            <DataTableCell
                                                align="right"
                                                error={decrease}
                                                warning={increase}
                                            >
                                                {/* Changed: show the year of the last count (issue #35) */}
                                                <NumberWithYear
                                                    value={row.previous}
                                                    year={previousYear ?? year - 1}
                                                />
                                            </DataTableCell>
                                            <DataTableCell
                                                align="right"
                                                error={decrease}
                                                warning={increase}
                                            >
                                                <NumberWithYear
                                                    value={row.latest}
                                                    year={year}
                                                />
                                            </DataTableCell>
                                            <DataTableCell
                                                align="right"
                                                error={decrease}
                                                warning={increase}
                                            >
                                                <span
                                                    className={
                                                        CHANGE_CLASS[row.status]
                                                    }
                                                >
                                                    {row.changeText}
                                                </span>
                                            </DataTableCell>
                                            <DataTableCell
                                                error={decrease}
                                                warning={increase}
                                            >
                                                <StatusLabel
                                                    status={row.status}
                                                />
                                            </DataTableCell>
                                        </DataTableRow>
                                    )
                                })}
                            </React.Fragment>
                        ))}
                    </DataTableBody>
                </DataTable>
            </div>
        </div>
    )
}

ResourceCountComparison.propTypes = {
    counts: PropTypes.objectOf(PropTypes.arrayOf(PropTypes.number)).isRequired,
    year: PropTypes.number.isRequired,
    // Added: year of the last count, null when there is none (issue #35)
    previousYear: PropTypes.number,
}

export default ResourceCountComparison
