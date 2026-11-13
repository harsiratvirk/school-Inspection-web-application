// Displays school information, inspection status, and available actions.

import i18n from '@dhis2/d2-i18n'
import {
    Button,
    Card,
    IconArrowRight16,
    IconCalendar16,
    IconLocation16,
    Tag,
} from '@dhis2/ui'
import React from 'react'
import { getInspectionText } from '../../utils/inspectionSetup/getInspectionText.js'

const SchoolCard = ({ school, onStartInspection }) => {
    const inspection = school.inspection ?? { state: 'loading' }
    const inspectionText = getInspectionText(inspection)
    // Format the current local date as YYYY-MM-DD for inspection date comparisons.
    const now = new Date()
    const today = new Date(
        Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    )
        .toISOString()
        .slice(0, 10)
    // A routine inspection is due if no previous inspection exists,
    // or if the latest inspection is no longer eligible for follow-up.
    const routineDue =
        inspection.state === 'none' ||
        (inspection.state === 'recorded' &&
            inspection.followUpPossible === false &&
            Boolean(inspection.date) &&
            inspection.date <= today)

    return (
        <Card className="schools-page-card">
            <div className="schools-page-card-content">
                <div className="schools-page-school-info">
                    <h3>{school.displayName}</h3>
                    <p className="schools-page-detail">
                        <span
                            className="schools-page-detail-icon"
                            aria-hidden="true"
                        >
                            <IconLocation16 />
                        </span>
                        {school.districtName}
                    </p>
                    <p className="schools-page-detail" aria-live="polite">
                        <span
                            className="schools-page-detail-icon"
                            aria-hidden="true"
                        >
                            <IconCalendar16 />
                        </span>
                        {inspectionText}
                    </p>
                    {/* Clarify that demo schools are illustrative and do not save data to DHIS2. */}
                    {school.isDemo && (
                        <p>
                            {inspection.state === 'none'
                                ? i18n.t(
                                      'This fictional school demonstrates a school with no previous recorded inspection. No data is saved to DHIS2.'
                                  )
                                : i18n.t(
                                      'This fictional school demonstrates an inspection older than six months. No data is saved to DHIS2.'
                                  )}
                        </p>
                    )}
                </div>

                {/* Display inspection status and actions for eligible schools. */}
                <div className="schools-page-card-actions">
                    {/* Indicate when a follow-up inspection is available. */}
                    {school.inspectionReady && inspection.followUpPossible && (
                        <Tag neutral>{i18n.t('Follow-up possible')}</Tag>
                    )}
                    {/* Indicate when a routine inspection is due. */}
                    {school.inspectionReady && routineDue && (
                        <Tag>{i18n.t('Routine due')}</Tag>
                    )}
                    {/* Show the select school button if the school is ready for inspection */}
                    {school.inspectionReady && (
                        <Button
                            primary
                            disabled={!onStartInspection}
                            onClick={() => onStartInspection?.(school)}
                        >
                            <span className="schools-page-select-label">
                                {i18n.t('Select school')}
                                <span aria-hidden="true">
                                    <IconArrowRight16 />
                                </span>
                            </span>
                        </Button>
                    )}
                </div>
            </div>
        </Card>
    )
}

export default SchoolCard
