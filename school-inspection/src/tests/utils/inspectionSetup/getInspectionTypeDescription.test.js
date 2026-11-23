import { getInspectionTypeDescription } from '../../../utils/inspectionSetup/getInspectionTypeDescription.js'

// Show a short reason for each state without inventing a waiting period.
test.each([
    [undefined, 'Checking previous inspections'],
    [{ state: 'loading' }, 'Checking previous inspections'],
    [{ state: 'none' }, 'No previous inspection'],
    [{ state: 'error' }, 'inspection history could not be loaded'],
    [{ state: 'recorded', date: null }, 'previous visit date is unknown'],
    [
        { state: 'recorded', date: '2026-01-10', followUpPossible: true },
        'Routine is also available',
    ],
    [
        { state: 'recorded', date: '2026-01-10', followUpPossible: false },
        'compare earlier answers in Review',
    ],
])('explains the available type for %j', (inspection, message) => {
    expect(getInspectionTypeDescription(inspection)).toContain(message)
})
