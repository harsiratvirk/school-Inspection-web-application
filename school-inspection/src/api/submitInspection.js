import { useDataMutation } from '@dhis2/app-runtime'
import { getVisitDateError } from '../utils/inspectionSetup/visitDate.js'
import { SCHOOL_INSPECTION_PROGRAM, SCHOOL_INSPECTION_STAGE } from './config.js'
import { SECTIONS } from './fields.js'
// Save an inspection with the Tracker API. IDs come from config.js.

// Wait for the result so we can check whether the save succeeded.
const SUBMIT_MUTATION = {
    resource: 'tracker',
    type: 'create',
    params: { async: false, reportMode: 'FULL', importStrategy: 'CREATE' },
    data: ({ events }) => ({ events }),
}

const countFields = new Set(
    SECTIONS.flatMap(({ fields }) =>
        fields.filter(({ type }) => type === 'number').map(({ id }) => id)
    )
)

// DHIS2 rejects integer strings like "05". Strip zeros without rounding large counts.
const normalizeCount = (dataElement, value) =>
    countFields.has(dataElement) &&
    typeof value === 'string' &&
    /^\d+$/.test(value)
        ? value.replace(/^0+(?=\d)/, '')
        : value

// Build one inspection event. Leave out empty answers.
// Uses occuredAt instead of todays date to accomodate for the calendar in StartInspectionPage.
export const toEvent = ({ orgUnit, values, occurredAt, observations = '' }) => {
    const error = getVisitDateError(occurredAt)
    if (error) {
        throw new Error(error)
    }
    return {
        program: SCHOOL_INSPECTION_PROGRAM,
        programStage: SCHOOL_INSPECTION_STAGE,
        orgUnit,
        occurredAt,
        status: 'COMPLETED',
        notes: observations.trim() ? [{ value: observations.trim() }] : [],
        dataValues: Object.entries(values)
            .filter(([, value]) => value !== undefined && value !== '')
            .map(([dataElement, value]) => ({
                dataElement,
                value: normalizeCount(dataElement, value),
            })),
    }
}

// Used by the final submit button in Report and approval.
export const useSubmitInspection = () => useDataMutation(SUBMIT_MUTATION)
