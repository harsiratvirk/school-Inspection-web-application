// Local school data for demo schools, used in the school inspection setup page.
// The IDs of these demo schools are not valid in DHIS2 and should not be submitted to the server.

import i18n from '@dhis2/d2-i18n'
import { getInspectionSummary } from './inspectionHistory.js'

// School with an older inspection,
// used to demonstrate a school with a previous inspection that is no longer eligible for follow-up.
export const createDemoSchool = (now = new Date()) => {
    const occurredAt = new Date(
        Date.UTC(now.getFullYear() - 1, now.getMonth(), 1)
    ).toISOString()
    return {
        id: 'demo-old-inspection',
        displayName: i18n.t('Demo school — older inspection'),
        districtName: i18n.t('Demo district'),
        isDemo: true,
        inspectionReady: true,
        inspection: getInspectionSummary(
            { orgUnit: 'demo-old-inspection', status: 'COMPLETED', occurredAt },
            now
        ),
    }
}

// School with no previous inspection,
// used to demonstrate a school that is eligible for a routine inspection.
export const createDemoSchoolWithoutHistory = () => ({
    id: 'demo-no-inspection',
    displayName: i18n.t('Demo school — no recorded inspection'),
    districtName: i18n.t('Demo district'),
    isDemo: true,
    inspectionReady: true,
    inspection: { state: 'none' },
})
