// Check previous-visit selection, answer matching and review warning rules.
// Check visit dates, answer matching and large-change rules.
import { SECTIONS } from '../../../api/fields.js'
import { buildReviewSections } from '../../../utils/inspectionReview/buildReviewSections.js'
import {
    getVisitDay,
    selectPreviousInspection,
    needsCountCheck,
    needsAnswerCheck,
} from '../../../utils/inspectionReview/inspectionComparison.js'

const current = {
    event: 'current',
    program: 'program',
    programStage: 'stage',
    orgUnit: 'school',
    status: 'COMPLETED',
    occurredAt: '2026-11-16',
    dataValues: [],
}
const event = (id, day, overrides = {}) => ({
    ...current,
    event: id,
    occurredAt: day,
    ...overrides,
})

test('finds the earlier visit independently of response order or later imported records', () => {
    expect(
        selectPreviousInspection(current, [
            event('newer', '2026-12-01'),
            current,
            event('older', '2025-09-01'),
            event('previous', '2026-10-15'),
            event('same-day', '2026-11-16T00:00:00.000'),
            event('other-school', '2026-11-15', { orgUnit: 'other' }),
            event('other-program', '2026-11-15', { program: 'other' }),
            event('other-stage', '2026-11-15', { programStage: 'other' }),
            event('active', '2026-11-15', { status: 'ACTIVE' }),
            event('deleted', '2026-11-15', { deleted: true }),
            event('invalid', '2026-02-30'),
        ]).event
    ).toBe('previous')
})

test('does not substitute completion dates or treat same-day visits as previous', () => {
    expect(
        selectPreviousInspection(current, [event('same', '2026-11-16')])
    ).toBeNull()
    expect(
        selectPreviousInspection(
            { ...current, occurredAt: null, completedAt: '2026-11-16' },
            [event('older', '2025-01-01')]
        )
    ).toBeNull()
    expect(getVisitDay('2026-02-30')).toBeNull()
})

test('uses visit date first, then visit time and creation time instead of event ID', () => {
    const morning = event('z', '2026-11-15', {
        createdAt: '2026-11-19T08:00:00Z',
    })
    const afternoon = event('a', '2026-11-15', {
        createdAt: '2026-11-19T12:00:00Z',
    })
    const olderImportedLater = event('newImport', '2026-11-14', {
        createdAt: '2026-11-20T12:00:00Z',
    })
    expect(
        selectPreviousInspection(current, [
            morning,
            afternoon,
            olderImportedLater,
        ])
    ).toBe(afternoon)
    const laterVisit = event('later', '2026-11-15T15:00:00Z', {
        createdAt: '2026-11-19T09:00:00Z',
    })
    expect(
        selectPreviousInspection(current, [morning, afternoon, laterVisit])
    ).toBe(laterVisit)
})

test('joins answers by data element ID and converts counts without losing zero', () => {
    const groups = buildReviewSections(
        SECTIONS,
        {
            dataValues: [
                { dataElement: 'I13NTyLrHBm', value: '0' },
                { dataElement: 'IVFiIObhvFO', value: '2' },
                { dataElement: 'I5QJq5pVF4N', value: 'false' },
            ],
        },
        { dataValues: [{ dataElement: 'I13NTyLrHBm', value: '10' }] }
    )
    const rows = groups.flatMap(({ rows }) => rows)
    expect(rows.find(({ id }) => id === 'I13NTyLrHBm')).toMatchObject({
        current: 0,
        previous: 10,
        needsCheck: true,
    })
    expect(rows.find(({ id }) => id === 'IVFiIObhvFO')).toMatchObject({
        current: '2',
        previous: null,
        type: 'condition',
    })
    expect(rows.find(({ id }) => id === 'I5QJq5pVF4N')).toMatchObject({
        current: 'false',
        previous: null,
    })
    expect(rows.find(({ id }) => id === 'ya5SyA5hej4')).toMatchObject({
        current: null,
        previous: null,
        needsCheck: false,
    })
})

test.each([
    [10, 8, false],
    [2, 10, true],
    [3, 2, false],
    [6, 4, true],
    [0, 1, true],
    [2, 0, false],
    [null, 5, false],
    [5, null, false],
])(
    'checks counts %p vs %p using the documented app assumption',
    (now, before, expected) => {
        expect(needsCountCheck(now, before)).toBe(expected)
    }
)

// The same-day rule is shared by setup, the form and Review.
test('unsaved visits include the selected day, while saved visits exclude themselves and later registrations', () => {
    const source = event('source', '2026-11-16T00:00:00.000', {
        createdAt: '2026-11-16T09:00:00.000',
    })
    const later = event('later', '2026-11-16', {
        createdAt: '2026-11-16T12:00:00Z',
    })
    const saved = { ...current, createdAt: '2026-11-16T10:00:00Z' }
    expect(selectPreviousInspection(saved, [saved, later, source])).toBe(source)
    expect(
        selectPreviousInspection({ ...current, event: null }, [later, source])
    ).toBe(later)
    expect(selectPreviousInspection(saved, [saved, later])).toBeNull()
})

test.each([
    ['false', 'true', 'yesno', true],
    ['true', 'false', 'yesno', true],
    ['true', 'true', 'yesno', false],
    [null, 'true', 'yesno', false],
    ['false', null, 'yesno', false],
    ['unknown', 'true', 'yesno', false],
    ['1', '3', 'condition', true],
    ['4', '2', 'condition', true],
    ['2', '1', 'condition', false],
    ['3', '4', 'condition', false],
    ['3', '3', 'condition', false],
    [null, '3', 'condition', false],
    ['1', null, 'condition', false],
    ['unknown', '3', 'condition', false],
    ['0', '3', 'condition', false],
    [2, 10, 'number', true],
    [10, 8, 'number', false],
])('checks %s against %s as %s: %s', (...args) => {
    const [value, previous, type, expected] = args
    expect(needsAnswerCheck(value, previous, type)).toBe(expected)
})

test('review sections flag availability and condition changes, but not missing history', () => {
    const field = SECTIONS.flatMap((section) => section.fields).find(
        (field) => field.type === 'yesno' && field.conditionId
    )
    const latest = {
        dataValues: [
            { dataElement: field.id, value: 'false' },
            { dataElement: field.conditionId, value: '1' },
        ],
    }
    const earlier = {
        dataValues: [
            { dataElement: field.id, value: 'true' },
            { dataElement: field.conditionId, value: '3' },
        ],
    }
    const rows = buildReviewSections(SECTIONS, latest, earlier).flatMap(
        (section) => section.rows
    )
    expect(rows.find((row) => row.id === field.id).needsCheck).toBe(true)
    expect(rows.find((row) => row.id === field.conditionId).needsCheck).toBe(
        true
    )
    expect(
        buildReviewSections(SECTIONS, latest, null)
            .flatMap((section) => section.rows)
            .some((row) => row.needsCheck)
    ).toBe(false)
})
