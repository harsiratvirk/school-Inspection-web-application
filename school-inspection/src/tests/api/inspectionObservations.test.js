// Check that comments stay with the draft and are included when submitting.
import { toEvent } from '../../api/submitInspection.js'
import { createDraftInspection } from '../../utils/inspectionReview/inspectionDraft.js'

const values = { count: '0', available: 'false' }
const schoolId = 'Shc3qNhrPAz'
const occurredAt = '2025-12-15'

// Observations must survive both Review and the future submission, with the chosen visit date.
test('keeps recommendations as notes in both the draft and submission payload', () => {
    const observations = '  Repair the library.\nCheck the roof.  '
    const draft = createDraftInspection(
        { schoolId, occurredAt, values, observations },
        'program',
        'stage'
    )
    const event = toEvent({
        orgUnit: schoolId,
        occurredAt,
        values,
        observations,
    })
    expect(event.occurredAt).toBe(occurredAt)
    expect(event.orgUnit).toBe(schoolId)
    expect(draft.notes).toEqual([
        { value: 'Repair the library.\nCheck the roof.' },
    ])
    expect(event.notes).toEqual(draft.notes)
    expect(event.dataValues).toEqual(draft.dataValues)
})

test('blank observations do not create an empty DHIS2 note', () => {
    expect(
        toEvent({ orgUnit: schoolId, occurredAt, values, observations: '  ' })
            .notes
    ).toEqual([])
    expect(
        createDraftInspection(
            { schoolId, occurredAt, values },
            'program',
            'stage'
        ).notes
    ).toEqual([])
})

// A padded count is still the same number, but DHIS2 needs its canonical spelling.
test.each([
    ['05', '5'],
    ['012', '12'],
    ['00', '0'],
    ['0', '0'],
    ['5', '5'],
    ['0009007199254740993', '9007199254740993'],
])('sends count %s as %s without changing the draft', (input, expected) => {
    const values = {
        ya5SyA5hej4: input,
        XIgpDhDC4Ol: input,
        I13NTyLrHBm: input,
    }
    const event = toEvent({ orgUnit: schoolId, occurredAt, values })
    expect(event.dataValues.every(({ value }) => value === expected)).toBe(true)
    expect(values.ya5SyA5hej4).toBe(input)
})

test('does not normalize Yes/No answers, condition codes or comments as counts', () => {
    const event = toEvent({
        orgUnit: schoolId,
        occurredAt,
        values: { ya5SyA5hej4: '05', I5QJq5pVF4N: 'false', SGbTS4E9ou3: '3' },
        observations: 'Check room 05.',
    })
    expect(event.dataValues).toEqual([
        { dataElement: 'ya5SyA5hej4', value: '5' },
        { dataElement: 'I5QJq5pVF4N', value: 'false' },
        { dataElement: 'SGbTS4E9ou3', value: '3' },
    ])
    expect(event.notes).toEqual([{ value: 'Check room 05.' }])
})
