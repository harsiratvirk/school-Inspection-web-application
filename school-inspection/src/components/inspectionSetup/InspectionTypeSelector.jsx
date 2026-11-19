import i18n from '@dhis2/d2-i18n'
import { Help, IconInfo24, Radio, Tag } from '@dhis2/ui'
import React, { useId } from 'react'
import { getInspectionTypeDescription } from '../../utils/inspectionSetup/getInspectionTypeDescription.js'
import classes from './InspectionTypeSelector.module.css'

// The inspection type selector allows the user to choose between a routine inspection and a follow-up inspection,
// based on the inspection history of the school.
const InspectionTypeSelector = ({
    value,
    onChange,
    inspection,
    compact = false,
}) => {
    const helpId = useId()
    const followUpAvailable =
        inspection?.state === 'recorded' && inspection.followUpPossible === true
    // If the follow-up inspection is not available, the selected value is forced to 'routine'.
    const selectedValue = followUpAvailable ? value : 'routine'
    // The description of the selected inspection type is displayed below the radio buttons.
    const description = getInspectionTypeDescription(inspection, selectedValue)

    if (compact) {
        return (
            <fieldset
                className={classes.fieldset}
                aria-label={i18n.t('Inspection type')}
            >
                <div className={classes.compactOptions}>
                    {['follow-up', 'routine'].map((type) => (
                        <Radio
                            key={type}
                            className={`${classes.option} ${classes.compactOption} ${selectedValue === type ? classes.selected : ''}`}
                            name="inspectionType"
                            value={type}
                            checked={selectedValue === type}
                            disabled={
                                type === 'follow-up' && !followUpAvailable
                            }
                            onChange={({ value }) => onChange(value)}
                            label={
                                <span className={classes.optionText}>
                                    <span className={classes.optionTitle}>
                                        {type === 'follow-up'
                                            ? i18n.t('Follow-up inspection')
                                            : i18n.t('Routine inspection')}
                                        {type === 'follow-up' &&
                                            followUpAvailable && (
                                                <Tag positive>
                                                    {i18n.t('Recommended')}
                                                </Tag>
                                            )}
                                    </span>
                                    <span className={classes.optionDescription}>
                                        {type === 'follow-up'
                                            ? i18n.t('Check changes since the last visit.')
                                            : i18n.t('Review the overall condition of the school.')}
                                    </span>
                                </span>
                            }
                        />
                    ))}
                </div>
            </fieldset>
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
