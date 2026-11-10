// Tests for the getInspectionText function, which formats inspection history for display.
// Uses Jest in line with d2-app-scripts test.
import { getInspectionText } from './getInspectionText.js'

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
    [{ state: 'none' }, 'No recorded inspection'],
    [
        { state: 'recorded', date: null },
        'Inspection recorded; date unavailable',
    ],
])('formats inspection state %p', (inspection, expected) => {
    expect(getInspectionText(inspection)).toBe(expected)
})

test('formats the visit date using the current language and UTC calendar date', () => {
    expect(getInspectionText({ state: 'recorded', date: '2026-11-06' })).toBe(
        'Last inspection: 6 Nov 2026'
    )
})
