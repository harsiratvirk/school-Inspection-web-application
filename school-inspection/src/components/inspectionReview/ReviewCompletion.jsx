import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Checkbox,
    Help,
    IconArrowLeft16,
    IconArrowRight16,
    IconFileDocument24,
    IconInfo16,
    IconCheckmarkCircle16,
} from '@dhis2/ui'
import React from 'react'
import classes from '../../pages/ReviewPage.module.css'

// Explain what the user still needs to check before continuing.
const getConfirmationMessage = ({ checkedAnswers }) => {
    if (!checkedAnswers) {
        return i18n.t('Confirm that you have reviewed the answers to continue.')
    }
    return i18n.t('Review confirmed. You can continue.')
}

export const ReviewConfirmation = ({
    checked,
    onChange,
    hasWarnings,
    children,
}) => (
    <section
        className={classes.confirmation}
        aria-labelledby="confirm-review-heading"
    >
        <header className={classes.confirmationHeader}>
            <span className={classes.confirmationIcon} aria-hidden="true">
                <IconFileDocument24 />
            </span>
            <h3 id="confirm-review-heading">{i18n.t('Confirm review')}</h3>
        </header>
        <div className={classes.confirmationBody}>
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
            {children}
        </div>
    </section>
)

// Keep the next action and its feedback inside the confirmation panel.
export const ReviewContinueAction = ({
    onContinue,
    canContinue,
    checkedAnswers,
}) => {
    const confirmationMessage = getConfirmationMessage({
        checkedAnswers,
    })
    return (
        <div className={classes.continueAction}>
            <div
                className={`${classes.continueFeedback} ${canContinue ? classes.reviewComplete : ''}`}
                role="status"
                aria-live="polite"
            >
                <span className={classes.detailIcon} aria-hidden="true">
                    {canContinue ? <IconCheckmarkCircle16 /> : <IconInfo16 />}
                </span>
                <Help valid={canContinue}>{confirmationMessage}</Help>
            </div>
            <footer className={classes.confirmationActions}>
                <Button primary disabled={!canContinue} onClick={onContinue}>
                    <span className={classes.continueLabel}>
                        {i18n.t('Continue to view results')}
                        <IconArrowRight16 />
                    </span>
                </Button>
            </footer>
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
