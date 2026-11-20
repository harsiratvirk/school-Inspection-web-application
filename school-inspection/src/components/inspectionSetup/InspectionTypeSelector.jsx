import i18n from '@dhis2/d2-i18n'
import { Radio, Tag } from '@dhis2/ui'
import React from 'react'
import classes from './InspectionTypeSelector.module.css'

// Compact choices shown when the inspector presses Change.
const InspectionTypeSelector = ({ value, onChange, inspection }) => {
    const followUpAvailable =
        inspection?.state === 'recorded' && inspection.followUpPossible === true
    // If the follow-up inspection is not available, the selected value is forced to 'routine'.
    const selectedValue = followUpAvailable ? value : 'routine'
    return (
        <fieldset
            className={classes.fieldset}
            aria-label={i18n.t('Inspection type')}
        >
            <div className={classes.options}>
                {['follow-up', 'routine'].map((type) => (
                    <Radio
                        key={type}
                        className={`${classes.option} ${selectedValue === type ? classes.selected : ''}`}
                        name="inspectionType"
                        value={type}
                        checked={selectedValue === type}
                        disabled={type === 'follow-up' && !followUpAvailable}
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
                                        ? i18n.t(
                                              'Check changes since the last visit.'
                                          )
                                        : i18n.t(
                                              'Review the overall condition of the school.'
                                          )}
                                </span>
                            </span>
                        }
                    />
                ))}
            </div>
        </fieldset>
    )
}

export default InspectionTypeSelector
