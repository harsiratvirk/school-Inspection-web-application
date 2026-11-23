// Check six calendar months, month ends and the option to choose routine.
import {
    addSixMonths,
    isFollowUpDateEligible,
    getInspectionType,
} from '../../../utils/inspectionSetup/inspectionEligibility.js'

// Check the actual visit dates, including the exact deadline and same-day visits.
test.each([
    ['2026-01-10', '2026-01-10', true],
    ['2026-01-10', '2026-07-10', true],
    ['2026-01-10', '2026-07-11', false],
    ['2026-01-10', '2026-01-09', false],
    ['2025-08-31', '2026-02-28', true],
    ['2025-08-31', '2026-03-01', false],
])('checks the window from %s to %s', (previous, visit, eligible) => {
    expect(isFollowUpDateEligible(previous, visit)).toBe(eligible)
})

test('recommends follow-up regardless of the previous inspection type', () => {
    for (const lastType of ['routine', 'follow-up']) {
        expect(
            getInspectionType({
                state: 'recorded',
                date: '2026-04-10',
                followUpPossible: true,
                lastType,
            })
        ).toBe('follow-up')
    }
    expect(
        getInspectionType({ state: 'recorded', followUpPossible: false })
    ).toBe('routine')
    expect(getInspectionType({ state: 'none' })).toBe('routine')
})

test('adds six calendar months and clamps month-end in leap years too', () => {
    expect(addSixMonths('2026-01-10')).toBe('2026-07-10')
    expect(addSixMonths('2025-08-31')).toBe('2026-02-28')
    expect(addSixMonths('2023-08-31')).toBe('2024-02-29')
    expect(addSixMonths('2026-10-31')).toBe('2027-04-30')
})
