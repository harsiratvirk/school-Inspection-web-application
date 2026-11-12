// Component for displaying a school card with inspection information and actions.

import i18n from '@dhis2/d2-i18n'
import { Button, Card, Tag } from '@dhis2/ui'
import React from 'react'

const SchoolCard = ({ school, onStartInspection }) => {
    const inspection = school.inspection ?? { state: 'loading' }
    let inspectionText
    // Determine the inspection text based on the inspection state and date.
    switch (inspection.state) {
        case 'loading':
            inspectionText = i18n.t('Loading inspection history...')
            break
        case 'error':
            inspectionText = i18n.t('Could not load inspection history.')
            break
        case 'none':
            inspectionText = i18n.t('No recorded inspection')
            break
        default:
            inspectionText = inspection.date
                ? i18n.t('Last inspection {{date}}', {
                      date: new Intl.DateTimeFormat(i18n.language || 'en', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          timeZone: 'UTC',
                      }).format(new Date(`${inspection.date}T00:00:00Z`)),
                  })
                : i18n.t('Inspection recorded; date unavailable')
    }

    return (
        <Card className="schools-page-card">
            <div className="schools-page-card-content">
                <div className="schools-page-school-info">
                    <h3>{school.displayName}</h3>
                    <p>
                        {i18n.t('District: {{districtName}}', {
                            districtName: school.districtName,
                        })}
                    </p>
                    <div className="schools-page-availability">
                        {school.inspectionReady ? (
                            <Tag positive>{i18n.t('Inspection ready')}</Tag>
                        ) : (
                            <Tag>{i18n.t('Not available')}</Tag>
                        )}
                    </div>
                    <p aria-live="polite">{inspectionText}</p>
                    {!school.inspectionReady && (
                        <p>
                            {i18n.t(
                                'This school is not assigned to the inspection program.'
                            )}
                        </p>
                    )}
                </div>

                <div className="schools-page-card-actions">
                    {school.inspectionReady && inspection.followUpPossible && (
                        <Tag neutral>{i18n.t('Follow-up possible')}</Tag>
                    )}
                    {school.inspectionReady && (
                        <Button
                            primary
                            disabled={!onStartInspection}
                            onClick={() => onStartInspection?.(school)}
                        >
                            {i18n.t('Start Inspection')}
                        </Button>
                    )}
                </div>
            </div>
        </Card>
    )
}

export default SchoolCard
