import i18n from '@dhis2/d2-i18n'
import { selectPreviousInspection } from '../../utils/inspectionReview/inspectionComparison.js'
import { getInspectionSummary } from '../../utils/inspectionSetup/inspectionHistory.js'
import { getVisitDateError } from '../../utils/inspectionSetup/visitDate.js'

// These fictional IDs are local fixtures, not DHIS2 organisation units or programs.
const PROGRAM = 'demo-program'
const STAGE = 'demo-stage'
export const createDemoScenarios = (now = new Date()) => {
    const oldDate = new Date(Date.UTC(now.getFullYear() - 1, now.getMonth(), 1))
        .toISOString()
        .slice(0, 10)
    return [
        {
            id: 'older-inspection',
            school: {
                id: 'demo-old-inspection',
                displayName: i18n.t('Demo school — older inspection'),
                districtName: i18n.t('Demo district'),
            },
            description: i18n.t(
                'Fictional school with an inspection older than six months.'
            ),
            history: [
                {
                    event: 'demo-old-event',
                    orgUnit: 'demo-old-inspection',
                    program: PROGRAM,
                    programStage: STAGE,
                    status: 'COMPLETED',
                    occurredAt: oldDate,
                },
            ],
        },
        {
            id: 'no-inspection',
            school: {
                id: 'demo-no-inspection',
                displayName: i18n.t('Demo school — no recorded inspection'),
                districtName: i18n.t('Demo district'),
            },
            description: i18n.t(
                'Fictional school with no previous inspection.'
            ),
            history: [],
        },
    ]
}

// Reuse the production selection and six-month rule with local events only.
export const getDemoInspection = (scenario, visitDate) => {
    if (getVisitDateError(visitDate)) {
        return { state: 'invalid-date' }
    }
    const previous = selectPreviousInspection(
        {
            event: null,
            orgUnit: scenario.school.id,
            program: PROGRAM,
            programStage: STAGE,
            occurredAt: visitDate,
        },
        scenario.history
    )
    return previous
        ? getInspectionSummary(previous, new Date(`${visitDate}T12:00:00`))
        : { state: 'none' }
}
