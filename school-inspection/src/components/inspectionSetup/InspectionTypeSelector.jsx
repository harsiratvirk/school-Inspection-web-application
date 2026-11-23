import i18n from '@dhis2/d2-i18n'
import { Radio, Tag } from '@dhis2/ui'
import React from 'react'
import { canChooseFollowUp } from '../../utils/inspectionSetup/inspectionEligibility.js'
import classes from './InspectionTypeSelector.module.css'

// Routine stays available; follow-up requires a recent completed visit.
const InspectionTypeSelector = ({
    value,
    onChange,
    inspection,
    recommended,
}) => (
    <fieldset
        className={classes.fieldset}
        aria-label={i18n.t('Inspection type')}
    >
        <div className={classes.options}>
            {['follow-up', 'routine'].map((type) => (
                <Radio
                    key={type}
                    className={`${classes.option} ${value === type ? classes.selected : ''}`}
                    name="inspectionType"
                    value={type}
                    checked={value === type}
                    disabled={
                        type === 'follow-up' && !canChooseFollowUp(inspection)
                    }
                    onChange={({ value: next }) => onChange(next)}
                    label={
                        <span className={classes.optionText}>
                            <span className={classes.optionTitle}>
                                {type === 'follow-up'
                                    ? i18n.t('Follow-up inspection')
                                    : i18n.t('Routine inspection')}
                                {recommended === type && (
                                    <Tag positive>{i18n.t('Recommended')}</Tag>
                                )}
                            </span>
                            <span className={classes.optionDescription}>
                                {type === 'follow-up'
                                    ? i18n.t(
                                          'Checks what has changed since the last inspection.'
                                      )
                                    : i18n.t(
                                          'Checks the overall condition of the school.'
                                      )}
                            </span>
                        </span>
                    }
                />
            ))}
        </div>
    </fieldset>
)

export default InspectionTypeSelector
