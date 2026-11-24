import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../api/config.js'
import { loadInspectionHistory } from '../../api/loadInspectionHistory.js'

test('loads all pages for the selected school instead of its district', async () => {
    const event = {
        event: 'visit',
        program: SCHOOL_INSPECTION_PROGRAM,
        programStage: SCHOOL_INSPECTION_STAGE,
        status: 'COMPLETED',
        orgUnit: 'school',
    }
    const engine = {
        query: jest
            .fn()
            .mockResolvedValueOnce({
                inspections: { events: [event], pager: { pageCount: 2 } },
            })
            .mockResolvedValueOnce({
                inspections: { events: [], pager: { pageCount: 2 } },
            }),
    }
    expect(
        await loadInspectionHistory(engine, {
            orgUnitIds: ['school'],
            orgUnitMode: 'SELECTED',
        })
    ).toEqual([event])
    expect(engine.query).toHaveBeenCalledTimes(2)
    const [query, options] = engine.query.mock.calls[1]
    expect(query.inspections.params(options.variables)).toMatchObject({
        orgUnit: 'school',
        orgUnitMode: 'SELECTED',
        page: 2,
    })
})
