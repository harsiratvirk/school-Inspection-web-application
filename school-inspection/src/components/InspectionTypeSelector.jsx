import i18n from '@dhis2/d2-i18n'
import { Help, IconInfo24, Radio } from '@dhis2/ui'
import React, { useId } from 'react'
import classes from './InspectionTypeSelector.module.css'

const InspectionTypeSelector = ({ value, onChange, inspection }) => {
    const helpId = useId()
    const followUpAvailable = inspection?.state === 'recorded'
    const selectedValue = followUpAvailable ? value : 'routine'
    let description

    if (inspection?.state === 'none') {
        description = i18n.t(
            'Follow-up inspection is unavailable because this school has no recorded completed inspection. Start a routine inspection instead.'
        )
    } else if (inspection?.state === 'error') {
        description = i18n.t(
            'Follow-up inspection is unavailable because the inspection history could not be loaded. You can still start a routine inspection.'
        )
    } else if (!followUpAvailable) {
        description = i18n.t(
            'Follow-up inspection is unavailable until a previous completed inspection is confirmed. You can still start a routine inspection.'
        )
    } else {
        description =
            selectedValue === 'routine'
                ? i18n.t(
                      'A routine inspection records a general assessment of the school.'
                  )
                : i18n.t(
                      'A follow-up inspection reviews findings from a previous inspection.'
                  )
    }

    return (
        <fieldset className={classes.fieldset} aria-describedby={helpId}>
            <legend className={classes.legend}>
                {i18n.t('Type of inspection')}
            </legend>
            <div className={classes.options}>
                <Radio
                    className={`${classes.option} ${selectedValue === 'routine' ? classes.selected : ''}`}
                    name="inspectionType"
                    value="routine"
                    label={i18n.t('Routine inspection')}
                    checked={selectedValue === 'routine'}
                    onChange={({ value }) => onChange(value)}
                />
                <Radio
                    className={`${classes.option} ${selectedValue === 'follow-up' ? classes.selected : ''} ${!followUpAvailable ? classes.disabled : ''}`}
                    name="inspectionType"
                    value="follow-up"
                    label={i18n.t('Follow-up inspection')}
                    checked={selectedValue === 'follow-up'}
                    disabled={!followUpAvailable}
                    onChange={({ value }) => onChange(value)}
                />
            </div>
            <div id={helpId} className={classes.description}>
                <span className={classes.infoIcon} aria-hidden="true">
                    <IconInfo24 />
                </span>
                <Help className={classes.message}>{description}</Help>
            </div>
        </fieldset>
    )
}

export default InspectionTypeSelector
