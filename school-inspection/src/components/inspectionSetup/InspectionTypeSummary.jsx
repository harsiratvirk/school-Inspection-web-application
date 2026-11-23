import i18n from '@dhis2/d2-i18n'
import { IconFileDocument24 } from '@dhis2/ui'
import React, { useId } from 'react'
import { getInspectionTypeDescription } from '../../utils/inspectionSetup/getInspectionTypeDescription.js'
import InspectionTypeSelector from './InspectionTypeSelector.jsx'
import classes from './SchoolInspectionSetup.module.css'

// Explain the date rule without warning against a valid Routine choice.
const InspectionTypeSummary = ({
    inspection,
    value,
    recommended,
    onChange,
}) => {
    const headingId = useId()
    return (
        <section className={classes.setupSection} aria-labelledby={headingId}>
            <div className={classes.sectionHeader}>
                <h3 id={headingId} className={classes.sectionHeading}>
                    <span className={classes.sectionIcon} aria-hidden="true">
                        <IconFileDocument24 />
                    </span>
                    {i18n.t('Inspection type')}
                </h3>
            </div>
            <div className={classes.sectionContent}>
                <InspectionTypeSelector
                    inspection={inspection}
                    value={value}
                    recommended={recommended}
                    onChange={onChange}
                />
                <p className={classes.supportingText}>
                    {getInspectionTypeDescription(inspection)}
                </p>
            </div>
        </section>
    )
}
export default InspectionTypeSummary
