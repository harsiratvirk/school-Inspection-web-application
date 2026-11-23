// Check earlier resource counts and their years for new and existing counts.
// Check recorded years, missing values and new counts.
import {
    getResourceCountHistory,
    hasEnteredResourceCounts,
} from '../../../utils/inspectionReview/resourceCountHistory.js'

const value = (period, count, overrides = {}) => ({
    orgUnit: 'school',
    dataElement: 'desks',
    period,
    value: count,
    ...overrides,
})
const options = { schoolId: 'school', year: 2026, hasDraftCounts: true }

test('compares draft counts with the latest earlier available year, allowing gaps', () => {
    const records = getResourceCountHistory(
        {
            dataValues: [
                value('2022', '5'),
                value('2024', '4', { categoryOptionCombo: 'good' }),
                value('2024', '3', { categoryOptionCombo: 'damaged' }),
                value('2026', '99'),
                value('2027', '100'),
                value('2025', '0', { dataElement: 'books' }),
            ],
        },
        options
    )
    // Category rows are summed, and each resource keeps its own recorded years.
    expect(records.desks).toEqual({
        latest: { year: '2024', value: 7 },
        previous: { year: '2022', value: 5 },
    })
    expect(records.books.latest).toEqual({ year: '2025', value: 0 })
})

test('without draft counts, shows the latest two annual records up to the visit year', () => {
    expect(
        getResourceCountHistory(
            {
                dataValues: [
                    value('2026', '8'),
                    value('2024', '3'),
                    value('2027', '9'),
                ],
            },
            { ...options, hasDraftCounts: false }
        ).desks
    ).toEqual({
        latest: { year: '2026', value: 8 },
        previous: { year: '2024', value: 3 },
    })
})

test('ignores other schools, deleted records, nonannual periods and missing or invalid values', () => {
    const records = getResourceCountHistory(
        {
            dataValues: [
                value('2025', '50', { orgUnit: 'other-school' }),
                value('2025', '20', { deleted: true }),
                value('202501', '10'),
                value('2025', ''),
                value('2025', ' '),
                value('2025', null),
                value('2025', 'not a number'),
                value('2023', '0'),
            ],
        },
        options
    )
    expect(records.desks).toEqual({
        latest: { year: '2023', value: 0 },
        previous: undefined,
    })
    expect(records.books).toBeUndefined()
})

test('distinguishes an empty history from an unexpected API response', () => {
    expect(getResourceCountHistory({ dataValues: [] }, options)).toEqual({})
    expect(() => getResourceCountHistory({}, options)).toThrow(
        'Unexpected resource count response'
    )
})

test('only actual entries select the new-count review, including an explicit zero', () => {
    expect(hasEnteredResourceCounts(undefined)).toBe(false)
    expect(hasEnteredResourceCounts({})).toBe(false)
    expect(hasEnteredResourceCounts({ books: '', desks: null })).toBe(false)
    expect(hasEnteredResourceCounts({ books: '  ' })).toBe(false)
    expect(hasEnteredResourceCounts({ books: '0' })).toBe(true)
    expect(hasEnteredResourceCounts({ books: 0 })).toBe(true)
})
