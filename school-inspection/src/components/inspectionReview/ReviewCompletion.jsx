import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Checkbox,
    Help,
    IconArrowLeft16,
    IconInfo16,
    IconCheckmarkCircle16,
} from '@dhis2/ui'
import React from 'react'
import classes from '../../pages/ReviewPage.module.css'

// Explain what the user still needs to check before continuing.
const getConfirmationMessage = ({
    checkedAnswers,
    checkedValues,
    hasWarnings,
}) => {
    if (!checkedAnswers && hasWarnings && !checkedValues) {
        return i18n.t(
            'Confirm the highlighted changes and the overall review to continue.'
        )
    }
    if (hasWarnings && !checkedValues) {
        return i18n.t(
            'Confirm the highlighted changes in the warning box to continue.'
        )
    }
    if (!checkedAnswers) {
        return i18n.t('Press “Confirm review” below the tables to continue.')
    }
    return i18n.t('Review complete. You can continue to the report.')
}

export const ReviewConfirmation = ({ checked, onChange, hasWarnings }) => (
    <div className={classes.confirmation}>
        <Checkbox
            name="reviewChecked"
            checked={checked}
            onChange={({ checked }) => onChange(checked)}
            label={
                <span className={classes.confirmationLabel}>
                    <strong>{i18n.t('Confirm review')}</strong>
                    <span>
                        {hasWarnings
                            ? i18n.t(
                                  'I have reviewed all inspection answers, including the highlighted changes.'
                              )
                            : i18n.t('I have reviewed all inspection answers.')}
                    </span>
                </span>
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
    checkedValues,
    hasWarnings,
}) => {
    const confirmationMessage = getConfirmationMessage({
        checkedAnswers,
        checkedValues,
        hasWarnings,
    })
    return (
        <footer className={classes.actions}>
            <Button secondary icon={<IconArrowLeft16 />} onClick={onBack}>
                {i18n.t('Back to resource count')}
            </Button>
            {showContinue && (
                <div className={classes.continueAction}>
                    <div
                        className={classes.continueFeedback}
                        role="status"
                        aria-live="polite"
                    >
                        <span className={classes.detailIcon} aria-hidden="true">
                            {canContinue ? (
                                <IconCheckmarkCircle16 />
                            ) : (
                                <IconInfo16 />
                            )}
                        </span>
                        <Help valid={canContinue}>{confirmationMessage}</Help>
                    </div>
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
