// Check that the overview table and chart use the same recorded counts and years.
import { compareResourceCounts } from '../../../utils/resourceCount/compareResourceCounts.js'
import {
    getResourceOverview,
    RESOURCE_OVERVIEW_STATUS,
} from '../../../utils/resourceCount/resourceCountOverview.js'

const resources = [
    {
        id: 'furniture',
        resources: [
            { id: 'desks', label: 'Desks', censusUid: 'desks-data' },
            { id: 'chairs', label: 'Chairs', censusUid: 'chairs-data' },
            { id: 'shelves', label: 'Shelves', censusUid: 'shelves-data' },
        ],
    },
]

test('overview and chart keep the same counts, years and missing-data distinctions', () => {
    const records = {
        'desks-data': {
            latest: { value: 20, year: '2026' },
            previous: { value: 10, year: '2024' },
        },
        'chairs-data': { latest: { value: 0, year: '2023' } },
    }
    const result = getResourceOverview(records, resources)
    const rows = result.groups[0].rows
    expect(rows[0]).toMatchObject({
        record: records['desks-data'],
        ...compareResourceCounts(10, 20),
    })
    expect(rows[1].status).toBe(RESOURCE_OVERVIEW_STATUS.ONE_RECORD)
    expect(rows[2].status).toBe(RESOURCE_OVERVIEW_STATUS.NO_DATA)
    expect(result).toMatchObject({
        flaggedCount: 1,
        comparedCount: 1,
        hasData: true,
    })
    expect(result.resourceCounts).toMatchObject({
        counts: { desks: [10, 20], chairs: [null, 0] },
        years: { desks: ['2024', '2026'], chairs: [null, '2023'] },
    })
    expect(result.resourceCounts.counts.shelves).toBeUndefined()
})

test.each([
    [0, 0],
    [0, 5],
    [10, 0],
    [10, 8],
    [10, 9],
    [10, 14],
    [10, 15],
])(
    'overview preserves shared change rules for %s to %s',
    (previous, latest) => {
        const result = getResourceOverview(
            {
                'desks-data': {
                    previous: { value: previous, year: '2025' },
                    latest: { value: latest, year: '2026' },
                },
            },
            resources
        )
        expect(result.groups[0].rows[0]).toMatchObject(
            compareResourceCounts(previous, latest)
        )
    }
)

test('no recorded resources produces no chart and no flagged comparisons', () => {
    expect(getResourceOverview({}, resources)).toMatchObject({
        flaggedCount: 0,
        comparedCount: 0,
        hasData: false,
        resourceCounts: null,
    })
})
