import i18n from '@dhis2/d2-i18n'
import React from 'react'

// Step 1 of the inspection flow: choose school, date and routine/follow-up (placeholder, issue #2)
const StartInspectionPage = () => (
    <div>
        <h2>{i18n.t('Start inspection')}</h2>
        <p>{i18n.t('Choose the school, the date and the type of visit.')}</p>
    </div>
)

export default StartInspectionPage
