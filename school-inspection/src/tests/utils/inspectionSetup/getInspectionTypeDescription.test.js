// Check simple explanations for available and unavailable follow-up.
import { getInspectionTypeDescription } from '../../../utils/inspectionSetup/getInspectionTypeDescription.js'

// Show a short reason for each state without inventing a waiting period.
test.each([
    [undefined, 'Checking previous inspections'],
    [{ state: 'loading' }, 'Checking previous inspections'],
    [{ state: 'none' }, 'first recorded inspection'],
    [{ state: 'error' }, 'inspection history could not be loaded'],
    [{ state: 'recorded', date: null }, 'previous inspection date is missing'],
    [
        { state: 'recorded', date: '2026-01-10', followUpPossible: true },
        'Follow-up is recommended',
    ],
    [
        { state: 'recorded', date: '2026-01-10', followUpPossible: false },
        'Earlier answers are available in Review',
    ],
])('explains the available type for %j', (inspection, message) => {
    expect(getInspectionTypeDescription(inspection)).toContain(message)
})
