// resourceCountConfig imports through the '@/' alias, which jest does not resolve
jest.mock('../resourceCountConfig', () => ({
    LARGE_DECREASE_PERCENT: 20,
    LARGE_INCREASE_PERCENT: 50,
}))

import { COUNT_STATUS } from '../compareResourceCounts'
import { getResourceComparison, toResourceCounts } from './resourceCounts'

const resources = [
    { id: 'desks', label: 'Desks', censusUid: 'uidDesks' },
    { id: 'books', label: 'Books', censusUid: 'uidBooks' },
    { id: 'toilets', label: 'Toilets', censusUid: 'uidToilets' },
]

describe('toResourceCounts', () => {
    it('turns census records into [previous, latest] per resource', () => {
        const census = {
            uidDesks: {
                latest: { year: '2025', value: 30 },
                previous: { year: '2024', value: 60 },
            },
            uidBooks: { latest: { year: '2025', value: 240 } },
        }
        expect(toResourceCounts(census, resources)).toEqual({
            counts: { desks: [60, 30], books: [null, 240] },
            year: 2025,
        })
    })

    it('returns null when the school has no census numbers', () => {
        expect(toResourceCounts({}, resources)).toBeNull()
        expect(toResourceCounts(undefined, resources)).toBeNull()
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
