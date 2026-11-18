import { SCHOOL_INSPECTION_STAGE } from '../../api/config.js'
import { loadAnalyticsHistory } from '../../api/loadAnalyticsHistory.js'

const event = (event, extras = {}) => ({
    event,
    orgUnit: 'school',
    occurredAt: '2026-01-01',
    status: 'COMPLETED',
    programStage: SCHOOL_INSPECTION_STAGE,
    dataValues: [],
    ...extras,
})
const metadata = {
    school: { id: 'school', parent: { id: 'new-district' } },
    program: {
        organisationUnits: [
            { id: 'school', parent: { id: 'new-district' } },
            { id: 'peer', parent: { id: 'new-district' } },
            { id: 'outside', parent: { id: 'other' } },
        ],
    },
}

// A larger dataset must not silently stop after the first page.
test('uses the actual district, reads every page and tolerates missing learner examples', async () => {
    const query = jest
        .fn()
        .mockResolvedValueOnce(metadata)
        .mockResolvedValueOnce({
            inspections: { events: [event('one')], pager: { pageCount: 2 } },
        })
        .mockResolvedValueOnce({
            inspections: {
                instances: [
                    event('two'),
                    event('deleted', { deleted: true }),
                    event('active', { status: 'ACTIVE' }),
                ],
                pager: { pageCount: 2 },
            },
        })
        .mockRejectedValueOnce(new Error('Not found'))
    const result = await loadAnalyticsHistory(
        { query },
        { schoolId: 'school', day: '2026-03-10' }
    )
    expect(query.mock.calls[1][1].variables).toMatchObject({
        districtId: 'new-district',
        page: 1,
        day: '2026-03-10',
    })
    expect(
        query.mock.calls[1][0].inspections.params(
            query.mock.calls[1][1].variables
        )
    ).toMatchObject({ orgUnit: 'new-district', orgUnitMode: 'DESCENDANTS' })
    expect(query.mock.calls[2][1].variables.page).toBe(2)
    expect(result.events.map(({ event }) => event)).toEqual(['one', 'two'])
    expect(result.schools.map(({ id }) => id)).toEqual(['school', 'peer'])
    expect(result.learners).toEqual({})
})

// Broken history is an error, rather than a school with no previous inspections.
test('rejects malformed history and never returns partial results', async () => {
    const query = jest
        .fn()
        .mockResolvedValueOnce(metadata)
        .mockResolvedValueOnce({ inspections: {} })
    await expect(
        loadAnalyticsHistory(
            { query },
            { schoolId: 'school', day: '2026-03-10' }
        )
    ).rejects.toThrow('Unexpected analytics history')
})

test('without district metadata only requests the chosen school', async () => {
    const query = jest
        .fn()
        .mockResolvedValueOnce({ ...metadata, school: { id: 'school' } })
        .mockResolvedValueOnce({ inspections: { events: [] } })
        .mockResolvedValueOnce({ learners: { school: 100 } })
    const result = await loadAnalyticsHistory(
        { query },
        { schoolId: 'school', day: '2026-03-10' }
    )
    const [request, options] = query.mock.calls[1]
    expect(request.inspections.params(options.variables)).toMatchObject({
        orgUnit: 'school',
        orgUnitMode: 'SELECTED',
    })
    expect(result.schools.map(({ id }) => id)).toEqual(['school'])
    expect(result.learners.school).toBe(100)
})
