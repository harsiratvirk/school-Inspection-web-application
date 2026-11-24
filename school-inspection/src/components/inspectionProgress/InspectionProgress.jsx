// Show progress through the inspection. A checkmark does not mean data is saved yet.
import i18n from '@dhis2/d2-i18n'
import { IconCheckmark16 } from '@dhis2/ui'
import React from 'react'
import './InspectionProgress.css'

const InspectionProgress = ({ currentStep = 1, skipResourceCount = false }) => {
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
    const validCurrentStep = Math.max(1, Math.min(currentStep, 6))
    return (
        <div
            className="inspection-progress-container"
            role="group"
            aria-label={i18n.t('Inspection progress')}
        >
            <ol className="inspection-progress">
                {steps.map(({ label, step }, index) => {
                    const stepNumber = index + 1
                    const isActive = step === validCurrentStep
                    // Earlier steps are treated as completed in this sequential flow.
                    // This indicates progress, and does not handle navigation in itself.
                    const isCompleted = step < validCurrentStep

                    return (
                        <li
                            key={stepNumber}
                            className={`inspection-progress__step${isCompleted ? ' inspection-progress__step--completed' : ''}`}
                            aria-current={isActive ? 'step' : undefined}
                        >
                            <span
                                className="inspection-progress__number"
                                aria-hidden="true"
                            >
                                {isCompleted ? <IconCheckmark16 /> : stepNumber}
                            </span>
                            <span>{label}</span>
                            <span className="inspection-progress__status">
                                {isActive && i18n.t('Current step')}
                                {isCompleted && i18n.t('Completed step')}
                                {!isActive &&
                                    !isCompleted &&
                                    i18n.t('Upcoming step')}
                            </span>
                        </li>
                    )
                })}
            </ol>
        </div>
    )
}

export default InspectionProgress
