import i18n from '@dhis2/d2-i18n'
import { Button, IconFileDocument16, IconInfo24, NoticeBox } from '@dhis2/ui'
import React, { useId } from 'react'
import { useNavigate } from 'react-router'
import { useInspectionReport } from '../../hooks/useInspectionReport.js'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import FollowUpImprovements from './FollowUpImprovements.jsx'
import classes from './SchoolInspectionSetup.module.css'

// Latest recommendations and date-based visit warnings serve different purposes.
const InspectionSetupContext = ({
    schoolId,
    inspection,
    visitDate,
    latest,
    followUp,
}) => {
    const headingId = useId()
    const navigate = useNavigate()
    const previousId = inspection.previousEventId
    const latestId = latest.event?.event
    const latestDate = getVisitDay(latest.event?.occurredAt)
    const sharedReport =
        followUp?.enabled && followUp.sourceEventId === latestId
    const latestReport = useInspectionReport(
        latestId,
        schoolId,
        Boolean(latestId) && !sharedReport
    )
    const report = sharedReport ? followUp.report : latestReport
    const reportState = latest.state === 'ready' ? report.state : latest.state
    const days = inspection.date
        ? (Date.parse(`${visitDate}T00:00:00Z`) -
              Date.parse(`${inspection.date}T00:00:00Z`)) /
          86400000
        : null
    const sameDay = Boolean(inspection.sameDayEventId)
    const recent = days >= 1 && days <= 7
    const warningDay = sameDay ? visitDate : inspection.date
    const warningDate = warningDay
        ? new Intl.DateTimeFormat(
              !i18n.language || i18n.language === 'en'
                  ? 'en-GB'
                  : i18n.language,
              {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
              }
          ).format(new Date(`${warningDay}T00:00:00Z`))
        : ''
    const warningTitle = i18n.t(
        'This school was already inspected on {{date}}.',
        {
            date: warningDate,
        }
    )
    const viewVisit = (eventId) =>
        navigate(
            `/previous-inspections?schoolId=${encodeURIComponent(schoolId)}&eventId=${encodeURIComponent(eventId)}`
        )
    return (
        <>
            {(latest.state !== 'ready' || latestId) && (
                <section
                    className={classes.setupSection}
                    aria-labelledby={headingId}
                >
                    <h3 id={headingId} className={classes.sectionHeading}>
                        {i18n.t('Latest recommendations')}
                    </h3>
                    <div
                        className={`${classes.sectionContent} ${classes.recommendationPanel}`}
                    >
                        <span
                            className={classes.contextIcon}
                            aria-hidden="true"
                        >
                            <IconInfo24 />
                        </span>
                        <div className={classes.panelContent}>
                            {latestDate && (
                                <p className={classes.supportingText}>
                                    {i18n.t(
                                        'From the inspection on {{date}}.',
                                        { date: latestDate }
                                    )}
                                </p>
                            )}
                            {reportState === 'loading' && (
                                <p
                                    className={classes.supportingText}
                                    role="status"
                                >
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
                                        'Latest recommendations could not be loaded. You can still continue.'
                                    )}
                                </p>
                            )}
                            {sharedReport && followUp.review ? (
                                <FollowUpImprovements
                                    compact
                                    review={followUp.review}
                                    onChange={followUp.onChange}
                                />
                            ) : (
                                reportState === 'ready' &&
                                (report.report.improvements.length ? (
                                    <ul className={classes.recommendations}>
                                        {report.report.improvements.map(
                                            (item) => (
                                                <li key={item.id}>
                                                    {item.description}
                                                </li>
                                            )
                                        )}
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
                        {latestId && (
                            <div className={classes.previousAction}>
                                <Button
                                    small
                                    icon={<IconFileDocument16 />}
                                    onClick={() => viewVisit(latestId)}
                                >
                                    {i18n.t('View inspection')}
                                </Button>
                            </div>
                        )}
                    </div>
                </section>
            )}
            {(sameDay || recent) && (
                <NoticeBox
                    className={classes.recentWarning}
                    warning
                    title={warningTitle}
                >
                    <p>
                        {i18n.t(
                            'Please check the previous inspection to avoid entering the same information twice. You can still continue if this is a different visit.'
                        )}
                    </p>
                    <Button
                        small
                        icon={<IconFileDocument16 />}
                        onClick={() =>
                            viewVisit(inspection.sameDayEventId ?? previousId)
                        }
                    >
                        {i18n.t('View previous inspection')}
                    </Button>
                </NoticeBox>
            )}
        </>
    )
}
export default InspectionSetupContext
