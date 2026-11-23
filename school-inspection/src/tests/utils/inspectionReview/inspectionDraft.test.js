// Check that unsaved answers are restored only for the matching school.
// Check that unsaved answers stay with the correct school.
import {
    createDraftInspection,
    getInspectionDraft,
} from '../../../utils/inspectionReview/inspectionDraft.js'

const draft = {
    schoolId: 'school-a',
    school: { id: 'school-a', displayName: 'School A' },
    occurredAt: '2026-11-16',
    inspectionType: 'routine',
    values: {
        count: '0',
        available: 'false',
        condition: '3',
        empty: '',
        missing: undefined,
    },
    resourceValues: { books: '150', learnerDesks: '0' },
    resourceScenario: 'empty',
}

test('restores both sets of local answers for the matching school', () => {
    const restored = getInspectionDraft({ inspectionDraft: draft }, 'school-a')
    expect(restored.values).toEqual(draft.values)
    expect(restored.resourceValues).toEqual({ books: '150', learnerDesks: '0' })
    expect(restored.occurredAt).toBe('2026-11-16')
})

test('does not reuse another school draft or crash for missing navigation state', () => {
    expect(
        getInspectionDraft({ inspectionDraft: draft }, 'school-b')
    ).toBeNull()
    expect(getInspectionDraft(null, undefined)).toBeNull()
    expect(
        getInspectionDraft(
            { inspectionDraft: { ...draft, school: { id: 'school-b' } } },
            'school-a'
        )
    ).toBeNull()
})

test('maps the draft into the comparison model without inventing a saved event ID', () => {
    const current = createDraftInspection(draft, 'program', 'stage')
    expect(current).toMatchObject({
        event: null,
        orgUnit: 'school-a',
        program: 'program',
        programStage: 'stage',
        status: 'DRAFT',
        occurredAt: draft.occurredAt,
    })
    expect(current.dataValues).toEqual([
        { dataElement: 'count', value: '0' },
        { dataElement: 'available', value: 'false' },
        { dataElement: 'condition', value: '3' },
    ])
})
