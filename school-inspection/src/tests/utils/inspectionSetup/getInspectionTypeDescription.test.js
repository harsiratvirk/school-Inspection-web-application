// Tests for the inspection type description function.
// Uses Jest, in line with d2-app-scripts test.
import { getInspectionTypeDescription } from '../../../utils/inspectionSetup/getInspectionTypeDescription.js'

// Keep each reason distinct: missing history must not imply an older visit.
test.each([
    [undefined, 'until a previous completed inspection is confirmed'],
    [
        { state: 'loading' },
        'until a previous completed inspection is confirmed',
    ],
    [{ state: 'none' }, 'no previous inspection'],
    [{ state: 'error' }, 'inspection history could not be loaded'],
    [
        { state: 'recorded', date: null, followUpPossible: false },
        'date is unknown',
    ],
    [
        { state: 'recorded', date: '2025-01-01', followUpPossible: false },
        'Follow-up is only available if the school was inspected in the six months before the selected visit date.',
    ],
])('explains unavailable follow-up for %s', (inspection, message) => {
    expect(getInspectionTypeDescription(inspection, 'routine')).toContain(
        message
    )
})

test.each([
    ['routine', "A routine inspection checks the school's overall condition."],
    [
        'follow-up',
        ' A follow-up inspection checks what has changed since the last inspection.',
    ],
])(
    'describes the selected %s type when follow-up is available',
    (value, message) => {
        const inspection = {
            state: 'recorded',
            date: '2026-11-06',
            followUpPossible: true,
        }
        expect(getInspectionTypeDescription(inspection, value)).toBe(message)
    }
)
