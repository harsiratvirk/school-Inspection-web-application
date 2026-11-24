import i18n from '@dhis2/d2-i18n'
import { NoticeBox, Tab, TabBar, Tag } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import {
    buildClusterOptions,
    buildConditionOptions,
    buildProgressOptions,
    getClusterPosition,
    getClusterRows,
    getVisitsForChart,
} from '../../utils/analytics/analyticsCharts.js'
import {
    getIndicators,
    getKeyFindings,
    getSummary,
} from '../../utils/analytics/inspectionSummary.js'
import Chart from '../charts/Chart.jsx'
import classes from './InspectionAnalytics.module.css'
import KeyFindings from './KeyFindings.jsx'

// Additional requirement 5: the inspector and the head teacher go through the
// results together. Used as part 2 of the review page (step 5).
// The component only shows what it is given, so it does not know if the data
// is example data or comes from DHIS2.

const show = (value) => (value === null ? '–' : value)

// One number with a short explanation under it
const StatTile = ({ value, label }) => (
    <div className={classes.tile}>
        <span className={classes.tileValue}>{value}</span>
        <span className={classes.tileLabel}>{label}</span>
    </div>
)

StatTile.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
}

// Tab 1: the result of this visit
const SummaryTab = ({ visit }) => {
    const data = { values: visit.values }
    const summary = getSummary(data)
    const findings = getKeyFindings(data)

    return (
        <>
            <div className={classes.tiles}>
                <StatTile
                    value={show(summary.score)}
                    label={i18n.t('Overall condition score (0-100)')}
                />
                <StatTile
                    value={`${summary.goodItems}/${summary.ratedItems}`}
                    label={i18n.t('Conditions rated Good or Very good')}
                />
                <StatTile
                    value={`${summary.facilitiesAvailable}/${summary.facilitiesTotal}`}
                    label={i18n.t('School facilities available')}
                />
                <StatTile
                    value={`${show(summary.cleanClassrooms)}/${show(summary.classrooms)}`}
                    label={i18n.t('Clean and secure classrooms')}
                />
            </div>

            <div className={classes.columns}>
                <div className={classes.card}>
                    <Chart options={buildConditionOptions(summary.items)} />
                </div>
                <div className={classes.card}>
                    <KeyFindings findings={findings} />
                </div>
            </div>
        </>
    )
}

const schoolShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    displayName: PropTypes.string.isRequired,
})
const visitShape = PropTypes.shape({
    date: PropTypes.string.isRequired,
    values: PropTypes.object.isRequired,
})

SummaryTab.propTypes = {
    visit: visitShape.isRequired,
}

// Tab 2: how the school has developed between visits
const ProgressTab = ({ visits, indicator }) => {
    const shownVisits = getVisitsForChart(visits)
    if (shownVisits.length < 2) {
        return (
            <NoticeBox title={i18n.t('Progress over time')}>
                {visits.length === 1
                    ? i18n.t(
                          'This is the first inspection. Future visits can be compared with these results.'
                      )
                    : i18n.t(
                          'No earlier visit dates are available for comparison.'
                      )}
            </NoticeBox>
        )
    }

    const [previous, latest] = shownVisits
        .slice(-2)
        .map(({ values }) => indicator.getValue({ values }))

    return (
        <div className={classes.card}>
            <Chart options={buildProgressOptions(indicator, shownVisits)} />
            {previous !== null && latest !== null && (
                <p className={classes.note}>
                    {previous === latest
                        ? i18n.t(
                              'No change since the previous inspection ({{value}}).',
                              {
                                  value: latest,
                              }
                          )
                        : i18n.t(
                              'Score changed from {{previous}} to {{latest}} since the previous inspection.',
                              { previous, latest }
                          )}
                </p>
            )}
        </div>
    )
}

const indicatorShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    getValue: PropTypes.func.isRequired,
})

ProgressTab.propTypes = {
    indicator: indicatorShape.isRequired,
    visits: PropTypes.arrayOf(visitShape).isRequired,
}

