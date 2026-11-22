import { getInspectionTypeDescription } from '../../../utils/inspectionSetup/getInspectionTypeDescription.js'

// Show a short reason for each state without inventing a waiting period.
test.each([
    [undefined, 'shown once the previous inspection is confirmed'],
    [{ state: 'loading' }, 'shown once the previous inspection is confirmed'],
    [{ state: 'none' }, 'no previous inspection'],
    [{ state: 'error' }, 'inspection history could not be loaded'],
    [
        { state: 'recorded', date: null },
        'date of the previous inspection is unknown',
    ],
    [
        { state: 'recorded', date: '2026-01-10', followUpPossible: true },
        'you can also choose Routine',
    ],
    [
        { state: 'recorded', date: '2026-01-10', followUpPossible: false },
        'Earlier answers can still be compared in Review',
    ],
])('explains the available type for %j', (inspection, message) => {
    expect(getInspectionTypeDescription(inspection)).toContain(message)
})
