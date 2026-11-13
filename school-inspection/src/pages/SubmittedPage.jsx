import i18n from '@dhis2/d2-i18n'
import React from 'react'

// Step 6: confirmation after submitting (placeholder, issue #2)
const SubmittedPage = () => (
    <div>
        <h2>{i18n.t('Inspection submitted')}</h2>
        <p>{i18n.t('The inspection is saved in DHIS2.')}</p>
    </div>
)

export default SubmittedPage
