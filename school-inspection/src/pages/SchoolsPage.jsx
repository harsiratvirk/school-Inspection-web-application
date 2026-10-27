import i18n from '@dhis2/d2-i18n' //using DHIS2's translation library , built on i18next
import React from 'react'
// All user-facing text is wrapped in i18n.t() so it follows the
// language the user has selected in their DHIS2 profile.


/**
 * SchoolsPage – start page of the app (route "/").
 * The inspector selects a school here before starting an inspection.
 * Placeholder created as part of the app skeleton (issue #2).
 */

const SchoolsPage = () => (
    <div>
        <h2>{i18n.t('Schools')}</h2>
        <p>{i18n.t('Select a school to start an inspection.')}</p>
    </div>
)

export default SchoolsPage