// Check current results, first visits and comparisons with recorded inspections.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { SECTIONS } from '../../../api/fields.js'
import InspectionAnalytics from '../../../components/analytics/InspectionAnalytics.jsx'

// Keep the real calculations; replace only the browser chart renderer.
jest.mock('highcharts-react-official', () => ({
    __esModule: true,
    default: ({ options }) => (
        <div role="img" aria-label={options.title.text}>
            {JSON.stringify(options)}
        </div>
    ),
}))
jest.mock('highcharts/modules/accessibility', () => ({}))
const school = { id: 'school', displayName: 'Chosen school', learners: 500 }
const visit = (date, rating) => ({
    date,
    values: Object.fromEntries(
        SECTIONS.flatMap(({ fields }) => fields)
            .filter(({ conditionId }) => conditionId)
            .flatMap(({ id, conditionId, type }) => [
                [id, type === 'yesno' ? 'true' : '10'],
                [conditionId, String(rating)],
            ])
    ),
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
const render = async (visits, clusterSchools = [], historyAvailable = true) => {
    await act(async () =>
        root.render(
            <InspectionAnalytics
                school={school}
                visits={visits}
                clusterSchools={clusterSchools}
                historyAvailable={historyAvailable}
            />
        )
    )
}
const progress = async () => {
    await act(async () =>
        [...container.querySelectorAll('button')]
            .find(({ textContent }) => textContent === 'Progress over time')
            .click()
    )
}

test('summary focuses on inspection answers even if learner figures are supplied', async () => {
    await render([visit('2026-11-19', 3)])
    expect(container.textContent).toContain('Overall condition')
    expect(container.textContent).not.toContain('Learners per')
    await progress()
    expect(container.querySelector('[role="combobox"]')).toBeNull()
})

test('chart and explanation use the same daily visits, including duplicates on both days', async () => {
    await render([
        visit('2026-11-18', 1),
        visit('2026-11-18', 3),
        visit('2026-11-19', 2),
        visit('2026-11-19', 4),
    ])
    await progress()
    const options = JSON.parse(
        container.querySelector('[role="img"]').textContent
    )
    expect(options.series[0].data).toEqual([
        75,
        expect.objectContaining({ y: 100 }),
    ])
    expect(container.textContent).toContain(
        'Score changed from 75 to 100 since the previous inspection.'
    )
    expect(options.xAxis.categories).toHaveLength(2)
})

test('several entries on one day do not claim a comparison with an earlier visit', async () => {
    await render([visit('2026-11-19', 1), visit('2026-11-19', 4)])
    await progress()
    expect(container.textContent).toContain(
        'No earlier visit dates are available for comparison.'
    )
    expect(container.textContent).not.toContain('Changed from')
})

test('unchanged daily values have the same explanation as the chart', async () => {
    await render([visit('2026-11-18', 3), visit('2026-11-19', 3)])
    await progress()
    expect(container.textContent).toContain(
        'No change since the previous inspection (75).'
    )
})

test('missing earlier answers do not become a zero or a misleading change', async () => {
    await render([{ date: '2026-11-18', values: {} }, visit('2026-11-19', 3)])
    await progress()
    const options = JSON.parse(
        container.querySelector('[role="img"]').textContent
    )
    expect(options.series[0].data[0]).toBeNull()
    expect(container.textContent).not.toContain('Changed from')
})

const cluster = async () => {
    await act(async () =>
        [...container.querySelectorAll('button')]
            .find(({ textContent }) => textContent === 'Compare schools')
            .click()
    )
}

test('first inspection summary uses the newly entered ratings and findings', async () => {
    await render([visit('2026-11-19', 3)])
    const options = JSON.parse(
        container.querySelector('[role="img"]').textContent
    )
    expect(options.series[0].data.every(({ y }) => y === 3)).toBe(true)
    expect(container.textContent).toContain('75')
    expect(container.textContent).toContain('Facilities in good condition')
})

test('first inspection has a useful progress message without a line chart', async () => {
    await render([visit('2026-11-19', 3)])
    await progress()
    expect(container.querySelector('[role="img"]')).toBeNull()
    expect(container.textContent).toContain(
        'This is the first inspection. Future visits can be compared with these results.'
    )
})

test('first inspection can compare current ratings with another inspected school', async () => {
    await render(
        [visit('2026-11-19', 3)],
        [
            {
                id: 'peer',
                displayName: 'Other school',
                values: visit('2026-11-18', 2).values,
            },
            { id: 'missing', displayName: 'No recorded ratings', values: {} },
        ]
    )
    await cluster()
    const options = JSON.parse(
        container.querySelector('[role="img"]').textContent
    )
    expect(options.xAxis.categories).toEqual([
        'Chosen school (this school)',
        'Other school',
    ])
    expect(container.textContent).not.toContain('No recorded ratings')
})

test('first inspection does not show a ranking against itself or missing peer data', async () => {
    await render(
        [visit('2026-11-19', 3)],
        [{ id: 'missing', displayName: 'No recorded ratings', values: {} }]
    )
    await cluster()
    expect(container.querySelector('[role="img"]')).toBeNull()
    expect(container.textContent).toContain(
        'No other schools with comparable inspection results are available.'
    )
    expect(container.textContent).not.toContain('number 1 of 1')
})

test('history errors do not imply that this is a first inspection', async () => {
    await render([visit('2026-11-19', 3)], [], false)
    expect(container.querySelector('[role="img"]')).not.toBeNull()
    expect(container.textContent).not.toContain('This is the first inspection.')
    expect(
        [...container.querySelectorAll('button')].some(
            ({ textContent }) => textContent === 'Progress over time'
        )
    ).toBe(false)
})
