import i18n from '@dhis2/d2-i18n'
import React from 'react'

// Step 3: the inspection form (placeholder, issue #2)
const InspectionFormPage = () => (
    <div>
        <h2>{i18n.t('Inspection form')}</h2>
        <p>{i18n.t('Register what you observe at the school.')}</p>
    </div>
)

export default InspectionFormPage