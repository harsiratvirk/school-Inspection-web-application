import i18n from '@dhis2/d2-i18n'
import { Card, IconCalendar16, IconLocation16, Tag } from '@dhis2/ui'
import React from 'react'
import classes from '../../pages/ReviewPage.module.css'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'

// Show the selected school, visit date and inspection type.
const ReviewSchoolSummary = ({ school, occurredAt, inspectionType }) => (
    <Card className={classes.schoolCard}>
        <div>
            <div className={classes.schoolHeading}>
                <h2>{school.displayName}</h2>
            </div>
            <p className={classes.schoolDetail}>
                <span className={classes.detailIcon} aria-hidden="true">
                    <IconLocation16 />
                </span>
                {school.parent?.displayName ?? i18n.t('District unavailable')}
            </p>
            <p className={classes.schoolDetail}>
                <span className={classes.detailIcon} aria-hidden="true">
                    <IconCalendar16 />
                </span>
                {i18n.t('Date of visit: {{date}}', {
                    nsSeparator: false,
                    date: getVisitDay(occurredAt) ?? i18n.t('Unavailable'),
                })}
            </p>
        </div>
        {inspectionType === 'routine' && (
            <Tag neutral>{i18n.t('Routine inspection')}</Tag>
        )}
        {inspectionType === 'follow-up' && (
            <Tag neutral>{i18n.t('Follow-up inspection')}</Tag>
        )}
    </Card>
)

export default ReviewSchoolSummary
