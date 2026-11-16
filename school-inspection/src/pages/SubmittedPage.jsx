import i18n from '@dhis2/d2-i18n'
import React from 'react'
import PageTitle from '../components/pageTitle/PageTitle.jsx'

// Step 6: confirmation after submitting (placeholder, issue #2)
const SubmittedPage = () => (
    <div>
        <PageTitle>{i18n.t('Inspection submitted')}</PageTitle>
        <p>{i18n.t('The inspection is saved in DHIS2.')}</p>
    </div>
)

export default SubmittedPage
