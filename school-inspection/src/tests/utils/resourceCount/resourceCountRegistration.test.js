// Check assignment, category matching and saved counts for the selected school and year.
import { CENSUS_RESOURCES } from '../../../api/config.js'
import {
    getRegistrationProblem,
    getResourceCombos,
    getRegistrationCounts,
    hasUnsavedEntries,
    prepareRegistration,
} from '../../../utils/resourceCount/resourceCountRegistration.js'

const schoolId = 'School12345'
const dataSet = {
    organisationUnits: [{ id: schoolId }],
    access: { data: { write: true } },
    periodType: 'Yearly',
    dataSetElements: [
        {
            dataElement: {
                id: CENSUS_RESOURCES.books,
                categoryCombo: {
                    categoryOptionCombos: [
                        { id: 'books', displayName: 'English' },
                    ],
                },
            },
        },
    ],
}
const combos = {
    books: [{ id: 'books', name: 'English' }],
    learnerDesks: [{ id: 'good' }, { id: 'bad' }],
}
const row = ([
    dataElement,
    period,
    categoryOptionCombo,
    value,
    orgUnit = schoolId,
]) => ({ dataElement, period, categoryOptionCombo, value, orgUnit })

test('registration depends on the resource dataset, not the inspection program', () => {
    expect(getRegistrationProblem(dataSet, schoolId)).toBeNull()
    expect(getResourceCombos(dataSet).books).toEqual([
        { id: 'books', name: 'English' },
    ])
    expect(getRegistrationProblem(dataSet, 'AnotherSchool')).toContain(
        'Resource counting is not available'
    )
    expect(
        getRegistrationProblem(
            { ...dataSet, access: { data: { write: false } } },
            schoolId
        )
    ).toContain('permission')
    expect(
        getRegistrationProblem({ ...dataSet, access: undefined }, schoolId)
    ).toContain('permission')
    expect(
        getRegistrationProblem({ ...dataSet, periodType: 'Monthly' }, schoolId)
    ).toContain('annual')
})

test('keeps each resource year and category, including zero, without using another school or later year', () => {
    const result = getRegistrationCounts(
        [
            row([CENSUS_RESOURCES.books, '2026', 'books', '0']),
            row([CENSUS_RESOURCES.books, '2023', 'books', '7']),
            row([CENSUS_RESOURCES.learnerDesks, '2025', 'good', '8']),
            row([CENSUS_RESOURCES.learnerDesks, '2025', 'bad', '2']),
            row([CENSUS_RESOURCES.books, '2027', 'books', '99']),
            row([
                CENSUS_RESOURCES.books,
                '2025',
                'books',
                '100',
                'OtherSchool',
            ]),
            row([CENSUS_RESOURCES.books, '2024', 'wrong-combo', '20']),
        ],
        { schoolId, year: 2026, combos }
    )
    expect(result.current.books).toEqual({ books: '0' })
    expect(result.previous.totals).toEqual({ books: 7, learnerDesks: 10 })
    expect(result.previous.years).toEqual({ books: 2023, learnerDesks: 2025 })
    expect(
        getRegistrationCounts([], { schoolId, year: 2026, combos }).previous
            .totals
    ).toEqual({})
})

test('sends only changed categories, and never interprets empty fields as deletions', () => {
    const result = prepareRegistration(
        { books: { books: '05' }, learnerDesks: { good: '8', bad: '2' } },
        { learnerDesks: { good: '8', bad: '2' } },
        combos
    )
    expect(result.changes).toEqual([
        {
            dataElement: CENSUS_RESOURCES.books,
            categoryOptionCombo: 'books',
            value: '5',
        },
    ])
    expect(result.resourceIds).toEqual(['books'])
    expect(result.totals).toEqual({ books: 5 })
    expect(
        prepareRegistration(
            { books: { books: '' } },
            { books: { books: '5' } },
            combos
        )
    ).toMatchObject({ changes: [], hasCounts: false })
    expect(
        prepareRegistration(
            { books: { books: '05' } },
            { books: { books: '5' } },
            combos
        )
    ).toMatchObject({ changes: [], hasCounts: true })
})

test('allows partial categories while rejecting invalid counts', () => {
    expect(
        prepareRegistration({ learnerDesks: { good: '3' } }, {}, combos).changes
    ).toEqual([
        {
            dataElement: CENSUS_RESOURCES.learnerDesks,
            categoryOptionCombo: 'good',
            value: '3',
        },
    ])
    expect(
        prepareRegistration(
            { learnerDesks: { good: '3', bad: '0' } },
            {},
            combos
        ).totals
    ).toEqual({ learnerDesks: 3 })
    expect(() =>
        prepareRegistration({ books: { books: '-1' } }, {}, combos)
    ).toThrow('whole numbers')
    expect(() =>
        prepareRegistration({ books: { unknown: '2' } }, {}, combos)
    ).toThrow('whole numbers')
})

test('detects unsaved entries only when a field differs from the saved count', () => {
    const saved = { desks: { good: '5' } }
    expect(hasUnsavedEntries(saved, saved)).toBe(false)
    expect(hasUnsavedEntries({ desks: { good: '' } }, saved)).toBe(false)
    expect(hasUnsavedEntries({ desks: { good: '6' } }, saved)).toBe(true)
    expect(hasUnsavedEntries({ desks: { poor: '1' } }, saved)).toBe(true)
    expect(hasUnsavedEntries({ desks: { good: '5' } }, {})).toBe(true)
})
