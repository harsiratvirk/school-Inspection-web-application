import i18n from '@dhis2/d2-i18n'
import { Card, InputField } from '@dhis2/ui'
import React from 'react'
import { getInspectionText } from '../../utils/inspectionSetup/getInspectionText.js'
import InspectionTypeSelector from './InspectionTypeSelector.jsx'
import classes from './SchoolInspectionSetup.module.css'

// Shared presentation for real inspections and offline examples.
const SchoolInspectionSetup = ({
    school,
    inspection,
    inspectionText,
    visitDate,
    today,
    dateError,
    onDateChange,
    inspectionType,
    onTypeChange,
    feedback,
    notice,
    typeSelector,
    children,
}) => (
    <Card className={classes.card}>
        <h2 className={classes.schoolName}>{school.displayName}</h2>
        <p className={classes.schoolDetails}>
            {school.districtName && (
                <>
                    {school.districtName}
                    {' · '}
                </>
            )}
            {inspectionText ??
                getInspectionText(dateError ? school.inspection : inspection)}
        </p>
        {notice && <div className={classes.notice}>{notice}</div>}
        <div className={classes.fields}>
            <InputField
                className={`${classes.visitDate} ${typeSelector ? classes.dateHeading : ''}`}
                label={
                    typeSelector
                        ? i18n.t('Choose visit date')
                        : i18n.t('Date of visit')
                }
                name="visitDate"
                type="date"
                value={visitDate}
                max={today}
                required
                error={Boolean(dateError)}
                validationText={dateError ?? undefined}
                helpText={i18n.t('Use the date you visited the school.')}
                onChange={({ value }) => onDateChange(value)}
                inputWidth="240px"
            />
            {typeSelector ?? (
                <InspectionTypeSelector
                    value={inspectionType}
                    onChange={onTypeChange}
                    inspection={inspection}
                />
            )}
            {feedback && <p role="status">{feedback}</p>}
            {children}
        </div>
    </Card>
)
export default SchoolInspectionSetup
