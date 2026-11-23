// Check visit-year counts, category IDs and the shared earlier year in the inspection step.
import { CENSUS_DATA_SET } from '../../../api/config.js'
import { resourceCountStepQuery } from '../../../api/resourceCountQueries.js'
import { getResourceGroups } from '../../../utils/resourceCount/resourceCountConfig.js'
import { prepareStepResourceCounts } from '../../../utils/resourceCount/resourceCountStep.js'

const [first, second] = getResourceGroups().flatMap(
    ({ resources }) => resources
)
const record = (...args) => {
    const [resource, period, categoryOptionCombo, value] = args
    return {
        dataElement: resource.censusUid,
        period,
        categoryOptionCombo,
        value,
    }
}

test('step keeps category IDs, recorded zero and the existing shared previous year', () => {
    const data = {
        dataValues: {
            dataValues: [
                record(first, '2026', 'good', '3'),
                record(first, '2026', 'repair', '0'),
                record(first, '2024', 'good', '9'),
                record(second, '2025', 'good', '7'),
                {
                    dataElement: 'unrelated-learner-data',
                    period: '2025',
                    value: '100',
                },
            ],
        },
        dataElements: {
            dataElements: [
                {
                    id: first.censusUid,
                    categoryCombo: {
                        categoryOptionCombos: [
                            { id: 'good', displayName: 'Good' },
                            { id: 'repair', displayName: 'Needs repair' },
                        ],
                    },
                },
            ],
        },
    }
    const result = prepareStepResourceCounts(data, 2026)
    expect(result.alreadyFilled).toBe(true)
    expect(result.currentTotals[first.id]).toBe(3)
    expect(result.savedValues[first.id]).toEqual({ good: '3', repair: '0' })
    expect(result.combosByResource[first.id]).toEqual([
        { id: 'good', name: 'Good' },
        { id: 'repair', name: 'Needs repair' },
    ])
    // The step intentionally uses the latest earlier year across resources.
    expect(result.previousYear).toBe(2025)
    expect(result.counts[first.id]).toEqual([null, 3])
    expect(result.counts[second.id]).toEqual([7, null])
    expect(result.previousCombos[second.id]).toEqual({ good: 7 })
})

test('empty or still-loading responses do not invent a completed count', () => {
    const result = prepareStepResourceCounts(undefined, 2026)
    expect(result).toMatchObject({
        alreadyFilled: false,
        previousYear: null,
        previousCombos: {},
        previousTotals: {},
    })
    expect(result.currentTotals[first.id]).toBeNull()
    expect(result.savedValues[first.id]).toEqual({})
})

test('query still reads the selected school and visit year, including five earlier years', () => {
    expect(
        resourceCountStepQuery.dataValues.params({
            orgUnit: 'school',
            year: 2020,
        })
    ).toEqual({
        dataSet: CENSUS_DATA_SET,
        orgUnit: 'school',
        startDate: '2015-01-01',
        endDate: '2020-12-31',
    })
    expect(resourceCountStepQuery.dataElements.params().filter).toContain(
        first.censusUid
    )
})