// Tab 3: this school next to the other schools in the cluster
const ClusterTab = ({ school, schools, indicator, clusterName }) => {
    const comparable = getClusterRows(indicator, schools)
    if (!comparable.some(({ id }) => id === school.id)) {
        return (
            <NoticeBox title={i18n.t('Compare schools')}>
                {i18n.t(
                    'The current inspection has no condition ratings to compare.'
                )}
            </NoticeBox>
        )
    }
    // A chart containing only this school would not be a school comparison.
    if (!comparable.some(({ id }) => id !== school.id)) {
        return (
            <NoticeBox title={i18n.t('Compare schools')}>
                {i18n.t(
                    'No other schools with comparable inspection results are available.'
                )}
            </NoticeBox>
        )
    }
    const position = getClusterPosition(indicator, schools, school.id)
    // Fallback while the name is loading or if it could not be read
    const cluster = clusterName ?? i18n.t('this school group')

    return (
        <div className={classes.card}>
            {/* Shows which cluster the school is compared with */}
            <div className={classes.clusterInfo}>
                <Tag neutral bold>
                    {i18n.t('School group: {{cluster}}', {
                        nsSeparator: false,
                        cluster,
                        interpolation: { escapeValue: false },
                    })}
                </Tag>
                <span>
                    {i18n.t(
                        '{{school}} is compared with the latest available inspection for each other school in this group.',
                        {
                            school: school.displayName,
                            interpolation: { escapeValue: false },
                        }
                    )}
                </span>
            </div>
            <Chart
                options={buildClusterOptions(indicator, schools, {
                    schoolId: school.id,
                    clusterName,
                })}
            />
            {position && (
                <p className={classes.note}>
                    {i18n.t(
                        '{{school}} is number {{rank}} of {{total}} schools in {{cluster}}.',
                        {
                            school: school.displayName,
                            rank: position.rank,
                            total: position.total,
                            cluster,
                            interpolation: { escapeValue: false },
                        }
                    )}{' '}
                    {position.meetsStandard
                        ? i18n.t('The score meets the comparison threshold.')
                        : i18n.t(
                              'The score does not meet the comparison threshold.'
                          )}
                </p>
            )}
        </div>
    )
}

ClusterTab.propTypes = {
    indicator: indicatorShape.isRequired,
    clusterName: PropTypes.string,
    school: schoolShape.isRequired,
    schools: PropTypes.arrayOf(schoolShape).isRequired,
}

// school: { id, displayName }
// visits: [{ date, values }], oldest first. The last one is this visit.
// clusterSchools: [{ id, displayName, values }], the other schools
// clusterName: name of the cluster from DHIS2, e.g. "Banjul"
const InspectionAnalytics = ({
    school,
    visits,
    clusterSchools,
    clusterName,
    historyAvailable = true,
}) => {
    const [tab, setTab] = useState('summary')

    const visit = visits[visits.length - 1]
    // This school with today's answers, next to the latest visit of the others
    const schools = [{ ...school, values: visit.values }, ...clusterSchools]

    const [indicator] = getIndicators()

    // Progress and cluster need earlier inspections, so they are hidden when
    // those could not be loaded
    const tabs = [
        { id: 'summary', label: i18n.t('Summary') },
        ...(historyAvailable
            ? [
                  { id: 'progress', label: i18n.t('Progress over time') },
                  { id: 'cluster', label: i18n.t('Compare schools') },
              ]
            : []),
    ]

    return (
        <div className={classes.analytics}>
            <TabBar>
                {tabs.map(({ id, label }) => (
                    <Tab
                        key={id}
                        selected={tab === id}
                        onClick={() => setTab(id)}
                    >
                        {label}
                    </Tab>
                ))}
            </TabBar>

            {tab === 'summary' && <SummaryTab visit={visit} />}
            {(tab === 'progress' || tab === 'cluster') && (
                <>
                    {tab === 'progress' ? (
                        <ProgressTab visits={visits} indicator={indicator} />
                    ) : (
                        <ClusterTab
                            school={school}
                            schools={schools}
                            indicator={indicator}
                            clusterName={clusterName}
                        />
                    )}
                </>
            )}
        </div>
    )
}

InspectionAnalytics.propTypes = {
    clusterSchools: PropTypes.arrayOf(schoolShape).isRequired,
    clusterName: PropTypes.string,
    historyAvailable: PropTypes.bool,
    school: schoolShape.isRequired,
    visits: PropTypes.arrayOf(visitShape).isRequired,
}

export default InspectionAnalytics
