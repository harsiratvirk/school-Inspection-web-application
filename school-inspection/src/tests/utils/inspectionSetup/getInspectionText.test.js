// Check school history messages and date formatting without shifting the visit day.
// Tests for shared inspection messages and date formatting
// Uses Jest, in line with d2-app-scripts test.

import { getInspectionText } from '../../../utils/inspectionSetup/getInspectionText.js'

jest.mock('@dhis2/d2-i18n', () => ({
    language: 'en-GB',
    t: (text, values = {}) =>
        text.replace(/{{(\w+)}}/g, (_, key) => values[key]),
}))

// Only a confirmed empty history should say that no inspection was recorded.
test.each([
    [undefined, 'Loading inspection history...'],
    [{ state: 'loading' }, 'Loading inspection history...'],
    [{ state: 'error' }, 'Could not load inspection history.'],
    [{ state: 'none' }, 'No completed inspections found.'],
    [{ state: 'recorded', date: null }, 'Previous inspection date unavailable'],
])(
    'formats inspection state %p without confusing errors with no history',
    (inspection, expected) => {
        expect(getInspectionText(inspection)).toBe(expected)
    }
)

test('formats the visit date in the current language without shifting the UTC day', () => {
    expect(getInspectionText({ state: 'recorded', date: '2026-11-06' })).toBe(
        'Previous inspection: 6 Nov 2026'
    )
})
