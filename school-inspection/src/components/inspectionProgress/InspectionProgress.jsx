// Show progress through the inspection. A checkmark does not mean data is saved yet.
// Completed steps are links, so the inspector can go back to an earlier step
// without losing the answers (Norman: visibility and mapping).
import i18n from '@dhis2/d2-i18n'
import { IconCheckmark16 } from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import './InspectionProgress.css'

// Where each step lives. Step 3 depends on the inspection type.
const getStepPath = (stepNumber, schoolId, inspectionType) => {
    const query = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : ''
    switch (stepNumber) {
        case 1:
            return '/schools'
        case 2:
            return `/inspection/start${query}`
        case 3:
            return inspectionType === 'follow-up'
                ? `/inspection/follow-up${query}`
                : `/inspection/form${query}`
        case 4:
            return `/inspection/resource-count${query}`
        default:
            return null
    }
}

// navigationState: the page's current draft, so unsaved answers follow the user back.
// Without it, the state the page was opened with is used.
const InspectionProgress = ({
    currentStep = 1,
    navigationState,
    skipResourceCount = false,
    disabled = false,
}) => {
    const navigate = useNavigate()
    const location = useLocation()
    const [searchParams] = useSearchParams()
    const steps = [
        i18n.t('School'),
        i18n.t('Visit details'),
        i18n.t('Form'),
        i18n.t('Resources'),
        i18n.t('Review & Submit'),
    ]
        .map((label, index) => ({ label, step: index + 1 }))
        .filter(({ step }) => !skipResourceCount || step !== 4)

    // Ensure currentStep is within the valid range
    // One step past the last shows every step as completed.
    // Keep original step IDs even when Resources is hidden.
    const validCurrentStep = Math.max(1, Math.min(currentStep, 6))

    const state = navigationState ?? location.state
    const schoolId = state?.school?.id ?? searchParams.get('schoolId')
    const inspectionType =
        state?.inspectionType ?? state?.inspectionDraft?.inspectionType
    // No going back after submit, or when a saved inspection is opened (Norman: constraints)
    const canGoBack =
        !disabled && validCurrentStep < 6 && !searchParams.get('eventId')

    const goToStep = (stepNumber) => {
        const path = getStepPath(stepNumber, schoolId, inspectionType)
        if (path) {
            navigate(path, { state })
        }
    }

    return (
        <nav
            className="inspection-progress-container"
            aria-label={i18n.t('Inspection progress')}
        >
            <ol className="inspection-progress">
                {steps.map(({ label, step }, index) => {
                    const stepNumber = index + 1
                    const isActive = step === validCurrentStep
                    // Earlier steps are treated as completed in this sequential flow.
                    const isCompleted = step < validCurrentStep

                    return (
                        <li
                            key={stepNumber}
                            className={`inspection-progress__step${isCompleted ? ' inspection-progress__step--completed' : ''}`}
                            aria-current={isActive ? 'step' : undefined}
                        >
                            {isCompleted && canGoBack ? (
                                // Completed steps are links back; upcoming steps are not
                                <button
                                    type="button"
                                    className="inspection-progress__link"
                                    onClick={() => goToStep(step)}
                                    title={i18n.t('Go back to {{step}}', {
                                        step: label,
                                    })}
                                >
                                    <span
                                        className="inspection-progress__number"
                                        aria-hidden="true"
                                    >
                                        <IconCheckmark16 />
                                    </span>
                                    <span className="inspection-progress__label">
                                        {label}
                                    </span>
                                    <span className="inspection-progress__status">
                                        {i18n.t('Completed step')}
                                    </span>
                                </button>
                            ) : (
                                <>
                                    <span
                                        className="inspection-progress__number"
                                        aria-hidden="true"
                                    >
                                        {isCompleted ? (
                                            <IconCheckmark16 />
                                        ) : (
                                            stepNumber
                                        )}
                                    </span>
                                    <span className="inspection-progress__label">
                                        {label}
                                    </span>
                                    <span className="inspection-progress__status">
                                        {isActive && i18n.t('Current step')}
                                        {isCompleted &&
                                            i18n.t('Completed step')}
                                        {!isActive &&
                                            !isCompleted &&
                                            i18n.t('Upcoming step')}
                                    </span>
                                </>
                            )}
                        </li>
                    )
                })}
            </ol>
        </nav>
    )
}

export default InspectionProgress
