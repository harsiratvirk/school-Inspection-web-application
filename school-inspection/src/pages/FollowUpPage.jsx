import i18n from '@dhis2/d2-i18n'
import React from 'react'

// Step 2: review last visit's recommendations (follow-up only, placeholder, issue #2)
const FollowUpPage = () => (
    <div>
        <h2>{i18n.t('Follow-up on last visit')}</h2>
        <p>
            {i18n.t(
                'Check the recommendations from the last inspection with the head teacher.'
            )}
        </p>
    </div>
)

export default FollowUpPage
