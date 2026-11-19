import i18n from '@dhis2/d2-i18n'
import {
    Button,
    DataTable,
    DataTableBody,
    DataTableCell,
    DataTableColumnHeader,
    DataTableHead,
    DataTableRow,
    IconCheckmarkCircle16,
    IconEdit24,
    IconFileDocument24,
    IconList24,
} from '@dhis2/ui'
import React, { useState } from 'react'
import { SECTIONS } from '../../api/fields.js'
import { getVisitDay } from '../../utils/inspectionReview/inspectionComparison.js'
import classes from './InspectionDetailsPreview.module.css'

// Report content is a labelled design example, separate from the real visit list.
const InspectionDetailsPreview = ({ inspection }) => {
    const [showReport, setShowReport] = useState(false)
    const day = getVisitDay(inspection.occurredAt)
    const improvements = [
        i18n.t('Repair two damaged classroom doors'),
        i18n.t('Check toilet facilities weekly'),
        i18n.t('Ensure clean drinking water is available'),
    ]

    return (
        <article
            className={classes.details}
            aria-labelledby="inspection-details-heading"
        >
            <h2 id="inspection-details-heading">
                {i18n.t('Visit on {{date}}', {
                    date: day ?? i18n.t('Not recorded'),
                })}
            </h2>

            <section className={classes.section}>
                <h3>
                    <span aria-hidden="true">
                        <IconEdit24 />
                    </span>
                    {i18n.t('Inspector’s comments')}
                </h3>
                <blockquote className={classes.comments}>
                    {i18n.t(
                        'Classrooms are generally in good condition, but two doors need repairs. Toilet facilities have improved since the last visit.'
                    )}
                </blockquote>
            </section>

            <section className={classes.section}>
                <h3>
                    <span aria-hidden="true">
                        <IconList24 />
                    </span>
                    {i18n.t('Agreed improvements')}
                </h3>
                <ul className={classes.improvements}>
                    {improvements.map((description) => (
                        <li key={description}>{description}</li>
                    ))}
                </ul>
                <p className={classes.approval}>
                    <span aria-hidden="true">
                        <IconCheckmarkCircle16 />
                    </span>
                    {i18n.t('Approved by head teacher {{name}}', {
                        name: i18n.t('Ola Nordmann'),
                    })}
                </p>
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
                    {/* Reuse the form questions without inventing saved answers. */}
                    {SECTIONS.map((section) => (
                        <div key={section.id} className={classes.answerGroup}>
                            <h4>{i18n.t(section.title)}</h4>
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
                                    {section.fields.map((field) => (
                                        <React.Fragment key={field.id}>
                                            <DataTableRow>
                                                <DataTableCell>
                                                    {i18n.t(field.label)}
                                                </DataTableCell>
                                                <DataTableCell>—</DataTableCell>
                                            </DataTableRow>
                                            {field.conditionId && (
                                                <DataTableRow>
                                                    <DataTableCell>
                                                        {i18n.t(
                                                            '{{resource}} condition',
                                                            {
                                                                resource:
                                                                    i18n.t(
                                                                        field.label
                                                                    ),
                                                            }
                                                        )}
                                                    </DataTableCell>
                                                    <DataTableCell>
                                                        —
                                                    </DataTableCell>
                                                </DataTableRow>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </DataTableBody>
                            </DataTable>
                        </div>
                    ))}
                </section>
            )}
        </article>
    )
}

export default InspectionDetailsPreview
