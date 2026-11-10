// Component for displaying a school card with inspection information and actions.

import i18n from '@dhis2/d2-i18n'
import { Button, Card, Tag } from '@dhis2/ui'
import React from 'react'
import { getInspectionText } from '../utils/getInspectionText.js'

const SchoolCard = ({ school, onStartInspection }) => {
    const inspection = school.inspection ?? { state: 'loading' }
    const inspectionText = getInspectionText(inspection)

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
                    <p aria-live="polite">{inspectionText}</p>
                </div>

                <div className="schools-page-card-actions">
                    {inspection.followUpPossible && (
                        <Tag neutral>{i18n.t('Follow-up possible')}</Tag>
                    )}
                    <Button
                        primary
                        disabled={!onStartInspection}
                        onClick={() => onStartInspection?.(school)}
                    >
                        {i18n.t('Start Inspection')}
                    </Button>
                </div>
            </div>
        </Card>
    )
}

export default SchoolCard
