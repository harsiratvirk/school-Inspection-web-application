// Show progress through the inspection. A checkmark does not mean data is saved yet.
// Steps the inspector has reached are links, so she can move back and forward
// between them without losing the answers (Norman: visibility and mapping).
import i18n from '@dhis2/d2-i18n'
import { IconCheckmark16 } from '@dhis2/ui'
import React from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { getInspectionStepPath } from '../../utils/inspectionSetup/inspectionNavigation.js'
import './InspectionProgress.css'

// navigationState: the page's current draft, so unsaved answers follow the user.
// Without it, the state the page was opened with is used.
// canGoForward: false while the current page has answers that must be fixed first.
// onBlockedForward: shows what must be fixed when a later step is clicked too early.
const InspectionProgress = ({
    currentStep = 1,
    navigationState,
    skipResourceCount = false,
    disabled = false,
    canGoForward = true,
    onBlockedForward,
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
        // Annual capture is not known yet during school and visit selection.
        .filter(
            ({ step }) => step !== 4 || (currentStep > 2 && !skipResourceCount)
        )

    // Ensure currentStep is within the valid range
    // One step past the last shows every step as completed.
    // Keep original step IDs even when Resources is hidden.
    const validCurrentStep = Math.max(1, Math.min(currentStep, 6))

    const state = navigationState ?? location.state
    const draft = state?.inspectionDraft
    const schoolId = state?.school?.id ?? searchParams.get('schoolId')
    const inspectionType = state?.inspectionType ?? draft?.inspectionType
    // No moving after submit, or when a saved inspection is opened (Norman: constraints)
    const canMove =
        !disabled && validCurrentStep < 6 && !searchParams.get('eventId')

    // Steps the user may open: every step already reached, plus the next one.
    // The furthest step is reset on Visit details when the date or type changes.
    const nextStep = steps.find(({ step }) => step > validCurrentStep)?.step
    const furthestStep = Math.max(
        draft?.furthestStep ?? 0,
        schoolId && nextStep ? nextStep : validCurrentStep
    )

    // Remember the furthest step in the draft, so it is still known after
    // moving back. Not saved to DHIS2.
    const goToStep = (stepNumber) => {
        const path = getInspectionStepPath(stepNumber, {
            schoolId,
            inspectionType,
        })
        if (!path) {
            return
        }
        navigate(path, {
            state: draft
                ? {
                      ...state,
                      inspectionDraft: {
                          ...draft,
                          furthestStep: Math.max(
                              draft.furthestStep ?? 0,
                              validCurrentStep,
                              stepNumber
                          ),
                      },
                  }
                : state,
        })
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
                    const isBack = step < validCurrentStep
                    // Later steps already reached count as done
                    const isForward =
                        step > validCurrentStep && step <= furthestStep
                    const isCompleted =
                        isBack ||
                        (isForward && step <= (draft?.furthestStep ?? 0))
                    // Back is always allowed. Forward only when this page is valid,
                    // so no step is passed with wrong answers (Norman: constraints).
                    const isLink =
                        canMove &&
                        (isBack ||
                            (isForward && (canGoForward || onBlockedForward)))

                    const onClick = () => {
                        if (isForward && !canGoForward) {
                            onBlockedForward()
                            return
                        }
                        goToStep(step)
                    }

                    return (
                        <li
                            key={step}
                            className={`inspection-progress__step${isCompleted ? ' inspection-progress__step--completed' : ''}`}
                            aria-current={isActive ? 'step' : undefined}
                        >
                            {isLink ? (
                                <button
                                    type="button"
                                    className="inspection-progress__link"
                                    onClick={onClick}
                                    title={i18n.t('Go to {{step}}', {
                                        step: label,
                                    })}
                                >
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
                                        {isCompleted
                                            ? i18n.t('Completed step')
                                            : i18n.t('Next step')}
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
