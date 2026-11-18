import i18n from '@dhis2/d2-i18n'
import React from 'react'
import PageTitle from '../components/pageTitle/PageTitle.jsx'

// Additional requirement 5: dashboard with indicators over time and vs. cluster (placeholder, issue #2)
const AnalyticsPage = () => (
    <div>
        <PageTitle>{i18n.t('Analytics')}</PageTitle>
        <p>
            {i18n.t('Inspection results over time, compared with the cluster.')}
        </p>
    </div>
)

export default AnalyticsPage
