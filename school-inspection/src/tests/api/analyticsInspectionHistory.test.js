// Check that analytics loads real inspection history for the selected school group.
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../api/config.js'
import { loadAnalyticsHistory } from '../../api/loadAnalyticsHistory.js'

test('inspection analytics loads real events without requesting example learners', async () => {
    const event = {
        event: 'completed',
        orgUnit: 'school',
        program: SCHOOL_INSPECTION_PROGRAM,
        programStage: SCHOOL_INSPECTION_STAGE,
        status: 'COMPLETED',
        occurredAt: '2026-11-19',
        dataValues: [],
    }
    const engine = {
        query: jest.fn(async (request) => {
            if (request.school) {
                return {
                    school: {
                        id: 'school',
                        parent: { id: 'district', displayName: 'District' },
                    },
                    program: {
                        organisationUnits: [
                            { id: 'school', parent: { id: 'district' } },
                        ],
                    },
                }
            }
            if (request.inspections) {
                return { inspections: { events: [event] } }
            }
            throw new Error('Unexpected request')
        }),
    }
    const history = await loadAnalyticsHistory(engine, {
        schoolId: 'school',
        day: '2026-11-20',
    })
    expect(history.events).toEqual([event])
    expect(history.clusterName).toBe('District')
    expect(engine.query).toHaveBeenCalledTimes(2)
    expect(history).not.toHaveProperty('learners')
})
