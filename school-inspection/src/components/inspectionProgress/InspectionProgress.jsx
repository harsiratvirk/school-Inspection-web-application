import i18n from '@dhis2/d2-i18n'
import React from 'react'
import './InspectionProgress.css'

const InspectionProgress = ({ currentStep = 1 }) => {
    const steps = [
        i18n.t('School'),
        i18n.t('Inspection type'),
        i18n.t('Inspection form'),
        i18n.t('Resource count'),
        i18n.t('Review'),
        i18n.t('Report'),
    ]

    // Ensure currentStep is within the valid range
    const validCurrentStep = Math.max(1, Math.min(currentStep, steps.length))
    return (
        <div role="group" aria-label={i18n.t('Inspection progress')}>
            <ol className="inspection-progress">
                {steps.map((step, index) => {
                    const stepNumber = index + 1
                    const isActive = stepNumber === validCurrentStep

                    return (
                        <li
                            key={stepNumber}
                            className="inspection-progress__step"
                            aria-current={isActive ? 'step' : undefined}
                        >
                            <span
                                className="inspection-progress__number"
                                aria-hidden="true"
                            >
                                {stepNumber}
                            </span>
                            <span>{step}</span>
                            {isActive && (
                                <span className="inspection-progress__status">
                                    {i18n.t('Current step')}
                                </span>
                            )}
                        </li>
                    )
                })}
            </ol>
        </div>
    )
}

export default InspectionProgress
