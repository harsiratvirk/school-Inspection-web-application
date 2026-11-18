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
