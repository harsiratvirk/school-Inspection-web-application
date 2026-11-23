// Check saved links between improvements without guessing from similar wording.
import { loadImprovementHistory } from '../../api/improvementHistory.js'
import { validateInspectionReport } from '../../utils/inspectionReview/inspectionReport.js'

const schoolId = 'Shc3qNhrPAz'
const makeReport = (eventId, source, done = false) => ({
    schemaVersion: 1,
    eventId,
    schoolId,
    inspectionType: source ? 'follow-up' : 'routine',
    improvements: [
        {
            id: 1,
            description: 'Repair doors',
            dueDate: '',
            ...(source && !done
                ? { carriedFrom: { eventId: source, improvementId: 1 } }
                : {}),
        },
    ],
    approval: {
        approved: true,
        headTeacherName: 'Teacher',
        approvedAt: '2026-11-23T12:00:00Z',
    },
    ...(source
        ? {
              followUpReview: {
                  sourceEventId: source,
                  sourceVisitDate:
                      source === 'a1234567890' ? '2026-09-15' : '2026-11-18',
                  visitDate: '2026-11-23',
                  items: [
                      {
                          id: 1,
                          description: 'Repair doors',
                          confirmedDone: done,
                      },
                  ],
              },
          }
        : {}),
})
const first = makeReport('a1234567890')
const second = makeReport('b1234567890', first.eventId)
const third = makeReport('c1234567890', second.eventId, true)
const engineFor = (reports) => ({
    query: jest.fn(async (_, { variables }) => ({
        report: reports[variables.eventId] ?? null,
    })),
    mutate: jest.fn(),
})

test('follows exact links across visits and includes the saved completion without writing', async () => {
    const engine = engineFor({
        [first.eventId]: first,
        [second.eventId]: second,
    })
    const result = await loadImprovementHistory(engine, {
        report: third,
        item: third.followUpReview.items[0],
        visitDate: '2026-11-23',
        reviewed: true,
    })
    expect(result).toEqual({ incomplete: false, carriedCount: 1 })
    expect(engine.query).toHaveBeenCalledTimes(2)
    expect(engine.mutate).not.toHaveBeenCalled()
})

test('old reports without links do not trigger text matching or extra reads', async () => {
    const engine = engineFor({})
    const result = await loadImprovementHistory(engine, {
        report: first,
        item: first.improvements[0],
        visitDate: '2026-09-15',
    })
    expect(result).toEqual({ incomplete: false, carriedCount: 0 })
    expect(engine.query).not.toHaveBeenCalled()
})

test('missing source preserves known history and marks it incomplete', async () => {
    const result = await loadImprovementHistory(engineFor({}), {
        report: second,
        item: second.improvements[0],
        visitDate: '2026-11-18',
    })
    expect(result.incomplete).toBe(true)
    expect(result.carriedCount).toBe(0)
})

test('reviewing without carrying an action forward does not increase its count', async () => {
    const result = await loadImprovementHistory(
        engineFor({ [first.eventId]: first }),
        {
            report: second,
            item: second.followUpReview.items[0],
            visitDate: '2026-11-18',
            reviewed: true,
        }
    )
    expect(result.carriedCount).toBe(0)
})

test('rejects cross-school sources and circular links', async () => {
    await expect(
        loadImprovementHistory(
            engineFor({
                [first.eventId]: { ...first, schoolId: 'RVonF1pqAyH' },
            }),
            {
                report: second,
                item: second.improvements[0],
                visitDate: '2026-11-18',
            }
        )
    ).rejects.toThrow()
    const cycle = makeReport(first.eventId, second.eventId)
    await expect(
        loadImprovementHistory(engineFor({ [first.eventId]: cycle }), {
            report: second,
            item: second.improvements[0],
            visitDate: '2026-11-18',
        })
    ).rejects.toThrow('Invalid improvement history link')
})

test('saved links survive validation while invalid links are rejected', () => {
    expect(
        validateInspectionReport(second, { eventId: second.eventId, schoolId })
            .improvements[0].carriedFrom
    ).toEqual({ eventId: first.eventId, improvementId: 1 })
    expect(() =>
        validateInspectionReport(
            {
                ...second,
                improvements: [
                    {
                        ...second.improvements[0],
                        carriedFrom: {
                            eventId: first.eventId,
                            improvementId: 99,
                        },
                    },
                ],
            },
            { eventId: second.eventId, schoolId }
        )
    ).toThrow('Invalid carried improvement link')
})

test('keeping a copied action does not block saving if its source is later confirmed done', () => {
    const updated = {
        ...second,
        followUpReview: {
            ...second.followUpReview,
            items: [{ ...second.followUpReview.items[0], confirmedDone: true }],
        },
    }
    expect(
        validateInspectionReport(updated, {
            eventId: second.eventId,
            schoolId,
        }).improvements[0].carriedFrom
    ).toEqual(second.improvements[0].carriedFrom)
})

test('same-day visits count only their actual carry link', async () => {
    const sameDay = {
        ...second,
        followUpReview: {
            ...second.followUpReview,
            sourceVisitDate: '2026-11-23',
            visitDate: '2026-11-23',
        },
    }
    const result = await loadImprovementHistory(
        engineFor({ [first.eventId]: first }),
        {
            report: sameDay,
            item: sameDay.improvements[0],
        }
    )
    expect(result).toEqual({ carriedCount: 1, incomplete: false })
})

test('confirmation itself never counts as a carry-forward step', async () => {
    const completed = {
        ...second,
        followUpReview: {
            ...second.followUpReview,
            items: [{ ...second.followUpReview.items[0], confirmedDone: true }],
        },
    }
    const result = await loadImprovementHistory(
        engineFor({ [first.eventId]: first }),
        {
            report: completed,
            item: completed.followUpReview.items[0],
            reviewed: true,
        }
    )
    expect(result).toEqual({ carriedCount: 0, incomplete: false })
})
