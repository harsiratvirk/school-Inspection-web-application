// Check school priority and alphabetical ordering for each history state.
// Test cases for sortSchools.js, which sorts schools by inspection history and name.
// Uses Jest in line with d2-app-scripts test.

import { prepareSchoolsWithHistory } from '../../../utils/inspectionSetup/sortSchools.js'

// Fix the reference date so priorities stay predictable whenever tests run.
// With 6 November 2026 as today, the six-month cutoff is 6 May.
const now = new Date(2026, 10, 6, 12)
// Minimal school and event fixtures keep each test focused on sorting rules.
const school = (id, displayName = id) => ({ id, displayName })
const event = (orgUnit, occurredAt, extra = {}) => ({
    orgUnit,
    occurredAt,
    status: 'COMPLETED',
    ...extra,
})
// Compare school IDs when the order matters, rather than entire school objects.
const ids = (schools, events) =>
    prepareSchoolsWithHistory(schools, events, now).map(({ id }) => id)

test('overdue schools precede follow-up schools, which precede schools without history', () => {
    // Deliberately give the overdue school a name that comes last alphabetically:
    // inspection priority must come before alphabetical ordering.
    const schools = [
        school('none', 'Alpha'),
        school('recent', 'Beta'),
        school('old', 'Zeta'),
    ]
    expect(
        ids(schools, [
            event('recent', '2026-10-01'),
            event('old', '2025-01-01'),
        ])
    ).toStrictEqual(['old', 'recent', 'none'])
})

test('sorts overdue schools oldest first and resolves equal dates alphabetically', () => {
    // The longest wait comes first. Only when visit dates match should the
    // school name decide the order within the overdue group.
    const schools = [
        school('b', 'Beta'),
        school('a', 'Alpha'),
        school('z', 'Zeta'),
    ]
    expect(
        ids(schools, [
            event('b', '2026-01-01'),
            event('a', '2026-01-01'),
            event('z', '2024-01-01'),
        ])
    ).toStrictEqual(['z', 'a', 'b'])
})

test('sorts recent and no-history groups alphabetically, independent of recent inspection date', () => {
    // Keep the two groups separate, but sort each by name. Schools with recent
    // inspections and schools with no history are sorted alphabetically within each group.
    const schools = [
        school('noneZ', 'Zeta'),
        school('recentB', 'Beta'),
        school('recentA', 'Alpha'),
        school('noneA', 'Alpha'),
    ]
    expect(
        ids(schools, [
            event('recentA', '2026-11-01'),
            event('recentB', '2026-06-01'),
        ])
    ).toStrictEqual(['recentA', 'recentB', 'noneA', 'noneZ'])
})

test('uses the latest completed inspection for each school and ignores active/deleted events', () => {
    // Only completed, non-deleted inspections count.
    // The most recent valid inspection is used.
    const schools = [school('school')]
    const sorted = prepareSchoolsWithHistory(
        schools,
        [
            event('school', '2026-10-01'),
            event('school', '2020-01-01'),
            event('school', '2026-11-01', { status: 'ACTIVE' }),
            event('school', '2026-11-02', { deleted: true }),
        ],
        now
    )
    expect(sorted[0].inspection.date).toBe('2026-10-01')
    expect(sorted[0].inspection.followUpPossible).toBe(true)
})

test('prioritises across the entire list before the first 10 schools are sliced', () => {
    // The entire list of schools is sorted before being divided into pages
    //  containing 10 schools each.
    const schools = Array.from({ length: 25 }, (_, index) =>
        school(`school${index}`, `School ${String(index).padStart(2, '0')}`)
    )
    const events = [
        event('school24', '2025-01-01'),
        event('school23', '2026-10-01'),
    ]
    expect(
        prepareSchoolsWithHistory(schools, events, now)
            .slice(0, 2)
            .map((s) => s.id)
    ).toStrictEqual(['school24', 'school23'])
    // Preparing the results should leave the original list and school untouched.
    expect(schools[0].id).toBe('school0')
    expect(schools[0].inspection).toBe(undefined)
})

test('treats the six-month boundary as follow-up, not overdue', () => {
    // Exactly six months ago still qualifies for follow-up; the day before
    // belongs in the overdue group and therefore receives higher priority.
    expect(
        ids(
            [school('boundary'), school('older')],
            [event('boundary', '2026-05-06'), event('older', '2026-05-05')]
        )
    ).toStrictEqual(['older', 'boundary'])
})

test('does not describe invalid or future dates as overdue or claim that no inspection exists', () => {
    // Unknown or future visit dates cannot establish that a school is overdue.
    const sorted = prepareSchoolsWithHistory(
        [school('future'), school('invalid'), school('none')],
        [event('future', '2027-01-01'), event('invalid', 'nonsense')],
        now
    )
    expect(sorted[0].id).toBe('none')
    expect(sorted.find((s) => s.id === 'invalid').inspection.state).toBe(
        'recorded'
    )
    expect(
        sorted.find((s) => s.id === 'future').inspection.followUpPossible
    ).toBe(false)
})

test('ignores completedAt when choosing the latest dated inspection for a school', () => {
    // Recent data entry must not outweigh a known visit date. The January visit
    // remains the latest dated inspection even if another event was completed later.
    const schools = [school('school')]
    const sorted = prepareSchoolsWithHistory(
        schools,
        [
            event('school', undefined, { completedAt: '2026-11-01' }),
            event('school', '2026-01-01', { completedAt: '2026-10-01' }),
        ],
        now
    )
    expect(sorted[0].inspection.date).toBe('2026-01-01')
    expect(sorted[0].inspection.followUpPossible).toBe(false)
})

test('a completed inspection without occurredAt stays recorded with an unavailable date', () => {
    // Missing the visit date is different from having no completed inspection.
    // Preserve that distinction and disable follow-up when eligibility is unknown.
    const sorted = prepareSchoolsWithHistory(
        [school('school')],
        [event('school', undefined, { completedAt: '2026-11-01' })],
        now
    )
    expect(sorted[0].inspection).toStrictEqual({
        state: 'recorded',
        date: null,
        followUpPossible: false,
    })
})
