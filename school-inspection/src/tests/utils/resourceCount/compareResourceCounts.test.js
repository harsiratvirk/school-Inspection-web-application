// Check percentage changes, chosen warning limits and missing values.
// resourceCountConfig imports through the '@/' alias, which jest does not resolve
jest.mock('../../../utils/resourceCount/resourceCountConfig', () => ({
    LARGE_DECREASE_PERCENT: 20,
    LARGE_INCREASE_PERCENT: 50,
}))

import {
    COUNT_STATUS,
    compareResourceCounts,
} from '../../../utils/resourceCount/compareResourceCounts'

describe('compareResourceCounts', () => {
    it('reports no previous number as nothing to compare', () => {
        expect(compareResourceCounts(null, 5).status).toBe(
            COUNT_STATUS.NO_PREVIOUS
        )
    })

    it('reports an unchanged number as OK', () => {
        expect(compareResourceCounts(6, 6).status).toBe(COUNT_STATUS.OK)
    })

    it('flags a large decrease with percentage and difference', () => {
        expect(compareResourceCounts(60, 30)).toEqual({
            status: COUNT_STATUS.DECREASE,
            changeText: '\u221250% (\u221230)',
        })
    })

    it('flags a large increase', () => {
        expect(compareResourceCounts(210, 340).status).toBe(
            COUNT_STATUS.INCREASE
        )
    })

    it('does not flag a small change', () => {
        expect(compareResourceCounts(120, 110).status).toBe(COUNT_STATUS.OK)
    })

    it('always flags an increase from 0', () => {
        expect(compareResourceCounts(0, 3)).toEqual({
            status: COUNT_STATUS.INCREASE,
            changeText: '+3',
        })
    })
})
