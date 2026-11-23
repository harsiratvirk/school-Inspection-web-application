// Check yearly totals while keeping recorded zero separate from missing data.
import {
    buildResourceTrendOptions,
    getResourceTrends,
} from '../../../utils/analytics/resourceTrends.js'

const resources = [{ id: 'books', label: 'Books', censusUid: 'booksUid' }]
const record = (period, value, extras = {}) => ({
    dataElement: 'booksUid',
    period,
    value,
    ...extras,
})

test('uses all recorded years and the same category totals as the comparison table', () => {
    const trends = getResourceTrends(
        [
            record('2024', '6'),
            record('2020', '0'),
            record('2022', '3'),
            record('2022', '4'),
            record('2023', '', {}),
            record('2023', null),
            record('2021', '9', { deleted: true }),
            record('202401', '2'),
            record('2023', '-1'),
            record('2023', 'invalid'),
        ],
        resources
    )
    expect(trends.books).toEqual([
        { year: 2020, value: 0 },
        { year: 2022, value: 7 },
        { year: 2024, value: 6 },
    ])
    const options = buildResourceTrendOptions(resources[0], trends.books)
    expect(options.series[0].data).toEqual([
        [2020, 0],
        [2021, null],
        [2022, 7],
        [2023, null],
        [2024, 6],
    ])
    expect(options.plotOptions.series.connectNulls).toBe(false)
})

test('supports a single recorded zero and leaves resources without data empty', () => {
    expect(getResourceTrends([], resources)).toEqual({ books: [] })
    const options = buildResourceTrendOptions(resources[0], [
        { year: 2026, value: 0 },
    ])
    expect(options.series[0].data).toEqual([[2026, 0]])
})
