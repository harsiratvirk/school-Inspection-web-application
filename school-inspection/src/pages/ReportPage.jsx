import i18n from '@dhis2/d2-i18n'
import React from 'react'

// Additional requirement 5: inspection report for head teacher approval (placeholder, issue #2)
const ReportPage = () => (
    <div>
        <h2>{i18n.t('Head teacher report')}</h2>
        <p>
            {i18n.t(
                'Findings and action points for the head teacher to approve.'
            )}
        </p>
    </div>
)

export default ReportPage
