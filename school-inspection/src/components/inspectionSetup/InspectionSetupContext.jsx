import i18n from '@dhis2/d2-i18n'
import { Button, IconFileDocument16, IconList24 } from '@dhis2/ui'
import React, { useId } from 'react'
import { useNavigate } from 'react-router'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import FollowUpImprovements from './FollowUpImprovements.jsx'
import classes from './SchoolInspectionSetup.module.css'

// Use the same reference visit for recommendations, answers and duplicate warnings.
const InspectionSetupContext = ({ schoolId, inspection, followUp }) => {
    const headingId = useId()
    const navigate = useNavigate()
    const referenceId = inspection.event?.event
    const referenceDate = getVisitDay(inspection.event?.occurredAt)
    const report = followUp.report
    const reportState =
        inspection.state === 'recorded' ? report.state : inspection.state
    const viewVisit = (eventId) =>
        navigate(
            `/previous-inspections?schoolId=${encodeURIComponent(schoolId)}&eventId=${encodeURIComponent(eventId)}`
        )
    return (
        <>
            {!['none', 'invalid-date'].includes(inspection.state) && (
                <section
                    className={classes.setupSection}
                    aria-labelledby={headingId}
                >
                    <div className={classes.sectionHeader}>
                        <h3 id={headingId} className={classes.sectionHeading}>
                            <span
                                className={classes.sectionIcon}
                                aria-hidden="true"
                            >
                                <IconList24 />
                            </span>
                            {i18n.t('Previous recommendations')}
                        </h3>
                        {referenceId && (
                            <Button
                                small
                                icon={<IconFileDocument16 />}
                                onClick={() => viewVisit(referenceId)}
                            >
                                {i18n.t('View previous inspection')}
                            </Button>
                        )}
                    </div>
                    <div className={classes.sectionContent}>
                        {referenceDate && (
                            <p className={classes.supportingText}>
                                {i18n.t('Visit on {{date}}', {
                                    date: formatVisitDate(referenceDate),
                                })}
                            </p>
                        )}
                        {reportState === 'loading' && (
                            <p className={classes.supportingText} role="status">
                                {i18n.t('Loading report...')}
                            </p>
                        )}
                        {reportState === 'missing' && (
                            <p className={classes.supportingText}>
                                {i18n.t(
                                    'No saved recommendations are available for this visit.'
                                )}
                            </p>
                        )}
                        {reportState === 'error' && (
                            <p className={classes.supportingText}>
                                {i18n.t(
                                    'Previous recommendations could not be loaded. You can still continue.'
                                )}
                            </p>
                        )}
                        {followUp.enabled && followUp.review ? (
                            <FollowUpImprovements
                                compact
                                className={classes.followUpList}
                                review={followUp.review}
                                onChange={followUp.onChange}
                            />
                        ) : (
                            reportState === 'ready' &&
                            (report.report.improvements.length ? (
                                <ul className={classes.recommendations}>
                                    {report.report.improvements.map((item) => (
                                        <li key={item.id}>
                                            {item.description}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className={classes.supportingText}>
                                    {i18n.t(
                                        'No improvements were recorded for this visit.'
                                    )}
                                </p>
                            ))
                        )}
                    </div>
                </section>
            )}
        </>
    )
}
export default InspectionSetupContext
