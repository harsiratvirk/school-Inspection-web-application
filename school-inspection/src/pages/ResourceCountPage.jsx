import i18n from '@dhis2/d2-i18n'
// DHIS2 components for the overview table and summary (issue #13)
import {
    CircularLoader,
    Card,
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
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import BackToDashboard from '../components/navigation/BackToDashboard.jsx'
import PageTitle from '../components/pageTitle/PageTitle.jsx'
import ResourceCountChart from '../components/resourceCount/ResourceCountChart.jsx'
import ResourceCountRegistration from '../components/resourceCount/ResourceCountRegistration.jsx'
import { toResourceCounts } from '../utils/analytics/resourceCounts.js'
// Resource list and thresholds for large changes (issue #13)
import {
    getResourceGroups,
    LARGE_DECREASE_PERCENT,
    LARGE_INCREASE_PERCENT,
} from '../utils/resourceCountConfig'
import classes from './ResourceCountPage.module.css'
// Fetches schools and earlier numbers from DHIS2 (issue #13)
import useResourceCensus from '@/hooks/useResourceCensus'

// Additional requirement 2: read-only overview of earlier numbers (issue #13)
// The same capture form can be opened here without starting an inspection.

// The possible results of a comparison (issue #13)
const STATUS = {
    OK: 'ok',
    DECREASE: 'decrease',
    INCREASE: 'increase',
    ONE_RECORD: 'oneRecord',
    NO_DATA: 'noData',
}

// Statuses that should be looked at by the inspector (issue #13)
const FLAGGED = [STATUS.DECREASE, STATUS.INCREASE]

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

    // It is not possible to calculate a percentage from 0, so going from 0 is always checked
    if (earlier === 0) {
        return { status: STATUS.INCREASE, changeText: signed(difference) }
    }

    const percent = Math.round((difference / earlier) * 100)

    // A decrease and an increase use different thresholds (issue #13)
    let status = STATUS.OK
    if (percent <= -LARGE_DECREASE_PERCENT) {
        status = STATUS.DECREASE
    } else if (percent >= LARGE_INCREASE_PERCENT) {
        status = STATUS.INCREASE
    }

    return {
        status,
        changeText: `${signed(percent)}% (${signed(difference)})`,
    }
}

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

