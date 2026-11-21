import i18n from '@dhis2/d2-i18n'
import { Card, InputField } from '@dhis2/ui'
import React from 'react'
import { getInspectionText } from '../../utils/inspectionSetup/getInspectionText.js'
import classes from './SchoolInspectionSetup.module.css'

// Shared presentation for real inspections and local examples.
const SchoolInspectionSetup = ({
    school,
    inspection,
    inspectionText,
    visitDate,
    today,
    dateError,
    onDateChange,
    feedback,
    notice,
    typeSelector,
    visitWarning,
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
                className={`${classes.visitDate} ${classes.dateHeading}`}
                label={i18n.t('Choose visit date')}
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
            {typeSelector}
            {visitWarning}
            {feedback && <p role="status">{feedback}</p>}
            {children}
        </div>
    </Card>
)
export default SchoolInspectionSetup
