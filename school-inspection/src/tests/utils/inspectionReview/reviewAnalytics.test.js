// Check that analytics includes the exact visit being reviewed.
import { groupVisitsBySchool } from '../../../utils/analytics/inspectionHistory.js'
import { prepareReviewAnalytics } from '../../../utils/analytics/reviewAnalytics.js'

const visit = (eventId, date, value) => ({
    eventId,
    date,
    values: { count: value },
})
const school = { id: 'school', displayName: 'Chosen school' }
const current = {
    event: 'selected',
    orgUnit: 'school',
    occurredAt: '2026-03-10',
    dataValues: [{ dataElement: 'count', value: '7' }],
}
const history = {
    visitsBySchool: {
        school: [
            visit('old', '2025-09-10', '3'),
            visit('selected', '2026-03-10', '99'),
            visit('same-day', '2026-03-10', '80'),
            visit('newer', '2026-11-10', '100'),
        ],
        peer: [
            visit('peer-old', '2026-01-10', '4'),
            visit('peer-new', '2026-10-10', '90'),
        ],
    },
    schools: [school, { id: 'peer', displayName: 'Other school' }],
    learners: {},
}

// The graph must use the exact review answers, including during backdated registration.
test('uses the selected saved event and excludes newer, same-day and duplicate events', () => {
    const result = prepareReviewAnalytics(current, school, history)
    expect(result.visits.map(({ date }) => date)).toEqual([
        '2025-09-10',
        '2026-03-10',
    ])
    expect(result.visits[1].values.count).toBe('7')
    expect(result.clusterSchools[0].values.count).toBe('4')
    expect(result.school).toEqual(school)
})

// An unsaved draft is also a visit; it must not be replaced by the latest saved record.
test('supports unsaved answers and empty history without adding example figures', () => {
    const draft = { ...current, event: null }
    const result = prepareReviewAnalytics(draft, school, {
        visitsBySchool: {},
        schools: [],
        learners: {},
    })
    expect(result.visits).toEqual([
        { date: '2026-03-10', values: { count: '7' } },
    ])
    expect(result.clusterSchools).toEqual([])
})

// Charts must compare against the same source as the answer tables, including same-day visits.
test('orders same-day history by creation time and respects the pinned Review source', () => {
    const events = [
        {
            event: 'first',
            orgUnit: school.id,
            occurredAt: '2026-03-10',
            createdAt: '2026-03-10T08:00:00Z',
            dataValues: [],
        },
        {
            event: 'latest',
            orgUnit: school.id,
            occurredAt: '2026-03-10',
            createdAt: '2026-03-10T12:00:00Z',
            dataValues: [],
        },
        {
            event: 'middle',
            orgUnit: school.id,
            occurredAt: '2026-03-10',
            createdAt: '2026-03-10T10:00:00Z',
            dataValues: [],
        },
    ]
    const visitsBySchool = groupVisitsBySchool(events)
    expect(visitsBySchool[school.id].map(({ eventId }) => eventId)).toEqual([
        'first',
        'middle',
        'latest',
    ])
    const draft = { ...current, event: null }
    const result = prepareReviewAnalytics(draft, school, {
        ...history,
        visitsBySchool,
        reference: events[2],
    })
    expect(result.visits.slice(0, -1).map(({ eventId }) => eventId)).toEqual([
        'first',
        'middle',
    ])
    expect(
        prepareReviewAnalytics(draft, school, {
            ...history,
            visitsBySchool,
            reference: null,
        }).visits
    ).toHaveLength(1)
})
