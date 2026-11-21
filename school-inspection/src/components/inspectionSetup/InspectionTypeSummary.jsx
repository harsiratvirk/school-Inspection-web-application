import i18n from '@dhis2/d2-i18n'
import { IconFileDocument24, NoticeBox } from '@dhis2/ui'
import React, { useId } from 'react'
import {
    getInspectionTypeDescription,
    getInspectionTypeWarning,
} from '../../utils/inspectionSetup/getInspectionTypeDescription.js'
import InspectionTypeSelector from './InspectionTypeSelector.jsx'
import classes from './SchoolInspectionSetup.module.css'

// The inspector can choose either type. A warning explains when the choice breaks the cycle.
const InspectionTypeSummary = ({
    inspection,
    value,
    recommended,
    onChange,
}) => {
    const headingId = useId()
    const warning = getInspectionTypeWarning(inspection, value)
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
                {warning ? (
                    <NoticeBox
                        className={classes.typeWarning}
                        warning
                        title={i18n.t(
                            'This does not follow the inspection cycle'
                        )}
                    >
                        <p>{warning}</p>
                    </NoticeBox>
                ) : (
                    <p className={classes.supportingText}>
                        {getInspectionTypeDescription(inspection)}
                    </p>
                )}
            </div>
        </section>
    )
}
export default InspectionTypeSummary
