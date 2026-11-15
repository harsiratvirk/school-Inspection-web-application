import i18n from '@dhis2/d2-i18n'
import {
    IconCheckmarkCircle16,
    IconWarningFilled16,
    NoticeBox,
    SingleSelectField,
    SingleSelectOption,
    Tab,
    TabBar,
    Tag,
} from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { useState } from 'react'
import classes from './InspectionAnalytics.module.css'
import Chart from '@/components/charts/Chart'
import {
    buildClusterOptions,
    buildConditionOptions,
    buildProgressOptions,
    getClusterPosition,
} from '@/utils/analytics/analyticsCharts'
import {
    getIndicators,
    getKeyFindings,
    getScoreStatus,
    getSummary,
} from '@/utils/analytics/inspectionSummary'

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
const SummaryTab = ({ school, visit }) => {
    const data = { values: visit.values, learners: school.learners }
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
                    label={i18n.t('Items rated Good or better')}
                />
                <StatTile
                    value={`${summary.facilitiesAvailable}/${summary.facilitiesTotal}`}
                    label={i18n.t('Facilities available')}
                />
                <StatTile
                    value={`${show(summary.cleanClassrooms)}/${show(summary.classrooms)}`}
                    label={i18n.t('Clean and secure classrooms')}
                />
                <StatTile
                    value={show(summary.learnersPerClassroom)}
                    label={i18n.t('Learners per classroom (census {{year}})', {
                        year: school.censusYear,
                    })}
                />
                <StatTile
                    value={show(summary.learnersPerToilet)}
                    label={i18n.t('Learners per toilet (census {{year}})', {
                        year: school.censusYear,
                    })}
                />
            </div>

            <div className={classes.columns}>
                <div className={classes.card}>
                    <Chart options={buildConditionOptions(summary.items)} />
                </div>
                <div className={classes.card}>
                    <h2 className={classes.cardTitle}>
                        {i18n.t('Key findings')}
                    </h2>
                    <ul className={classes.findings}>
                        {findings.map(({ ok, text }) => (
                            <li key={text} className={classes.finding}>
                                {/* Icon and hidden text, so status does not depend on colour alone */}
                                <span
                                    className={
                                        ok ? classes.iconOk : classes.iconCheck
                                    }
                                    aria-hidden="true"
                                >
                                    {ok ? (
                                        <IconCheckmarkCircle16 />
                                    ) : (
                                        <IconWarningFilled16 />
                                    )}
                                </span>
                                <span>
                                    <span className={classes.hidden}>
                                        {ok
                                            ? i18n.t('OK:')
                                            : i18n.t('Needs attention:')}{' '}
                                    </span>
                                    {text}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </>
    )
}

const schoolShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    displayName: PropTypes.string.isRequired,
    learners: PropTypes.number,
    censusYear: PropTypes.number,
})
const visitShape = PropTypes.shape({
    date: PropTypes.string.isRequired,
    values: PropTypes.object.isRequired,
})

SummaryTab.propTypes = {
    school: schoolShape.isRequired,
    visit: visitShape.isRequired,
}

