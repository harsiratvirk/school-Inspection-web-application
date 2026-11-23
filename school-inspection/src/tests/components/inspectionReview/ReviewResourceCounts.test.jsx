// Check when new resource counts need review and when existing counts stay hidden.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { CENSUS_RESOURCES } from '../../../api/config.js'
import { ReviewResourceCountsView } from '../../../components/inspectionReview/ReviewResourceCounts.jsx'

jest.mock('@/api/config', () => jest.requireActual('../../../api/config.js'), {
    virtual: true,
})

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

const record = (year) => ({ latest: { year, value: 10 } })
const render = (props) =>
    act(async () =>
        root.render(<ReviewResourceCountsView year={2026} {...props} />)
    )

test('is hidden when resource counts are already registered for the year', async () => {
    await render({
        values: undefined,
        history: {
            state: 'ready',
            records: { [CENSUS_RESOURCES.classrooms]: record('2026') },
        },
    })
    expect(container.textContent).toBe('')
})

test('is shown when the year has no registered resource counts', async () => {
    await render({
        values: undefined,
        history: {
            state: 'ready',
            records: { [CENSUS_RESOURCES.classrooms]: record('2025') },
        },
    })
    expect(container.textContent).toContain('Review resource counts')
})

test('is shown when counts were entered during this visit', async () => {
    await render({
        values: { classrooms: '12' },
        history: {
            state: 'ready',
            records: { [CENSUS_RESOURCES.classrooms]: record('2026') },
        },
    })
    expect(container.textContent).toContain('Review resource counts')
})

// A change is shown as a percentage next to the absolute number, and large changes are flagged.
test('shows the change as a percentage and flags large changes for a new count', async () => {
    await render({
        values: { classrooms: '4', toilets: '10' },
        history: {
            state: 'ready',
            records: {
                [CENSUS_RESOURCES.classrooms]: {
                    latest: { year: '2025', value: 10 },
                },
                [CENSUS_RESOURCES.toilets]: {
                    latest: { year: '2025', value: 10 },
                },
            },
        },
    })
    expect(container.textContent).toContain('−60% (−6)')
    expect(container.textContent).toContain('No change')
    expect(container.textContent).toContain('Check this answer')
    expect(container.textContent.match(/Check this answer/g)).toHaveLength(1)
    await render({
        values: { classrooms: '4', toilets: '10' },
        confirmed: true,
        history: {
            state: 'ready',
            records: {
                [CENSUS_RESOURCES.classrooms]: {
                    latest: { year: '2025', value: 10 },
                },
            },
        },
    })
    expect(container.textContent).toContain('Checked')
    expect(container.textContent).not.toContain('Check this answer')
})

test('compares the two last recorded counts when no new count was entered', async () => {
    await render({
        values: undefined,
        history: {
            state: 'ready',
            records: {
                [CENSUS_RESOURCES.classrooms]: {
                    latest: { year: '2025', value: 10 },
                    previous: { year: '2024', value: 5 },
                },
            },
        },
    })
    expect(container.textContent).toContain('+100% (+5)')
})
