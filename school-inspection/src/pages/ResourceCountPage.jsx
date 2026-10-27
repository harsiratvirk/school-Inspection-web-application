import i18n from '@dhis2/d2-i18n'
import React from 'react'

// Additional requirement 2: resource count with ratios and change (placeholder, issue #2)
const ResourceCountPage = () => (
    <div>
        <h2>{i18n.t('Resource count')}</h2>
        <p>
            {i18n.t(
                'Compare counted resources with the last count and the census.'
            )}
        </p>
    </div>
)

export default ResourceCountPage
