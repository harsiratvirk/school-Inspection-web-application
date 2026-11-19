import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16, NoticeBox } from '@dhis2/ui'
import React, { useState } from 'react'
import InspectionTypeSummary from '../../components/inspectionSetup/InspectionTypeSummary.jsx'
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
    const inspection = getDemoInspection(visitDate)
    const { inspectionType, feedback, clearFeedback, onTypeChange } =
        useInspectionTypeSelection(inspection)
    return (
        <>
            <SchoolInspectionSetup
                school={{
                    ...scenario.school,
                    inspection: getDemoInspection(today),
                }}
                inspection={inspection}
                visitDate={visitDate}
                today={today}
                dateError={getVisitDateError(visitDate)}
                onDateChange={(value) => {
                    setVisitDate(value)
                    clearFeedback()
                }}
                feedback={feedback}
                typeSelector={
                    <InspectionTypeSummary
                        inspection={inspection}
                        value={inspectionType}
                        onChange={onTypeChange}
                    />
                }
                notice={
                    <NoticeBox title={i18n.t('Local demonstration')}>
                        {i18n.t(
                            'This fictional school has no previous inspection. No data is loaded from or saved to DHIS2.'
                        )}
                    </NoticeBox>
                }
            />
            <div>
                <Button icon={<IconArrowLeft16 />} onClick={onBack}>
                    {i18n.t('Back to school selection')}
                </Button>
            </div>
        </>
    )
}

const DemoInspectionSetup = ({ onBackToSchools }) => {
    const [scenarios] = useState(() => createDemoScenarios())
    const [selectedId, setSelectedId] = useState(null)
    const selected = scenarios.find(({ id }) => id === selectedId)
    return (
        <section
            className={classes.section}
            aria-labelledby="demo-scenarios-heading"
        >
            <h3 id="demo-scenarios-heading" className={classes.heading}>
                {i18n.t('Routine scenario')}
            </h3>
            {selected ? (
                <DemoScenario
                    key={selected.id}
                    scenario={selected}
                    onBack={onBackToSchools}
                />
            ) : (
                <>
                    <p className={classes.description}>
                        {i18n.t(
                            'See how a first inspection is set up for a fictional school. No data is loaded from or saved to DHIS2.'
                        )}
                    </p>
                    <ul className="schools-page-list">
                        {scenarios.map((scenario) => (
                            <li key={scenario.id}>
                                <SchoolCard
                                    school={{
                                        ...scenario.school,
                                        inspection:
                                            getDemoInspection(getToday()),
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
