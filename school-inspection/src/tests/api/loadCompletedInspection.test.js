// Check exact event loading and the difference between missing data and a failed request.
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../api/config.js'
import { loadCompletedInspection } from '../../api/loadCompletedInspection.js'
import { inspectionReviewQuery } from '../../api/loadInspectionReview.js'

const eventId = 'a1234567890'
const schoolId = 'Shc3qNhrPAz'
const inspection = {
    event: eventId,
    orgUnit: schoolId,
    program: SCHOOL_INSPECTION_PROGRAM,
    programStage: SCHOOL_INSPECTION_STAGE,
    status: 'COMPLETED',
    occurredAt: '2020-03-10',
    notes: [{ value: 'Repair the doors.' }],
    dataValues: [{ dataElement: 'ya5SyA5hej4', value: '6' }],
}

test('loads the selected event by ID without querying other visits or schools', async () => {
    const engine = { query: jest.fn().mockResolvedValue({ inspection }) }
    const controller = new AbortController()
    await expect(
        loadCompletedInspection(
            engine,
            { eventId, schoolId },
            controller.signal
        )
    ).resolves.toEqual(inspection)
    expect(engine.query).toHaveBeenCalledTimes(1)
    expect(engine.query).toHaveBeenCalledWith(inspectionReviewQuery, {
        variables: { eventId },
        signal: controller.signal,
    })
})

// Wrong-school and uncompleted events must never appear as the chosen visit.
test.each([
    { event: 'b1234567890' },
    { orgUnit: 'RVonF1pqAyH' },
    { status: 'ACTIVE' },
    { deleted: true },
    { program: 'OtherProgram' },
    { programStage: 'OtherStage' },
    { dataValues: undefined },
    { notes: {} },
])('rejects a mismatched or invalid response: %j', async (changes) => {
    const engine = {
        query: jest
            .fn()
            .mockResolvedValue({ inspection: { ...inspection, ...changes } }),
    }
    await expect(
        loadCompletedInspection(engine, { eventId, schoolId })
    ).rejects.toThrow()
})

test('keeps empty recorded values separate from a failed request', async () => {
    const engine = {
        query: jest.fn().mockResolvedValue({
            inspection: { ...inspection, dataValues: [], notes: [] },
        }),
    }
    await expect(
        loadCompletedInspection(engine, { eventId, schoolId })
    ).resolves.toMatchObject({ dataValues: [], notes: [] })
    engine.query.mockRejectedValueOnce(new Error('offline'))
    await expect(
        loadCompletedInspection(engine, { eventId, schoolId })
    ).rejects.toThrow('offline')
})
