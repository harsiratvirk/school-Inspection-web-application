// resourceCountConfig imports through the '@/' alias, which jest does not resolve
jest.mock('../../../utils/resourceCountConfig', () => ({
    LARGE_DECREASE_PERCENT: 20,
    LARGE_INCREASE_PERCENT: 50,
}))

import {
    getResourceComparison,
    toResourceCounts,
} from '../../../utils/analytics/resourceCounts.js'
import { COUNT_STATUS } from '../../../utils/compareResourceCounts.js'

const resources = [
    { id: 'desks', label: 'Desks', censusUid: 'uidDesks' },
    { id: 'books', label: 'Books', censusUid: 'uidBooks' },
    { id: 'toilets', label: 'Toilets', censusUid: 'uidToilets' },
]

const records = {
    uidDesks: {
        latest: { year: '2025', value: 60 },
        previous: { year: '2024', value: 55 },
    },
    uidBooks: { latest: { year: '2025', value: 200 } },
}

describe('toResourceCounts', () => {
    it('compares the counts typed this visit with the latest census year', () => {
        expect(
            toResourceCounts({
                records,
                values: { desks: '30', books: '', toilets: '4' },
                year: 2026,
                resources,
            })
        ).toEqual({
            counts: { desks: [60, 30], toilets: [null, 4] },
            year: 2026,
        })
    })

    it('compares the two latest census years when nothing was counted this visit', () => {
        expect(
            toResourceCounts({ records, values: {}, year: 2026, resources })
        ).toEqual({
            counts: { desks: [55, 60], books: [null, 200] },
            year: 2025,
        })
    })

    it('returns null when there is nothing to show', () => {
        expect(
            toResourceCounts({ records: {}, values: undefined, resources })
        ).toBeNull()
    })
})

describe('getResourceComparison', () => {
    it('gives previous and latest count with the same status as the resource count step', () => {
        const rows = getResourceComparison(
            { desks: [60, 30], books: [200, 210] },
            resources
        )
        expect(rows.map((row) => row.id)).toEqual(['desks', 'books'])
        expect(rows[0]).toMatchObject({ previous: 60, latest: 30 })
        expect(rows[0].status).toBe(COUNT_STATUS.DECREASE)
        expect(rows[1].status).toBe(COUNT_STATUS.OK)
    })

    it('keeps a resource without a previous count, so this year is still shown', () => {
        const rows = getResourceComparison({ toilets: [null, 4] }, resources)
        expect(rows[0]).toMatchObject({ previous: null, latest: 4 })
        expect(rows[0].status).toBe(COUNT_STATUS.NO_PREVIOUS)
    })
})
