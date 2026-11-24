import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../api/config.js'
import { loadCompletedInspection } from '../../api/loadCompletedInspection.js'

const selection = { eventId: 'Abc12345678', schoolId: 'Shc3qNhrPAz' }
const inspection = {
    event: selection.eventId,
    orgUnit: selection.schoolId,
    program: SCHOOL_INSPECTION_PROGRAM,
    programStage: SCHOOL_INSPECTION_STAGE,
    status: 'COMPLETED',
    dataValues: [{ dataElement: 'ya5SyA5hej4', value: '12' }],
}

// Only the API boundary is simulated; real validation handles the response.
const engineFor = (value) => ({
    query: jest.fn().mockResolvedValue({ inspection: value }),
})

test('loads the exact completed inspection selected by the user', async () => {
    const engine = engineFor(inspection)
    await expect(loadCompletedInspection(engine, selection)).resolves.toEqual(
        inspection
    )
    expect(engine.query).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({ variables: { eventId: selection.eventId } })
    )
})

test('rejects another school, visit, program, stage or unfinished/deleted event', async () => {
    for (const change of [
        { orgUnit: 'OtherSchool' },
        { event: 'Other123456' },
        { program: 'Other123456' },
        { programStage: 'Other123456' },
        { status: 'ACTIVE' },
        { deleted: true },
    ]) {
        await expect(
            loadCompletedInspection(
                engineFor({ ...inspection, ...change }),
                selection
            )
        ).rejects.toThrow('does not match the selected visit')
    }
})

test('keeps a network failure as an error instead of returning an empty inspection', async () => {
    const engine = {
        query: jest.fn().mockRejectedValue(new Error('Connection lost')),
    }
    await expect(loadCompletedInspection(engine, selection)).rejects.toThrow(
        'Connection lost'
    )
})
