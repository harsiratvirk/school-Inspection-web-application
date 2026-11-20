import i18n from '@dhis2/d2-i18n'
import { getVisitDateError } from '../../utils/inspectionSetup/visitDate.js'

// This fictional school is local only and has no inspection history.
export const createDemoScenarios = () => [
    {
        id: 'no-inspection',
        school: {
            id: 'demo-no-inspection',
            displayName: i18n.t('Demo school — no recorded inspection'),
            districtName: i18n.t('Demo district'),
        },
        description: i18n.t('Fictional school with no previous inspection.'),
        history: [],
    },
]

// Reuse real date validation. A valid date still has no previous inspection.
export const getDemoInspection = (visitDate) =>
    getVisitDateError(visitDate) ? { state: 'invalid-date' } : { state: 'none' }
