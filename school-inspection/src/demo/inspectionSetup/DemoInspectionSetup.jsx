import i18n from '@dhis2/d2-i18n'
import { Button, IconArrowLeft16, NoticeBox } from '@dhis2/ui'
import React, { useLayoutEffect, useRef, useState } from 'react'
import InspectionTypeSummary from '../../components/inspectionSetup/InspectionTypeSummary.jsx'
import SchoolCard from '../../components/inspectionSetup/SchoolCard.jsx'
import SchoolInspectionSetup from '../../components/inspectionSetup/SchoolInspectionSetup.jsx'
import { useInspectionTypeSelection } from '../../hooks/useInspectionTypeSelection.js'
import {
    getToday,
    getVisitDateError,
} from '../../utils/inspectionSetup/visitDate.js'
import DemoInspectionForm from './DemoInspectionForm.jsx'
import DemoInspectionReview from './DemoInspectionReview.jsx'
import classes from './DemoInspectionSetup.module.css'
import { createDemoScenarios, getDemoInspection } from './scenarios.js'

// Demo answers stay in memory and are discarded when this view is closed.
const DemoScenario = ({ scenario, onBack }) => {
    const [step, setStep] = useState('setup')
    const topRef = useRef(null)
    // The app scrolls inside a parent. Wait until the new step has been rendered.
    useLayoutEffect(() => {
        topRef.current?.scrollIntoView?.({
            block: 'start',
            behavior: 'instant',
        })
    }, [step])
    const [values, setValues] = useState({})
    const [observations, setObservations] = useState('')
    const [plan, setPlan] = useState({
        improvements: [{ id: 1, description: '', dueDate: '' }],
        headTeacherName: '',
        approved: false,
    })
    const goTo = (next) => {
        setStep(next)
    }
    const onAnswersChange = () =>
        setPlan((previous) => ({
            ...previous,
            approved: false,
            approvedAt: null,
        }))
    const today = getToday()
    const [visitDate, setVisitDate] = useState(today)
    const inspection = getDemoInspection(visitDate)
    const { inspectionType, recommended, onTypeChange } =
        useInspectionTypeSelection(inspection)
    return (
        <div ref={topRef} className={classes.section}>
            <NoticeBox title={i18n.t('Local demonstration')}>
                {i18n.t(
                    'Demo — nothing is saved to DHIS2. Answers stay on this page and are lost when you leave or reload.'
                )}
            </NoticeBox>
            {step === 'form' ? (
                <DemoInspectionForm
                    values={values}
                    observations={observations}
                    onChange={(id, value) => {
                        setValues((previous) => ({ ...previous, [id]: value }))
                        onAnswersChange()
                    }}
                    onObservationsChange={(value) => {
                        setObservations(value)
                        onAnswersChange()
                    }}
                    onBack={() => goTo('setup')}
                    onContinue={() => goTo('review')}
                />
            ) : step === 'review' ? (
                <DemoInspectionReview
                    school={scenario.school}
                    visitDate={visitDate}
                    values={values}
                    observations={observations}
                    plan={plan}
                    onPlanChange={setPlan}
                    onBack={() => goTo('form')}
                    onExit={onBack}
                />
            ) : (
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
                            onAnswersChange()
                        }}
                        typeSelector={
                            <InspectionTypeSummary
                                inspection={inspection}
                                value={inspectionType}
                                recommended={recommended}
                                onChange={onTypeChange}
                            />
                        }
                    />
                    <div className={classes.actions}>
                        <Button icon={<IconArrowLeft16 />} onClick={onBack}>
                            {i18n.t('Back to school selection')}
                        </Button>
                        <Button
                            primary
                            disabled={Boolean(getVisitDateError(visitDate))}
                            onClick={() => goTo('form')}
                        >
                            {i18n.t('Start routine inspection')}
                        </Button>
                    </div>
                </>
            )}
        </div>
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
                            'Try a first inspection and review your answers for a fictional school. No data is loaded from or saved to DHIS2.'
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
