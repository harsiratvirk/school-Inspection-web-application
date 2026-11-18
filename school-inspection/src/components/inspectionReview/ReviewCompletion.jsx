import i18n from '@dhis2/d2-i18n'
import { Button, Checkbox, Help, IconArrowLeft16, IconInfo16 } from '@dhis2/ui'
import React from 'react'
import classes from '../../pages/ReviewPage.module.css'

// Explain what the user still needs to check before continuing.
const getConfirmationMessage = ({ checkedAnswers, hasWarnings }) => {
    if (checkedAnswers) {
        return null
    }
    return hasWarnings
        ? i18n.t('Confirm the highlighted changes and review to continue.')
        : i18n.t('Press “Confirm review” to continue.')
}

export const ReviewConfirmation = ({ checked, onChange, hasWarnings }) => (
    <div className={`${classes.confirmation} ${classes.confirmationLabel}`}>
        <strong>{i18n.t('Confirm review')}</strong>
        <Checkbox
            name="reviewChecked"
            checked={checked}
            onChange={({ checked }) => onChange(checked)}
            label={
                hasWarnings
                    ? i18n.t(
                          'I have reviewed all inspection answers, including the highlighted changes.'
                      )
                    : i18n.t('I have reviewed all inspection answers.')
            }
        />
    </div>
)

// Keep navigation buttons and their feedback together.
export const ReviewActions = ({
    showContinue = true,
    onBack,
    onContinue,
    canContinue,
    checkedAnswers,
    hasWarnings,
}) => {
    const confirmationMessage = getConfirmationMessage({
        checkedAnswers,
        hasWarnings,
    })
    return (
        <footer className={classes.actions}>
            <Button secondary icon={<IconArrowLeft16 />} onClick={onBack}>
                {i18n.t('Back to resource count')}
            </Button>
            {showContinue && (
                <div className={classes.continueAction}>
                    {confirmationMessage && (
                        <div
                            className={classes.continueFeedback}
                            role="status"
                            aria-live="polite"
                        >
                            <span
                                className={classes.detailIcon}
                                aria-hidden="true"
                            >
                                <IconInfo16 />
                            </span>
                            <Help>{confirmationMessage}</Help>
                        </div>
                    )}
                    <Button
                        primary
                        disabled={!canContinue}
                        onClick={onContinue}
                    >
                        {i18n.t('Continue to report')}
                    </Button>
                </div>
            )}
        </footer>
    )
}
