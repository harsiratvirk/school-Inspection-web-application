import i18n from '@dhis2/d2-i18n'
import { IconCheckmarkCircle16, IconList24, NoticeBox, Tag } from '@dhis2/ui'
import React from 'react'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import FollowUpImprovements from '../inspectionSetup/FollowUpImprovements.jsx'
import ImprovementHistory from './ImprovementHistory.jsx'
import classes from './InspectionDetails.module.css'

const SavedInspectionReport = ({ result }) => {
    if (result.state === 'loading') {
        return <p role="status">{i18n.t('Loading report...')}</p>
    }
    if (result.state === 'error') {
        return (
            <NoticeBox warning title={i18n.t('Report information unavailable')}>
                {i18n.t(
                    'Inspection answers are still available. Refresh the page to try loading the report again.'
                )}
            </NoticeBox>
        )
    }
    if (result.state === 'missing') {
        return (
            <p>
                {i18n.t(
                    'No saved report information is available for this visit.'
                )}
            </p>
        )
    }
    const { report } = result
    return (
        <>
            {report.followUpReview?.items?.length > 0 && (
                <section
                    aria-label={i18n.t('Progress on previous improvements')}
                >
                    <h3>
                        <span aria-hidden="true">
                            <IconList24 />
                        </span>
                        {i18n.t('Progress on previous improvements')}
                    </h3>
                    <p className={classes.reportCaption}>
                        {i18n.t(
                            'Actions agreed during the previous inspection.'
                        )}
                    </p>
                    <FollowUpImprovements
                        compact
                        review={report.followUpReview}
                        completedLabel={i18n.t('Completed')}
                        className={classes.savedFollowUp}
                        getUnconfirmedLabel={(item) => {
                            // Only a saved source link proves that this action was kept.
                            const carried = report.improvements.some(
                                ({ carriedFrom }) =>
                                    carriedFrom?.eventId ===
                                        report.followUpReview.sourceEventId &&
                                    carriedFrom.improvementId === item.id
                            )
                            return carried
                                ? i18n.t('Carried forward')
                                : i18n.t('Not confirmed')
                        }}
                        renderAction={(item) => (
                            <ImprovementHistory
                                report={report}
                                item={item}
                                reviewed
                            />
                        )}
                    />
                </section>
            )}
            <section
                className={
                    report.followUpReview?.items?.length
                        ? classes.reportSection
                        : undefined
                }
                aria-label={i18n.t('Agreed improvements for this visit')}
            >
                <h3>
                    <span aria-hidden="true">
                        <IconList24 />
                    </span>
                    {i18n.t('Agreed improvements for this visit')}
                </h3>
                <p className={classes.reportCaption}>
                    {i18n.t('Actions to be addressed after this inspection.')}
                </p>
                {report.improvements.length ? (
                    <ul className={classes.improvements}>
                        {report.improvements.map((item) => (
                            <li key={item.id}>
                                <div className={classes.improvementSummary}>
                                    <span>{item.description}</span>
                                    <Tag>
                                        {item.carriedFrom
                                            ? i18n.t('Carried forward')
                                            : i18n.t('Not confirmed')}
                                    </Tag>
                                </div>
                                {item.dueDate && (
                                    <small>
                                        {i18n.t('Due date: {{date}}', {
                                            nsSeparator: false,
                                            date: formatVisitDate(
                                                getVisitDay(item.dueDate)
                                            ),
                                        })}
                                    </small>
                                )}
                                <ImprovementHistory
                                    report={report}
                                    item={item}
                                />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p>
                        {i18n.t(
                            'No improvements were recorded for this visit.'
                        )}
                    </p>
                )}
                <p className={classes.approval}>
                    <span aria-hidden="true">
                        <IconCheckmarkCircle16 />
                    </span>
                    {i18n.t('Approved by head teacher {{name}} on {{date}}', {
                        name: report.approval.headTeacherName,
                        date: formatVisitDate(
                            getVisitDay(report.approval.approvedAt)
                        ),
                    })}
                </p>
            </section>
        </>
    )
}
export default SavedInspectionReport
