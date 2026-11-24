import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../api/config.js'
import { toEvent } from '../../api/submitInspection.js'

// These tests prepare data only. They never submit to DHIS2.
const visit = {
    orgUnit: 'Shc3qNhrPAz',
    occurredAt: '2025-01-15',
}

test('keeps the selected school, visit date, answer IDs and comments', () => {
    expect(
        toEvent({
            ...visit,
            values: { ya5SyA5hej4: '12', I5QJq5pVF4N: 'false' },
            observations: '  Repair the doors.  ',
        })
    ).toEqual({
        program: SCHOOL_INSPECTION_PROGRAM,
        programStage: SCHOOL_INSPECTION_STAGE,
        orgUnit: visit.orgUnit,
        occurredAt: visit.occurredAt,
        status: 'COMPLETED',
        notes: [{ value: 'Repair the doors.' }],
        dataValues: [
            { dataElement: 'ya5SyA5hej4', value: '12' },
            { dataElement: 'I5QJq5pVF4N', value: 'false' },
        ],
    })
})

test('removes leading zeros and empty answers but keeps a recorded zero', () => {
    const event = toEvent({
        ...visit,
        values: {
            ya5SyA5hej4: '05',
            I13NTyLrHBm: '0',
            XIgpDhDC4Ol: '',
            I5QJq5pVF4N: undefined,
        },
        observations: '  ',
    })
    expect(event.dataValues).toEqual([
        { dataElement: 'ya5SyA5hej4', value: '5' },
        { dataElement: 'I13NTyLrHBm', value: '0' },
    ])
    expect(event.notes).toEqual([])
})

test('rejects missing, invalid and future visit dates before submission', () => {
    for (const occurredAt of [undefined, '', '2025-02-30', '9999-01-01']) {
        expect(() => toEvent({ ...visit, occurredAt, values: {} })).toThrow()
    }
})