// Replaces the placeholder page from issue #2 (issue #13)
const ResourceCountPage = () => {
    // A school sent from the previous page is selected automatically (issue #13)
    const schoolFromFlow = useLocation().state?.school?.id
    const [schoolId, setSchoolId] = useState(schoolFromFlow)
    const [registering, setRegistering] = useState(false)
    const comparisonRef = useRef(null)
    const focusComparison = useRef(false)

    const {
        schools,
        schoolsLoading,
        schoolsError,
        censusByUid,
        censusLoading,
        censusError,
        dataValues,
        historyDataValues,
        refresh,
        // True when an example school is selected (issue #13)
        isDemo,
    } = useResourceCensus(schoolId)
    const selectedSchool = schools.find(({ id }) => id === schoolId)

    // Wait for refreshed counts before moving the user to the comparison table.
    useEffect(() => {
        if (
            focusComparison.current &&
            !registering &&
            !censusLoading &&
            !censusError &&
            comparisonRef.current
        ) {
            focusComparison.current = false
            comparisonRef.current.scrollIntoView?.({ block: 'start' })
            comparisonRef.current.focus({ preventScroll: true })
        }
    }, [registering, censusLoading, censusError, schoolId])

    // District filter for the school list (issue #13)
    const [districtId, setDistrictId] = useState('')

    // Districts are taken from the schools' parents, so no extra request is needed (issue #13)
    const districts = useMemo(() => {
        const byId = new Map()
        schools.forEach(({ parent }) => {
            if (parent && !byId.has(parent.id)) {
                byId.set(parent.id, parent)
            }
        })
        return [...byId.values()].sort((a, b) =>
            a.displayName.localeCompare(b.displayName)
        )
    }, [schools])

    // Only schools in the selected district are shown, or all if none is selected (issue #13)
    const visibleSchools = useMemo(
        () =>
            districtId
                ? schools.filter(({ parent }) => parent?.id === districtId)
                : schools,
        [schools, districtId]
    )

    // Clears the selected school if it is not in the new district (issue #13)
    const handleDistrictChange = (selected) => {
        const newDistrict = selected || ''
        setDistrictId(newDistrict)
        const stillVisible = schools.some(
            ({ id, parent }) =>
                id === schoolId && (!newDistrict || parent?.id === newDistrict)
        )
        if (!stillVisible) {
            setSchoolId(undefined)
        }
    }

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
    const resourceCounts = toResourceCounts({
        records: censusByUid,
        resources: allRows,
    })
    const flaggedCount = allRows.filter((row) =>
        FLAGGED.includes(row.status)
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

            <div>
                <BackToDashboard />
                <header className={classes.header}>
                    <PageTitle className={classes.heading}>
                        {i18n.t('Resource count')}
                    </PageTitle>
                    <p className={classes.subtitle}>
                        {i18n.t(
                            'Register or update resource counts for a school, and compare with previous data.'
                        )}
                    </p>
                </header>
            </div>

            <Card className={classes.card}>
                {schoolsError && (
                    <NoticeBox
                        error
                        title={i18n.t('Could not load the schools')}
                    >
                        {i18n.t('Check your connection and reload the page.')}
                    </NoticeBox>
                )}

                <div className={classes.filters}>
                    {/* District filter, optional (issue #13) */}
                    <div className={classes.school}>
                        <SingleSelectField
                            label={i18n.t('District')}
                            disabled={registering}
                            placeholder={i18n.t('All districts')}
                            helpText={i18n.t(
                                'Choose a district to only show schools within it'
                            )}
                            clearable
                            loading={schoolsLoading}
                            selected={
                                districts.length > 0 ? districtId : undefined
                            }
                            onChange={({ selected }) =>
                                handleDistrictChange(selected)
                            }
                        >
                            {districts.map(({ id, displayName }) => (
                                <SingleSelectOption
                                    key={id}
                                    value={id}
                                    label={displayName}
                                />
                            ))}
                        </SingleSelectField>
                    </div>

                    {/* School select, with search as the list is long (issue #13) */}
                    <div className={classes.school}>
                        <SingleSelectField
                            label={i18n.t('School')}
                            disabled={registering}
                            filterable
                            noMatchText={i18n.t('No schools found')}
                            placeholder={i18n.t(
                                'Search for or choose a school'
                            )}
                            helpText={
                                districtId
                                    ? i18n.t(
                                          'Showing schools in the selected district'
                                      )
                                    : i18n.t(
                                          'Only schools assigned to the resource count data set are shown.'
                                      )
                            }
                            loading={schoolsLoading}
                            // The select cannot show a school that is not in the list yet
                            selected={
                                visibleSchools.some(({ id }) => id === schoolId)
                                    ? schoolId
                                    : undefined
                            }
                            onChange={({ selected }) => setSchoolId(selected)}
                        >
                            {visibleSchools.map(({ id, displayName }) => (
                                <SingleSelectOption
                                    key={id}
                                    value={id}
                                    label={displayName}
                                />
                            ))}
                        </SingleSelectField>
                    </div>
                </div>

                {!schoolsLoading && !schoolsError && schools.length === 0 && (
                    <p>{i18n.t('No schools available for resource counts.')}</p>
                )}

                {selectedSchool && !isDemo && (
                    <ResourceCountRegistration
                        key={schoolId}
                        school={selectedSchool}
                        isDemo={isDemo}
                        dataValues={dataValues}
                        loading={censusLoading}
                        error={censusError}
                        onSaved={refresh}
                        onEditingChange={(editing) => {
                            if (registering && !editing) {
                                focusComparison.current = true
                            }
                            setRegistering(editing)
                        }}
                    />
                )}

                {selectedSchool && censusLoading && (
                    <CircularLoader
                        small
                        aria-label={i18n.t('Loading resource numbers')}
                    />
                )}

                {selectedSchool && !censusLoading && censusError && (
                    <NoticeBox
                        error
                        title={i18n.t('Could not load the resource numbers')}
                    >
                        {i18n.t('Check your connection and try again.')}
                    </NoticeBox>
                )}

                {selectedSchool &&
                    !censusLoading &&
                    !censusError &&
                    !registering && (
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

                            {/* Summary of the comparison (issue #13) */}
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
                                          'Numbers from the yearly school census. A decrease of {{decrease}}% or an increase of {{increase}}% or more is marked as large.',
                                          {
                                              decrease: LARGE_DECREASE_PERCENT,
                                              increase: LARGE_INCREASE_PERCENT,
                                          }
                                      )}
                            </NoticeBox>

                            {/* Comparison table in a white card, like the dashboard cards (issue #13) */}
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
                                                                    row.record
                                                                        ?.previous
                                                                }
                                                            />
                                                        </DataTableCell>
                                                        <DataTableCell align="right">
                                                            <NumberWithYear
                                                                record={
                                                                    row.record
                                                                        ?.latest
                                                                }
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
                                                                status={
                                                                    row.status
                                                                }
                                                            />
                                                        </DataTableCell>
                                                    </DataTableRow>
                                                ))}
                                            </React.Fragment>
                                        ))}
                                    </DataTableBody>
                                </DataTable>
                            </div>
                            <ResourceCountChart
                                key={schoolId}
                                resourceCounts={resourceCounts}
                                dataValues={historyDataValues ?? dataValues}
                            />
                        </section>
                    )}
            </Card>
        </div>
    )
}

export default ResourceCountPage
