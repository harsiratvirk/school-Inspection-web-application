import { useDataMutation } from '@dhis2/app-runtime'
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '@/api/config'
// Data access for saving an inspection.
// Lives in src/api/ so all DHIS2 calls are in one place (Tiwana: app microarchitecture,
// data access layer). IDs come from config.js. We follow the platform's API rules:
// /api/tracker with occurredAt, as our DHIS2 2.42 instance requires.

// async=false waits for the import report, so we know at once if it was saved
const SUBMIT_MUTATION = {
    resource: 'tracker',
    type: 'create',
    params: { async: false },
    data: ({ events }) => ({ events }),
}

// One inspection = one event in the School Inspection program.
// Empty answers are left out instead of being saved as blank values.
export const toEvent = ({ orgUnit, values }) => ({
    program: SCHOOL_INSPECTION_PROGRAM,
    programStage: SCHOOL_INSPECTION_STAGE,
    orgUnit,
    occurredAt: new Date().toISOString().slice(0, 10),
    status: 'COMPLETED',
    dataValues: Object.entries(values)
        .filter(([, value]) => value !== undefined && value !== '')
        .map(([dataElement, value]) => ({ dataElement, value })),
})

// Hook used by the form page to send the inspection
export const useSubmitInspection = () => useDataMutation(SUBMIT_MUTATION)