// Tab 2: how the school has developed between visits
const ProgressTab = ({ school, visits, indicator }) => {
    if (visits.length < 2) {
        return (
            <NoticeBox title={i18n.t('First inspection of this school')}>
                {i18n.t(
                    'There are no earlier visits to compare with. This visit is the starting point for the next one.'
                )}
            </NoticeBox>
        )
    }

    const [previous, latest] = visits
        .slice(-2)
        .map(({ values }) =>
            indicator.getValue({ values, learners: school.learners })
        )

    return (
        <div className={classes.card}>
            <Chart
                options={buildProgressOptions(
                    indicator,
                    visits,
                    school.learners
                )}
            />
            {previous !== null && latest !== null && (
                <p className={classes.note}>
                    {previous === latest
                        ? i18n.t(
                              'No change since the last visit ({{value}}).',
                              {
                                  value: latest,
                              }
                          )
                        : i18n.t(
                              'Changed from {{previous}} to {{latest}} since the last visit.',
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
    school: schoolShape.isRequired,
    visits: PropTypes.arrayOf(visitShape).isRequired,
}

// Tab 3: this school next to the other schools in the cluster
const ClusterTab = ({ school, schools, indicator }) => {
    const position = getClusterPosition(indicator, schools, school.id)

    return (
        <div className={classes.card}>
            <Chart
                options={buildClusterOptions(indicator, schools, school.id)}
            />
            {position && (
                <p className={classes.note}>
                    {i18n.t(
                        '{{school}} is number {{rank}} of {{total}} schools in the cluster.',
                        {
                            school: school.displayName,
                            rank: position.rank,
                            total: position.total,
                            interpolation: { escapeValue: false },
                        }
                    )}{' '}
                    {position.meetsStandard
                        ? i18n.t('The school meets the standard.')
                        : i18n.t('The school does not meet the standard.')}
                </p>
            )}
        </div>
    )
}

ClusterTab.propTypes = {
    indicator: indicatorShape.isRequired,
    school: schoolShape.isRequired,
    schools: PropTypes.arrayOf(schoolShape).isRequired,
}

// school: { id, displayName, learners, censusYear }
// visits: [{ date, values }], oldest first. The last one is this visit.
// clusterSchools: [{ id, displayName, learners, values }], the other schools
const InspectionAnalytics = ({ school, visits, clusterSchools }) => {
    const [tab, setTab] = useState('summary')
    const [indicatorId, setIndicatorId] = useState('score')

    const visit = visits[visits.length - 1]
    // This school with today's answers, next to the latest visit of the others
    const schools = [{ ...school, values: visit.values }, ...clusterSchools]

    const indicators = getIndicators()
    const indicator = indicators.find(({ id }) => id === indicatorId)
    const score = indicators[0].getValue({ values: visit.values })
    const status = getScoreStatus(score)

    const tabs = [
        { id: 'summary', label: i18n.t('Summary') },
        { id: 'progress', label: i18n.t('Progress over time') },
        { id: 'cluster', label: i18n.t('Compare with cluster') },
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

            {/* School and overall result, shown on every tab */}
            <div className={classes.school}>
                <div>
                    <h3 className={classes.schoolName}>{school.displayName}</h3>
                    <p className={classes.schoolNote}>
                        {i18n.t('Results of this visit ({{date}})', {
                            date: visit.date,
                        })}
                    </p>
                </div>
                {/* Word and number, so the result does not depend on colour alone */}
                <Tag
                    positive={status.level === 'good'}
                    neutral={status.level === 'warning'}
                    negative={status.level === 'bad'}
                >
                    {score === null
                        ? status.label
                        : `${status.label} \u00b7 ${score}/100`}
                </Tag>
            </div>

            {tab === 'summary' ? (
                <SummaryTab school={school} visit={visit} />
            ) : (
                <>
                    {/* The same choice is used for both charts */}
                    <div className={classes.select}>
                        <SingleSelectField
                            label={i18n.t('Show')}
                            selected={indicatorId}
                            onChange={({ selected }) =>
                                setIndicatorId(selected)
                            }
                        >
                            {indicators.map(({ id, label }) => (
                                <SingleSelectOption
                                    key={id}
                                    value={id}
                                    label={label}
                                />
                            ))}
                        </SingleSelectField>
                    </div>
                    {tab === 'progress' ? (
                        <ProgressTab
                            school={school}
                            visits={visits}
                            indicator={indicator}
                        />
                    ) : (
                        <ClusterTab
                            school={school}
                            schools={schools}
                            indicator={indicator}
                        />
                    )}
                </>
            )}
        </div>
    )
}

InspectionAnalytics.propTypes = {
    clusterSchools: PropTypes.arrayOf(schoolShape).isRequired,
    school: schoolShape.isRequired,
    visits: PropTypes.arrayOf(visitShape).isRequired,
}

export default InspectionAnalytics
