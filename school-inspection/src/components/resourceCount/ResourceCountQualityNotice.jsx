import i18n from '@dhis2/d2-i18n'
import { Button } from '@dhis2/ui'
import React from 'react'
import classes from './ResourceCount.module.css'

// Optional checks belong beside the Save button, not in a report of historical gaps.
const ResourceCountQualityNotice = ({ findings, onOpen }) => {
    if (!findings.length) {
        return null
    }
    return (
        <section
            className={classes.qualitySummary}
            aria-label={i18n.t('Check before saving')}
            data-test="resource-count-quality"
        >
            <h3 className={classes.groupTitle}>
                {i18n.t('Check before saving')}
            </h3>
            <ul className={classes.qualityFindings}>
                {findings.map((finding) => (
                    <li key={finding.resourceId}>
                        <strong>{finding.label}</strong>
                        {finding.changes.length > 0 && (
                            <p>
                                {i18n.t(
                                    '{{category}} changed from {{previous}} to {{current}} since {{year}}. Check the count.',
                                    {
                                        category: finding.changes[0].label,
                                        previous: finding.changes[0].previous,
                                        current: finding.changes[0].current,
                                        year: finding.changes[0].year,
                                    }
                                )}
                            </p>
                        )}
                        {finding.missingIds.length > 0 && (
                            <p>
                                {i18n.t(
                                    'Some categories are blank. The total may be incomplete. You can still save this count.'
                                )}
                            </p>
                        )}
                        <Button
                            small
                            secondary
                            type="button"
                            onClick={() => onOpen(finding)}
                        >
                            {i18n.t('Go to {{resource}}', {
                                resource: finding.label,
                            })}
                        </Button>
                    </li>
                ))}
            </ul>
        </section>
    )
}
export default ResourceCountQualityNotice
