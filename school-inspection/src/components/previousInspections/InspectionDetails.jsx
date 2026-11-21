import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableColumnHeader,
    DataTableHead,
    DataTableRow,
    IconEdit24,
    IconFileDocument24,
    IconList24,
    NoticeBox,
    Tag,
} from '@dhis2/ui'
import React, { useState } from 'react'
import { SECTIONS } from '../../api/fields.js'
import { useCompletedInspection } from '../../hooks/useCompletedInspection.js'
import { useInspectionReport } from '../../hooks/useInspectionReport.js'
import { buildReviewSections } from '../../utils/inspectionReview/buildReviewSections.js'
import { formatInspectionAnswer } from '../../utils/inspectionReview/formatInspectionAnswer.js'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import { formatVisitDate } from '../../utils/inspectionSetup/visitDate.js'
import classes from './InspectionDetails.module.css'
import ResourceCountDetails from './ResourceCountDetails.jsx'
import SavedInspectionReport from './SavedInspectionReport.jsx'

// Read-only view of the completed inspection chosen in the visit list.
const InspectionDetails = ({ eventId, schoolId }) => {
    const [showReport, setShowReport] = useState(false)
    const result = useCompletedInspection(eventId, schoolId)
    const reportResult = useInspectionReport(
        eventId,
        schoolId,
        result.state === 'ready'
    )
    if (result.state === 'loading') {
        return (
            <div role="status">
                <CircularLoader small />
                {i18n.t('Loading inspection...')}
            </div>
        )
    }
    if (result.state === 'error') {
        return (
            <div role="alert">
                <NoticeBox
                    error
                    title={i18n.t('Could not load this inspection')}
                >
                    {i18n.t('Refresh the page to try again.')}
                </NoticeBox>
            </div>
        )
    }

    const { inspection } = result
    const day = getVisitDay(inspection.occurredAt)
    const comments = (inspection.notes ?? []).filter(
        (note) => typeof note?.value === 'string' && note.value.trim()
    )
    const groups = buildReviewSections(SECTIONS, inspection, null)

    return (
        <article
            className={classes.details}
            aria-labelledby="inspection-details-heading"
        >
            <h2 id="inspection-details-heading">
                {i18n.t('Visit on {{date}}', {
                    date: day ? formatVisitDate(day) : i18n.t('Not recorded'),
                })}
            </h2>
            {reportResult.state === 'ready' && (
                <Tag neutral>
                    {reportResult.report.inspectionType === 'follow-up'
                        ? i18n.t('Follow-up inspection')
                        : i18n.t('Routine inspection')}
                </Tag>
            )}
            <section className={classes.section}>
                <h3>
                    <span aria-hidden="true">
                        <IconEdit24 />
                    </span>
                    {i18n.t('Inspector’s comments')}
                </h3>
                {comments.length ? (
                    <blockquote className={classes.comments}>
                        {comments.map(({ value }, index) => (
                            <p key={index}>{value}</p>
                        ))}
                    </blockquote>
                ) : (
                    <p>{i18n.t('No comments were recorded for this visit.')}</p>
                )}
            </section>

            <section className={classes.section}>
                <h3>
                    <span aria-hidden="true">
                        <IconList24 />
                    </span>
                    {i18n.t('Agreed improvements')}
                </h3>
                <SavedInspectionReport result={reportResult} />
            </section>

            <Button
                icon={<IconFileDocument24 />}
                aria-expanded={showReport}
                aria-controls="whole-inspection-report"
                onClick={() => setShowReport(!showReport)}
            >
                {showReport
                    ? i18n.t('Hide whole report')
                    : i18n.t('Show whole report')}
            </Button>
            {showReport && (
                <section
                    id="whole-inspection-report"
                    className={classes.section}
                    aria-label={i18n.t('Inspection answers')}
                >
                    <h3>{i18n.t('Inspection answers')}</h3>
                    {groups.map((group) => (
                        <div key={group.id} className={classes.answerGroup}>
                            <h4>{i18n.t(group.title)}</h4>
                            <DataTable>
                                <DataTableHead>
                                    <DataTableRow>
                                        <DataTableColumnHeader>
                                            {i18n.t('Question')}
                                        </DataTableColumnHeader>
                                        <DataTableColumnHeader>
                                            {i18n.t('Answer')}
                                        </DataTableColumnHeader>
                                    </DataTableRow>
                                </DataTableHead>
                                <DataTableBody>
                                    {group.rows.map((row) => (
                                        <DataTableRow key={row.id}>
                                            <DataTableCell
                                                tag="th"
                                                scope="row"
                                                staticStyle
                                            >
                                                {i18n.t(row.label)}
                                            </DataTableCell>
                                            <DataTableCell staticStyle>
                                                {formatInspectionAnswer(
                                                    row.current,
                                                    row.type
                                                )}
                                            </DataTableCell>
                                        </DataTableRow>
                                    ))}
                                </DataTableBody>
                            </DataTable>
                        </div>
                    ))}
                    {/* The resource count comes last, after the school policies. */}
                    {day && (
                        <ResourceCountDetails
                            schoolId={schoolId}
                            year={Number(day.slice(0, 4))}
                        />
                    )}
                </section>
            )}
        </article>
    )
}

export default InspectionDetails
