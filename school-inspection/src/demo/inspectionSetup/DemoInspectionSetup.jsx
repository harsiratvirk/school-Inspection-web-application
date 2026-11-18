import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import SchoolCard from '../../components/inspectionSetup/SchoolCard.jsx'
import SchoolInspectionSetup from '../../components/inspectionSetup/SchoolInspectionSetup.jsx'
import { useInspectionTypeSelection } from '../../hooks/useInspectionTypeSelection.js'
import {
    getToday,
    getVisitDateError,
} from '../../utils/inspectionSetup/visitDate.js'
import classes from './DemoInspectionSetup.module.css'
import { createDemoScenarios, getDemoInspection } from './scenarios.js'

// No data hooks, submission controls or inspection-route navigation in this view.
const DemoScenario = ({ scenario, onBack }) => {
    const today = getToday()
    const [visitDate, setVisitDate] = useState(today)
    const inspection = getDemoInspection(scenario, visitDate)
    const { inspectionType, feedback, clearFeedback, onTypeChange } =
        useInspectionTypeSelection(inspection)
    return (
        <>
            <SchoolInspectionSetup
                school={{
                    ...scenario.school,
                    inspection: getDemoInspection(scenario, today),
                }}
                inspection={inspection}
                visitDate={visitDate}
                today={today}
                dateError={getVisitDateError(visitDate)}
                onDateChange={(value) => {
                    setVisitDate(value)
                    clearFeedback()
                }}
                inspectionType={inspectionType}
                onTypeChange={onTypeChange}
                feedback={feedback}
                notice={
                    <NoticeBox title={i18n.t('Local demonstration')}>
                        {i18n.t(
                            'Explore dates and inspection types for this fictional school. No data is loaded from or saved to DHIS2.'
                        )}
                    </NoticeBox>
                }
            />
            <div>
                <Button icon={<IconArrowLeft16 />} onClick={onBack}>
                    {i18n.t('Back to demo scenarios')}
                </Button>
            </div>
        </>
    )
}

const DemoInspectionSetup = () => {
    const [scenarios] = useState(() => createDemoScenarios())
    const [selectedId, setSelectedId] = useState(null)
    const selected = scenarios.find(({ id }) => id === selectedId)
    return (
        <section
            className={classes.section}
            aria-labelledby="demo-scenarios-heading"
        >
            <h3 id="demo-scenarios-heading" className={classes.heading}>
                {i18n.t('Demo scenarios')}
            </h3>
            {selected ? (
                <DemoScenario
                    key={selected.id}
                    scenario={selected}
                    onBack={() => setSelectedId(null)}
                />
            ) : (
                <>
                    <p className={classes.description}>
                        {i18n.t(
                            'Local examples for exploring inspection types. These fictional schools are separate from the DHIS2 school list. No data is loaded or saved.'
                        )}
                    </p>
                    <ul className="schools-page-list">
                        {scenarios.map((scenario) => (
                            <li key={scenario.id}>
                                <SchoolCard
                                    school={{
                                        ...scenario.school,
                                        inspection: getDemoInspection(
                                            scenario,
                                            getToday()
                                        ),
                                    }}
                                    description={scenario.description}
                                    selectable
                                    actionLabel={i18n.t('Explore scenario')}
                                    onStartInspection={() =>
                                        setSelectedId(scenario.id)
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    )
}
export default DemoInspectionSetup
