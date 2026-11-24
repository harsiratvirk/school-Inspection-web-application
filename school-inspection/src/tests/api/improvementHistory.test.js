import { createImprovementHistoryLoader } from '../../api/improvementHistory.js'
import { loadInspectionReport } from '../../api/inspectionReports.js'

jest.mock('../../api/inspectionReports.js', () => ({
    loadInspectionReport: jest.fn(),
}))
afterEach(() => jest.resetAllMocks())

const report = { eventId: 'current', schoolId: 'school' }
const item = (id) => ({
    id,
    carriedFrom: { eventId: 'previous', improvementId: id },
})

test('shares report reads between actions but counts their own carry links', async () => {
    loadInspectionReport.mockResolvedValue({
        improvements: [{ id: 1 }, { id: 2 }],
    })
    const load = createImprovementHistoryLoader({})
    const results = await Promise.all(
        [1, 2].map((id) => load({ report, item: item(id) }))
    )
    expect(results).toEqual([
        { carriedCount: 1, incomplete: false },
        { carriedCount: 1, incomplete: false },
    ])
    expect(loadInspectionReport).toHaveBeenCalledTimes(1)
    // Opening another report gets a fresh reader, not permanently cached data.
    await createImprovementHistoryLoader({})({ report, item: item(1) })
    expect(loadInspectionReport).toHaveBeenCalledTimes(2)
})

test('a failed read can be tried again', async () => {
    loadInspectionReport
        .mockRejectedValueOnce(new Error('Offline'))
        .mockResolvedValueOnce({ improvements: [{ id: 1 }] })
    const load = createImprovementHistoryLoader({})
    await expect(load({ report, item: item(1) })).rejects.toThrow('Offline')
    await expect(load({ report, item: item(1) })).resolves.toEqual({
        carriedCount: 1,
        incomplete: false,
    })
})
