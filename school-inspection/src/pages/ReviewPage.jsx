import i18n from '@dhis2/d2-i18n'
import React from 'react'

// Step 5: review all answers before submitting (placeholder, issue #2)
const ReviewPage = () => (
    <div>
        <h2>{i18n.t('Review inspection')}</h2>
        <p>
            {i18n.t('Check all answers and large changes before you submit.')}
        </p>
    </div>
)

export default ReviewPage
