// Check only entered counts, keeping missing history separate from possible entry problems.
import { getResourceCountQuality } from '../../../utils/resourceCount/resourceCountQuality.js'

const options = {
    activeResourceIds: ['books'],
    combos: {
        books: [
            { id: 'english', name: 'English' },
            { id: 'maths', name: 'Mathematics' },
        ],
    },
    previous: {
        combos: { books: { english: 10, maths: 4 } },
        years: { books: 2023 },
    },
}

test('ignores historical gaps and resources the inspector has not started', () => {
    expect(getResourceCountQuality({}, options)).toEqual([])
    expect(
        getResourceCountQuality(
            { books: { english: '1' } },
            { ...options, activeResourceIds: [] }
        )
    ).toEqual([])
    expect(
        getResourceCountQuality({ books: { english: '', maths: '' } }, options)
    ).toEqual([])
})

test('a partial active count is informational; zero is recorded, not missing', () => {
    expect(
        getResourceCountQuality({ books: { english: '0' } }, options)
    ).toMatchObject([{ resourceId: 'books', missingIds: ['maths'] }])
    expect(
        getResourceCountQuality(
            { books: { english: '0', maths: '0' } },
            { ...options, previous: { combos: {} } }
        )
    ).toEqual([])
})

test('compares only matching categories using the existing thresholds, irrespective of historical age', () => {
    const findings = getResourceCountQuality(
        { books: { english: '2', maths: '4' } },
        options
    )
    expect(findings).toMatchObject([
        {
            missingIds: [],
            changes: [
                {
                    comboId: 'english',
                    previous: 10,
                    current: 2,
                    status: 'decrease',
                },
            ],
        },
    ])
    expect(
        getResourceCountQuality(
            { books: { english: '2', maths: '4' } },
            { ...options, previous: { combos: {} } }
        )
    ).toEqual([])
    expect(
        getResourceCountQuality(
            { books: { english: '9', maths: '4' } },
            options
        )
    ).toEqual([])
})

test('no comparison is invented for absent historical categories or invalid inputs', () => {
    const missing = {
        ...options,
        previous: { combos: { books: { maths: 4 } } },
    }
    expect(
        getResourceCountQuality(
            { books: { english: '1', maths: '4' } },
            missing
        )
    ).toEqual([])
    expect(
        getResourceCountQuality(
            { books: { english: '-1', maths: '4' } },
            options
        )
    ).toEqual([])
})

test('findings disappear immediately when the entered count is corrected', () => {
    expect(
        getResourceCountQuality({ books: { english: '2' } }, options)
    ).toHaveLength(1)
    expect(
        getResourceCountQuality(
            { books: { english: '10', maths: '4' } },
            options
        )
    ).toEqual([])
})
