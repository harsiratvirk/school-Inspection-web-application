import React from 'react'
import i18n from '@dhis2/d2-i18n'
import './InspectionProgress.css'

const InspectionProgress = ({ currentStep = 1 }) => {
    // The steps in the inspection process.
    const steps = [
        i18n.t('School & type'),
        i18n.t('Inspection form'),
        i18n.t('Review'),
        i18n.t('Report'),
    ]

    return (
        <nav aria-label={i18n.t('Inspection progress')}>
            <ol className="inspection-progress">
                {steps.map((step, index) => {
                    // Array indexes start at 0, but our steps start at 1.
                    // This is done purely to make it more intuitive for others to write e.g. "currentStep={2}" to indicate that the user is on step 2, as opposed to "currentStep={1}" which would be confusing.
                    const stepNumber = index + 1

                    // Checks if this is the current step.
                    const isActive = stepNumber === currentStep

                    return (
                        <li
                            key={stepNumber}
                            className={
                                isActive ? 'inspection-progress__step inspection-progress__step--active' : 'inspection-progress__step'
                            }
                            aria-current={
                                isActive ? 'step' : undefined
                            }
                        >
                            <span className="inspection-progress__number">
                                {stepNumber}
                            </span>

                            <span>{step}</span>
                        </li>
                    )
                })}
            </ol>
        </nav>
    )
}

export default InspectionProgress