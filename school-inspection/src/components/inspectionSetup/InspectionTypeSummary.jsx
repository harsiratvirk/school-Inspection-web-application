import i18n from '@dhis2/d2-i18n'
import { Button, IconCheckmark16, IconInfo24, Tag } from '@dhis2/ui'
import React, { useId, useState } from 'react'
import { getInspectionTypeDescription } from '../../utils/inspectionSetup/getInspectionTypeDescription.js'
import InspectionTypeSelector from './InspectionTypeSelector.jsx'
import classes from './SchoolInspectionSetup.module.css'

// Show the selected type first; reveal the existing choices only when requested.
const InspectionTypeSummary = ({ inspection, value, onChange }) => {
    const [expanded, setExpanded] = useState(false)
    const optionsId = useId()
    const available = inspection.followUpPossible === true
    let description = getInspectionTypeDescription(inspection, value)
    if (available) {
        description =
            value === 'follow-up'
                ? i18n.t(
                      'The last inspection was within six months of this visit.'
                  )
                : i18n.t('A routine inspection checks the whole school.')
    } else if (inspection.state === 'none') {
        description = i18n.t(
            'There is no earlier inspection. A routine inspection is selected.'
        )
    } else if (
        inspection.state === 'recorded' &&
        inspection.date &&
        !available
    ) {
        description = i18n.t(
            'The last inspection was more than six months before this visit. A routine inspection is selected.'
        )
    }
    return (
        <section
            className={classes.setupSection}
            aria-labelledby={`${optionsId}-heading`}
        >
            <h3 id={`${optionsId}-heading`} className={classes.sectionHeading}>
                {i18n.t('Inspection type')}
            </h3>
            {available && expanded ? (
                <div id={optionsId} className={classes.sectionContent}>
                    <InspectionTypeSelector
                        compact
                        inspection={inspection}
                        value={value}
                        onChange={(type) => {
                            onChange(type)
                            setExpanded(false)
                        }}
                    />
                    <div className={classes.closeChoices}>
                        <Button small onClick={() => setExpanded(false)}>
                            {i18n.t('Close choices')}
                        </Button>
                    </div>
                </div>
            ) : (
                <div
                    className={`${classes.sectionContent} ${classes.typePanel}`}
                >
                    <span className={classes.typeIcon} aria-hidden="true">
                        <IconInfo24 />
                    </span>
                    <div className={classes.panelContent}>
                        <div className={classes.typeHeading}>
                            <Tag
                                neutral
                                icon={
                                    inspection.state === 'recorded' ||
                                    inspection.state === 'none' ? (
                                        <IconCheckmark16 />
                                    ) : undefined
                                }
                            >
                                {value === 'follow-up'
                                    ? i18n.t('Follow-up inspection')
                                    : i18n.t('Routine inspection')}
                            </Tag>
                            {available && (
                                <Button
                                    small
                                    aria-expanded={false}
                                    aria-controls={optionsId}
                                    onClick={() => setExpanded(true)}
                                >
                                    {i18n.t('Change')}
                                </Button>
                            )}
                        </div>
                        <p className={classes.supportingText}>{description}</p>
                    </div>
                </div>
            )}
        </section>
    )
}
export default InspectionTypeSummary
