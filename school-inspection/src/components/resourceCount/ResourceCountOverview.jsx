// Show recorded counts in the table and charts using the same prepared values.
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
    Tab,
    TabBar,
    Tag,
} from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import {
    LARGE_DECREASE_PERCENT,
    LARGE_INCREASE_PERCENT,
} from '../../utils/resourceCount/resourceCountConfig.js'
import {
    getResourceOverview,
    RESOURCE_OVERVIEW_STATUS as STATUS,
} from '../../utils/resourceCount/resourceCountOverview.js'
import ResourceCountChart from './ResourceCountChart.jsx'
import classes from './ResourceCountOverview.module.css'

// Status uses both text and an icon, so it does not depend on color alone (issue #13)
const StatusLabel = ({ status }) => {
    switch (status) {
        // A decrease affects learners, so it is shown as negative (issue #13)
        case STATUS.DECREASE:
            return (
                <Tag negative icon={<IconWarningFilled16 />}>
                    {i18n.t('Large decrease')}
                </Tag>
            )
        // An increase may be a counting error, so it is shown as something to check (issue #13)
        case STATUS.INCREASE:
            return (
                <Tag neutral>{i18n.t('Large increase, check the count')}</Tag>
            )
        case STATUS.ONE_RECORD:
            return <Tag neutral>{i18n.t('No earlier count')}</Tag>
        case STATUS.NO_DATA:
            return <Tag neutral>{i18n.t('Not recorded')}</Tag>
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
            {record.value} <span className={classes.year}>({record.year})</span>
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

// Read-only results receive records, never fetch or save data themselves.
const ResourceCountOverview = ({
    records,
    isDemo,
    dataValues,
    comparisonRef,
}) => {
    const [view, setView] = useState('table')
    const { groups, flaggedCount, comparedCount, hasData, resourceCounts } =
        getResourceOverview(records)
    const summaryTitle = () => {
        if (!hasData) {
            return i18n.t('No earlier counts found for this school.')
        }
        if (comparedCount === 0) {
            return i18n.t('Nothing to compare yet')
        }
        return flaggedCount > 0
            ? i18n.t('{{flagged}} resources have large changes', {
                  flagged: flaggedCount,
              })
            : i18n.t('No large changes in the comparable counts')
    }

    return (
        <section
            className={classes.comparison}
            aria-labelledby="resource-comparison-heading"
        >
            <h2
                id="resource-comparison-heading"
                className={classes.sectionHeading}
            >
                {i18n.t('Resource comparison')}
            </h2>
            {/* Example schools are clearly marked, so made-up numbers are not taken as real (issue #13) */}
            {isDemo && (
                <NoticeBox title={i18n.t('Example data')}>
                    {i18n.t(
                        'These numbers are made up to show how the page works. They are not stored in DHIS2.'
                    )}
                </NoticeBox>
            )}

            {/* All views use the same counts. The table is shown first after saving. */}
            <TabBar>
                <Tab
                    selected={view === 'table'}
                    onClick={() => setView('table')}
                >
                    {i18n.t('Table')}
                </Tab>
                <Tab
                    selected={view === 'comparison'}
                    onClick={() => setView('comparison')}
                >
                    {i18n.t('Comparison chart')}
                </Tab>
                <Tab
                    selected={view === 'trend'}
                    onClick={() => setView('trend')}
                >
                    {i18n.t('Progress over time')}
                </Tab>
            </TabBar>

            {/* Large-change markers are shown in the table only. */}
            {view === 'table' && (
                <NoticeBox
                    warning={flaggedCount > 0}
                    valid={comparedCount > 0 && flaggedCount === 0}
                    title={summaryTitle()}
                >
                    {/* Example schools do not say the numbers come from the census (issue #13) */}
                    {isDemo
                        ? i18n.t(
                              'A decrease of {{decrease}}% or an increase of {{increase}}% or more is marked as large.',
                              {
                                  decrease: LARGE_DECREASE_PERCENT,
                                  increase: LARGE_INCREASE_PERCENT,
                              }
                          )
                        : i18n.t(
                              'Annual resource counts saved in DHIS2. A decrease of {{decrease}}% or an increase of {{increase}}% or more is marked as large.',
                              {
                                  decrease: LARGE_DECREASE_PERCENT,
                                  increase: LARGE_INCREASE_PERCENT,
                              }
                          )}
                </NoticeBox>
            )}

            {/* Comparison table in a white card, like the dashboard cards (issue #13) */}
            {view === 'table' ? (
                <div
                    ref={comparisonRef}
                    tabIndex={-1}
                    aria-label={i18n.t('Resource count comparison')}
                    className={classes.tableCard}
                >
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
                                    {i18n.t('Earlier count')}
                                </DataTableColumnHeader>
                                <DataTableColumnHeader
                                    width="16%"
                                    className={classes.numberHeader}
                                >
                                    {i18n.t('Last recorded count')}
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
                                            backgroundColor="var(--colors-grey300)"
                                        >
                                            <span
                                                className={classes.groupLabel}
                                            >
                                                {group.label}
                                            </span>
                                        </DataTableCell>
                                    </DataTableRow>
                                    {group.rows.map((row) => (
                                        <DataTableRow key={row.id}>
                                            <DataTableCell>
                                                <span
                                                    className={
                                                        classes.resourceLabel
                                                    }
                                                >
                                                    {row.label}
                                                </span>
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
                                                    record={row.record?.latest}
                                                />
                                            </DataTableCell>
                                            <DataTableCell align="right">
                                                {/* Only a decrease is highlighted, as it affects learners (issue #13) */}
                                                <span
                                                    className={
                                                        row.status ===
                                                        STATUS.DECREASE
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
            ) : (
                <ResourceCountChart
                    view={view}
                    resourceCounts={resourceCounts}
                    dataValues={dataValues}
                />
            )}
        </section>
    )
}

export default ResourceCountOverview
