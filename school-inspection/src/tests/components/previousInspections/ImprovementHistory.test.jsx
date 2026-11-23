// Check actual carry-forward counts. Completing an action is not another carry-forward.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import ImprovementHistory from '../../../components/previousInspections/ImprovementHistory.jsx'
import SavedInspectionReport from '../../../components/previousInspections/SavedInspectionReport.jsx'

let container, root
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
})

const reportsFor = (count) =>
    Array.from({ length: count }, (_, index) => {
        const eventId = `a${String(index).padStart(10, '0')}`
        const sourceEventId = `a${String(index - 1).padStart(10, '0')}`
        return {
            schemaVersion: 1,
            eventId,
            schoolId: 'Shc3qNhrPAz',
            inspectionType: index ? 'follow-up' : 'routine',
            improvements: [
                {
                    id: 1,
                    description: 'Repair doors',
                    dueDate: '',
                    ...(index
                        ? {
                              carriedFrom: {
                                  eventId: sourceEventId,
                                  improvementId: 1,
                              },
                          }
                        : {}),
                },
            ],
            approval: {
                approved: true,
                headTeacherName: 'Teacher',
                approvedAt: '2026-11-23T12:00:00Z',
            },
            ...(index
                ? {
                      followUpReview: {
                          sourceEventId,
                          sourceVisitDate: `2026-11-${String(index).padStart(2, '0')}`,
                          visitDate: `2026-11-${String(index + 1).padStart(2, '0')}`,
                          items: [
                              {
                                  id: 1,
                                  description: 'Repair doors',
                                  confirmedDone: false,
                              },
                          ],
                      },
                  }
                : {}),
        }
    })
const renderProgress = async (
    reports,
    { done = false, missing = false } = {}
) => {
    const report = reports[reports.length - 1]
    const item = done
        ? { ...report.followUpReview.items[0], confirmedDone: true }
        : report.improvements[0]
    const query = jest.fn((_, { id }) =>
        missing ? null : reports.find((source) => source.eventId === id)
    )
    await act(async () =>
        root.render(
            <CustomDataProvider
                data={{ 'dataStore/school-inspection-reports': query }}
            >
                <ImprovementHistory
                    report={report}
                    item={item}
                    visitDate={`2026-11-${String(reports.length).padStart(2, '0')}`}
                    reviewed={done}
                />
            </CustomDataProvider>
        )
    )
    return query
}

test('single-visit actions have no extra text or history request', async () => {
    const query = await renderProgress(reportsFor(1))
    expect(container.textContent).toBe('')
    expect(query).not.toHaveBeenCalled()
})

test.each([2, 3, 11])(
    'counts actual carry links across %i visits without controls or details',
    async (count) => {
        const query = await renderProgress(reportsFor(count))
        expect(container.textContent).toBe(
            count === 2
                ? 'Kept for another visit once'
                : `Kept for another visit ${count - 1} times`
        )
        expect(container.querySelector('button, a, dl, ol, ul')).toBeNull()
        expect(query).toHaveBeenCalledTimes(count - 1)
    }
)

test('completion does not add another carry-forward step', async () => {
    await renderProgress(reportsFor(3), { done: true })
    expect(container.textContent).toBe('Kept for another visit once')
})

test('confirmation without previous carry-forward adds no history text', async () => {
    await renderProgress(reportsFor(2), { done: true })
    expect(container.textContent).toBe('')
})

test('incomplete history does not claim a total', async () => {
    await renderProgress(reportsFor(3), { missing: true })
    expect(container.textContent).toContain(
        'Earlier follow-up information could not be found.'
    )
    expect(container.textContent).not.toContain('Kept for next visit')
    expect(container.querySelector('button, dl')).toBeNull()
})

test('shows earlier progress before new actions and marks only explicitly carried actions', async () => {
    const reports = reportsFor(2)
    const report = reports[1]
    report.followUpReview.items.push({
        id: 2,
        description: 'Check windows',
        confirmedDone: true,
    })
    report.followUpReview.items.push({
        id: 3,
        description: 'Paint walls',
        confirmedDone: false,
    })
    reports[0].improvements.push(
        { id: 2, description: 'Check windows', dueDate: '' },
        { id: 3, description: 'Paint walls', dueDate: '' }
    )
    // Matching wording alone must not turn an earlier action into Carried forward.
    report.improvements.push({ id: 2, description: 'Paint walls', dueDate: '' })
    const query = jest.fn(() => reports[0])
    await act(async () =>
        root.render(
            <CustomDataProvider
                data={{ 'dataStore/school-inspection-reports': query }}
            >
                <SavedInspectionReport result={{ state: 'ready', report }} />
            </CustomDataProvider>
        )
    )
    expect(
        [...container.querySelectorAll('h3')].map(
            (heading) => heading.textContent
        )
    ).toEqual([
        'Progress on previous improvements',
        'Agreed improvements for this visit',
    ])
    const previous = container.querySelector(
        '[aria-label="Progress on previous improvements"]'
    )
    expect(previous.textContent).toContain('Repair doorsKept for next visit')
    expect(previous.textContent).toContain('Check windowsCompleted')
    expect(previous.textContent).toContain('Paint wallsNot confirmed')
    const current = container.querySelector(
        '[aria-label="Agreed improvements for this visit"]'
    )
    expect(current.textContent).toContain('Repair doorsKept for next visit')
    expect(current.textContent).toContain('Paint wallsNot confirmed')
    expect(container.querySelector('button, a, dl')).toBeNull()
})
