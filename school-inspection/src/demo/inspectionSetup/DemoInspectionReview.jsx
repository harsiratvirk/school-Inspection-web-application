import i18n from '@dhis2/d2-i18n'
import { Button, Card, IconArrowLeft16, Tab, TabBar } from '@dhis2/ui'
import React, { useLayoutEffect, useRef, useState } from 'react'
import { SECTIONS } from '../../api/fields.js'
import InspectionAnalytics from '../../components/analytics/InspectionAnalytics.jsx'
import ReviewAnswersPanel from '../../components/inspectionReview/ReviewAnswersPanel.jsx'
import ReviewReport from '../../components/inspectionReview/ReviewReport.jsx'
import ReviewSchoolSummary from '../../components/inspectionReview/ReviewSchoolSummary.jsx'
import { addCensusToReviewSections } from '../../utils/inspectionReview/addCensusToReviewSections.js'
import { buildReviewSections } from '../../utils/inspectionReview/buildReviewSections.js'
import classes from './DemoInspectionSetup.module.css'

// Only presentation components are mounted. No real Review hooks or submission button.
const DemoInspectionReview = ({
    school,
    visitDate,
    values,
    observations,
    plan,
    onPlanChange,
    onBack,
    onExit,
}) => {
    const [tab, setTab] = useState('answers')
    const tabsRef = useRef(null)
    // Match the real Review: each tab starts at the tab bar after its content changes.
    useLayoutEffect(() => {
        tabsRef.current?.scrollIntoView?.({
            block: 'start',
            behavior: 'instant',
        })
    }, [tab])
    const [checked, setChecked] = useState(false)
    const current = {
        orgUnit: school.id,
        occurredAt: visitDate,
        notes: observations.trim() ? [{ value: observations.trim() }] : [],
        dataValues: Object.entries(values).map(([dataElement, value]) => ({
            dataElement,
            value,
        })),
    }
    const groups = addCensusToReviewSections(
        buildReviewSections(SECTIONS, current, null)
    )
    return (
        <div className={classes.section}>
            <h3 className={classes.heading}>{i18n.t('Review inspection')}</h3>
            <ReviewSchoolSummary
                school={{
                    ...school,
                    parent: { displayName: school.districtName },
                }}
                occurredAt={visitDate}
                inspectionType="routine"
            />
            <Card className={classes.review}>
                <div ref={tabsRef}>
                    <TabBar>
                        <Tab
                            selected={tab === 'answers'}
                            onClick={() => setTab('answers')}
                        >
                            {i18n.t('1. Check answers')}
                        </Tab>
                        <Tab
                            selected={tab === 'results'}
                            disabled={!checked}
                            onClick={() => setTab('results')}
                        >
                            {i18n.t('2. View results')}
                        </Tab>
                    </TabBar>
                </div>
                <div hidden={tab !== 'answers'}>
                    <ReviewAnswersPanel
                        current={current}
                        previous={null}
                        historyState="ready"
                        resourceSkipped
                        inspectionType="routine"
                        comparisons={{
                            groups,
                            showPreviousInspection: false,
                            hasWarnings: false,
                            censusState: 'ready',
                        }}
                        checkedAnswers={checked}
                        onCheckedChange={setChecked}
                        onContinue={() => setTab('results')}
                    />
                </div>
                {tab === 'results' && (
                    <div className={classes.section}>
                        <InspectionAnalytics
                            school={school}
                            visits={[{ date: visitDate, values }]}
                            clusterSchools={[]}
                        />
                        <ReviewReport
                            inspectionType="routine"
                            plan={plan}
                            onChange={onPlanChange}
                        />
                        <Button
                            small
                            className={classes.backButton}
                            onClick={() => setTab('answers')}
                        >
                            {i18n.t('Back to check answers')}
                        </Button>
                    </div>
                )}
            </Card>
            <div className={classes.actions}>
                <Button icon={<IconArrowLeft16 />} onClick={onBack}>
                    {i18n.t('Back to inspection form')}
                </Button>
                <Button onClick={onExit}>
                    {i18n.t('Back to school selection')}
                </Button>
            </div>
        </div>
    )
}
export default DemoInspectionReview
