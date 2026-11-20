import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Checkbox,
    Help,
    IconArrowLeft16,
    IconArrowRight16,
    IconInfo16,
} from '@dhis2/ui'
import React from 'react'
import classes from '../../pages/ReviewPage.module.css'

// Explain what the user still needs to check before continuing.
const getConfirmationMessage = ({ checkedAnswers }) => {
    if (checkedAnswers) {
        return null
    }
    return i18n.t('Press “Confirm review” to continue.')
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

// Keep the existing tab navigation next to the original confirmation feedback.
export const ReviewContinueAction = ({
    onContinue,
    canContinue,
    checkedAnswers,
}) => {
    const confirmationMessage = getConfirmationMessage({ checkedAnswers })
    return (
        <div className={classes.continueAction}>
            {confirmationMessage && (
                <div
                    className={classes.continueFeedback}
                    role="status"
                    aria-live="polite"
                >
                    <span className={classes.detailIcon} aria-hidden="true">
                        <IconInfo16 />
                    </span>
                    <Help>{confirmationMessage}</Help>
                </div>
            )}
            <Button primary disabled={!canContinue} onClick={onContinue}>
                <span className={classes.continueLabel}>
                    {i18n.t('Continue to view results')}
                    <IconArrowRight16 />
                </span>
            </Button>
        </div>
    )
}

// Back and Continue move between review tabs without leaving the page.
export const ReviewActions = ({ onBack, onContinue, disabled = false }) => (
    <footer className={classes.actions}>
        <Button secondary icon={<IconArrowLeft16 />} onClick={onBack}>
            {i18n.t('Back to check answers')}
        </Button>
        <Button primary disabled={disabled} onClick={onContinue}>
            <span className={classes.continueLabel}>
                {i18n.t('Continue to report and approval')}
                <IconArrowRight16 />
            </span>
        </Button>
    </footer>
)
