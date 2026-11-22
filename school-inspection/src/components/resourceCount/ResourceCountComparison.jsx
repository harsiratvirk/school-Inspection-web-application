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

const NumberWithYear = ({ value, year, missingLabel = '\u2013' }) =>
    value === null || value === undefined ? (
        missingLabel
    ) : (
        <>
            {value} <span className={classes.year}>({year})</span>
        </>
    )

NumberWithYear.propTypes = {
    value: PropTypes.number,
    missingLabel: PropTypes.string,
    year: PropTypes.number.isRequired,
}

const CHANGE_CLASS = {
    [COUNT_STATUS.DECREASE]: classes.largeDecrease,
    [COUNT_STATUS.INCREASE]: classes.largeIncrease,
}

// Scenario B: read-only comparison of this year's count with the previous year.
// counts: { [resourceId]: [previousYearValue, currentYearValue] }
// Changed: previousYear is the year of the last count, not always year - 1 (issue #35)
const ResourceCountComparison = ({
    counts,
    year,
    previousYear,
    previousYears,
    resourceIds,
    latestLabel = i18n.t('Latest'),
    missingLabel,
}) => {
    const groups = getResourceGroups().map((group) => ({
        ...group,
        rows: group.resources
            .filter(
                (resource) => !resourceIds || resourceIds.includes(resource.id)
            )
            .map((resource) => {
                const [previous, latest] = counts[resource.id] ?? [null, null]
                return {
                    ...resource,
                    previous,
                    latest,
                    ...compareResourceCounts(previous, latest),
                }
            }),
    }))

    const visibleGroups = groups.filter((group) => group.rows.length > 0)
    const rows = visibleGroups.flatMap((group) => group.rows)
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
                            <DataTableColumnHeader width="20%">
                                {i18n.t('Resource')}
                            </DataTableColumnHeader>
                            <DataTableColumnHeader
                                width="18%"
                                className={classes.numberHeader}
                            >
                                {i18n.t('Previous')}
                            </DataTableColumnHeader>
                            <DataTableColumnHeader
                                width="18%"
                                className={classes.numberHeader}
                            >
                                {latestLabel}
                            </DataTableColumnHeader>
                            <DataTableColumnHeader
                                width="18%"
                                className={classes.numberHeader}
                            >
                                {i18n.t('Change')}
                            </DataTableColumnHeader>
                            <DataTableColumnHeader width="26%">
                                {i18n.t('Status')}
                            </DataTableColumnHeader>
                        </DataTableRow>
                    </DataTableHead>
                    <DataTableBody>
                        {visibleGroups.map((group) => (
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
                                                className={
                                                    increase
                                                        ? classes.increaseCell
                                                        : undefined
                                                }
                                            >
                                                {row.label}
                                            </DataTableCell>
                                            <DataTableCell
                                                align="right"
                                                error={decrease}
                                                className={
                                                    increase
                                                        ? classes.increaseCell
                                                        : undefined
                                                }
                                            >
                                                {/* Changed: show the year of the last count (issue #35) */}
                                                <NumberWithYear
                                                    value={row.previous}
                                                    missingLabel={missingLabel}
                                                    year={
                                                        previousYears?.[
                                                            row.id
                                                        ] ??
                                                        previousYear ??
                                                        year - 1
                                                    }
                                                />
                                            </DataTableCell>
                                            <DataTableCell
                                                align="right"
                                                error={decrease}
                                                className={
                                                    increase
                                                        ? classes.increaseCell
                                                        : undefined
                                                }
                                            >
                                                <NumberWithYear
                                                    value={row.latest}
                                                    year={year}
                                                />
                                            </DataTableCell>
                                            <DataTableCell
                                                align="right"
                                                error={decrease}
                                                className={
                                                    increase
                                                        ? classes.increaseCell
                                                        : undefined
                                                }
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
                                                className={
                                                    increase
                                                        ? classes.increaseCell
                                                        : undefined
                                                }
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
    previousYears: PropTypes.objectOf(PropTypes.number),
    resourceIds: PropTypes.arrayOf(PropTypes.string),
    latestLabel: PropTypes.string,
    missingLabel: PropTypes.string,
}

export default ResourceCountComparison
