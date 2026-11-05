import i18n from '@dhis2/d2-i18n'
import { Button, Card, Tag } from '@dhis2/ui'
import React from 'react'

const SchoolCard = ({ school, onStartInspection }) => (
    <Card className="schools-page-card">
        <div className="schools-page-card-content">
            <div className="schools-page-school-info">
                <h3>{school.displayName}</h3>

                <p>
                    {i18n.t('District: {{districtName}}', {
                        districtName: school.districtName,
                    })}
                </p>

                {school.inspectionText && <p>{school.inspectionText}</p>}
            </div>

            <div className="schools-page-card-actions">
                {school.statusLabel && <Tag neutral>{school.statusLabel}</Tag>}

                <Button
                    primary
                    disabled={!onStartInspection}
                    onClick={() => onStartInspection?.(school)}
                >
                    {i18n.t('Start')}
                </Button>
            </div>
        </div>
    </Card>
)

export default SchoolCard
