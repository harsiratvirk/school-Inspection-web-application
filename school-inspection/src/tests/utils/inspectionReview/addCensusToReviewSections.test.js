// Check matching annual resource fields, their years and missing values.
// Check that census values match the right inspection questions.
import { CENSUS_RESOURCES } from '../../../api/config.js'
import { addCensusToReviewSections } from '../../../utils/inspectionReview/addCensusToReviewSections.js'

test('joins configured census fields using their separate IDs and keeps years and zero', () => {
    const groups = [
        {
            rows: [
                {
                    id: 'ya5SyA5hej4',
                    current: 6,
                    previous: 4,
                    needsCheck: false,
                },
                {
                    id: 'I13NTyLrHBm',
                    current: 2,
                    previous: 10,
                    needsCheck: true,
                },
                { id: 'Nvp4hIbXrzF', current: 'true', needsCheck: false },
            ],
        },
    ]
    const result = addCensusToReviewSections(groups, {
        [CENSUS_RESOURCES.classrooms]: { latest: { value: 8, year: '2024' } },
        [CENSUS_RESOURCES.toilets]: { latest: { value: 0, year: '2023' } },
        [CENSUS_RESOURCES.computerLab]: { latest: { value: 2, year: '2025' } },
    })
    expect(result[0].rows[0].census).toEqual({ value: 8, year: '2024' })
    expect(result[0].rows[1]).toMatchObject({
        census: { value: 0, year: '2023' },
        needsCheck: true,
    })
    // Facility counts are not directly comparable to inspection Yes/No answers.
    expect(result[0].rows[2].census).toBeUndefined()
    expect(groups[0].rows[0]).not.toHaveProperty('census')
})

test('distinguishes a mapped field without data from a field with no census mapping', () => {
    const [{ rows }] = addCensusToReviewSections([
        { rows: [{ id: 'ya5SyA5hej4' }, { id: 'MH2eDd7qWxR' }] },
    ])
    expect(rows[0].census).toBeNull()
    expect(rows[1].census).toBeUndefined()
})

test('decodes confirmed census availability options without confusing No with missing data', () => {
    const [{ rows }] = addCensusToReviewSections(
        [
            {
                rows: [
                    { id: 'StSl5ec9ROz' },
                    { id: 'I5QJq5pVF4N' },
                    { id: 'n9KwS4rY2HC' },
                ],
            },
        ],
        {
            jsIM64TwSUm: { latest: { value: 0, year: '2024' } },
            b0YUzqNJf5v: { latest: { value: 1, year: '2023' } },
            v02n6FHpyKe: { latest: { value: 1, year: '2025' } },
        }
    )
    expect(rows[0].census).toMatchObject({
        value: 'false',
        year: '2024',
        type: 'yesno',
    })
    expect(rows[1].census).toMatchObject({
        value: 'true',
        year: '2023',
        label: 'Drinking water',
    })
    expect(rows[2].census).toMatchObject({ value: 'true', year: '2025' })
})

test('an unexpected YesNo code must not silently become Yes or No', () => {
    const [{ rows }] = addCensusToReviewSections(
        [{ rows: [{ id: 'StSl5ec9ROz' }] }],
        {
            jsIM64TwSUm: { latest: { value: 2, year: '2024' } },
        }
    )
    expect(rows[0].census.invalid).toBe(true)
})

test('library and computer lab remain unmapped even when census counts exist', () => {
    const [{ rows }] = addCensusToReviewSections(
        [{ rows: [{ id: 'Y6DQqwTdhiZ' }, { id: 'Nvp4hIbXrzF' }] }],
        {
            L1oRLuJzDXN: { latest: { value: 0, year: '2024' } },
            [CENSUS_RESOURCES.computerLab]: {
                latest: { value: 2, year: '2025' },
            },
        }
    )
    expect(rows[0].census).toBeUndefined()
    expect(rows[1].census).toBeUndefined()
})
