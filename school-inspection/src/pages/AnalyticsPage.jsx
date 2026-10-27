import i18n from '@dhis2/d2-i18n'
import React from 'react'

// Additional requirement 5: dashboard with indicators over time and vs. cluster (placeholder, issue #2)
const AnalyticsPage = () => (
    <div>
        <h2>{i18n.t('Analytics')}</h2>
        <p>
            {i18n.t('Inspection results over time, compared with the cluster.')}
        </p>
    </div>
)

export default AnalyticsPage
