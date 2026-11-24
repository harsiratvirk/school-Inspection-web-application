import { getResourceGroups } from '../../../utils/resourceCount/resourceCountConfig.js'
import { prepareStepResourceCounts } from '../../../utils/resourceCount/resourceCountStep.js'

const schoolId = 'School12345'
const year = 2026
const resources = getResourceGroups().flatMap(({ resources }) => resources)
const elements = resources.map(({ censusUid }) => ({
    id: censusUid,
    categoryCombo: {
        categoryOptionCombos: [
            { id: 'good', displayName: 'Good' },
            { id: 'poor', displayName: 'Poor' },
        ],
    },
}))
const rows = resources.flatMap(({ censusUid }) =>
    ['good', 'poor'].map((categoryOptionCombo) => ({
        orgUnit: schoolId,
        period: String(year),
        dataElement: censusUid,
        categoryOptionCombo,
        value: '0',
    }))
)
const prepare = (dataValues = rows, metadata = elements, visitYear = year) =>
    prepareStepResourceCounts(
        {
            dataValues: { dataValues },
            dataElements: { dataElements: metadata },
        },
        visitYear,
        schoolId
    )

test('any saved value skips capture, including zero and partial categories', () => {
    expect(prepare().alreadyFilled).toBe(true)
    expect(prepare([]).alreadyFilled).toBe(false)
    expect(prepare(rows.slice(0, 1)).alreadyFilled).toBe(true)
    expect(prepare([{ ...rows[0], value: '3' }]).alreadyFilled).toBe(true)
})

test('uses the visit year and exact school and category, never earlier counts', () => {
    const pastYearRows = rows.map((row) => ({ ...row, period: '2025' }))
    expect(prepare(pastYearRows, elements, 2025).alreadyFilled).toBe(true)
    expect(prepare(pastYearRows).alreadyFilled).toBe(false)
    expect(prepare(rows, elements, year - 1).alreadyFilled).toBe(false)
    for (const replacement of [
        { orgUnit: 'OtherSchool' },
        { period: '2025' },
        { categoryOptionCombo: 'unknown' },
        { value: '-1' },
        { value: '1.5' },
        { value: '' },
    ]) {
        expect(prepare([{ ...rows[0], ...replacement }]).alreadyFilled).toBe(
            false
        )
    }
})

test('missing metadata or response does not imply saved counts', () => {
    expect(prepare(rows, []).alreadyFilled).toBe(false)
    expect(
        prepareStepResourceCounts(undefined, year, schoolId).alreadyFilled
    ).toBe(false)
})
