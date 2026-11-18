import i18n from '@dhis2/d2-i18n'
import { NoticeBox } from '@dhis2/ui'
import React from 'react'
import classes from '../../pages/ReviewPage.module.css'
import ObservationsField from '../form/ObservationsField.jsx'

// The report stays inside Review; approval and submission are not connected yet.
const ReviewReport = ({ value, onChange }) => (
    <section
        className={classes.content}
        aria-labelledby="inspection-report-heading"
    >
        <div className={classes.sectionHeading}>
            <h2 id="inspection-report-heading">
                {i18n.t('Inspection report')}
            </h2>
            <p>
                {i18n.t(
                    'Review the findings and agree on school improvements with the head teacher.'
                )}
            </p>
        </div>
        <ObservationsField
            name="agreedActions"
            title={i18n.t('Agreed actions')}
            label={i18n.t('What improvements have you agreed on?')}
            helpText={i18n.t(
                'Write what will be done, who will do it, and when.'
            )}
            value={value}
            onChange={onChange}
            rows={6}
        />
        <NoticeBox title={i18n.t('Head teacher approval')}>
            {i18n.t(
                'Approval has not been recorded. Approval and submission will be added here.'
            )}
        </NoticeBox>
    </section>
)
export default ReviewReport
