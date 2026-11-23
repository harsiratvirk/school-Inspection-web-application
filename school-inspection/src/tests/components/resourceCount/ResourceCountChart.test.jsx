// Check comparison and yearly trend charts without inventing missing counts.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { CENSUS_RESOURCES } from '../../../api/config.js'
import ResourceCountChart from '../../../components/resourceCount/ResourceCountChart.jsx'

// Keep the data and chart options real; replace only SVG rendering.
jest.mock('../../../components/charts/Chart.jsx', () => ({ options }) => (
    <div
        role="img"
        aria-label={options.accessibility?.description ?? options.title.text}
    >
        {JSON.stringify(options.series)}
    </div>
))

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
const button = (label) =>
    [...container.querySelectorAll('button')].find(
        (node) => node.textContent === label
    )
const leaf = (label) =>
    [...document.body.querySelectorAll('*')].find(
        (node) => !node.childElementCount && node.textContent === label
    )
const series = () =>
    JSON.parse(container.querySelector('[role="img"]').textContent)

test('switches between comparisons and a selected resource using every recorded year', async () => {
    const dataValues = [
        {
            dataElement: CENSUS_RESOURCES.learnerDesks,
            period: '2020',
            value: '0',
        },
        {
            dataElement: CENSUS_RESOURCES.learnerDesks,
            period: '2022',
            value: '6',
        },
        {
            dataElement: CENSUS_RESOURCES.learnerDesks,
            period: '2026',
            value: '9',
        },
        { dataElement: CENSUS_RESOURCES.books, period: '2023', value: '15' },
    ]
    const resourceCounts = {
        counts: { learnerDesks: [6, 9], books: [null, 15] },
        years: { learnerDesks: ['2022', '2026'], books: [null, '2023'] },
    }
    await act(async () =>
        root.render(
            <ResourceCountChart
                resourceCounts={resourceCounts}
                dataValues={dataValues}
            />
        )
    )
    expect(
        container.querySelector('[role="img"]').getAttribute('aria-label')
    ).toBe('Resource count comparison')
    await act(async () => button('Progress over time').click())
    expect(series()[0].data).toEqual([
        [2020, 0],
        [2021, null],
        [2022, 6],
        [2023, null],
        [2024, null],
        [2025, null],
        [2026, 9],
    ])
    await act(async () => leaf('Learner desks').click())
    await act(async () => leaf('Books').click())
    expect(series()[0].data).toEqual([[2023, 15]])
    expect(container.textContent).toContain(
        'Only one year is available for this resource.'
    )
    await act(async () => button('Compare counts').click())
    expect(series()[0].data[0]).toMatchObject({ y: 6, recordedYear: '2022' })
    expect(series()[1].data[0]).toMatchObject({ y: 9, recordedYear: '2026' })
})

test('missing history has a neutral explanation and no invented chart', async () => {
    await act(async () =>
        root.render(
            <ResourceCountChart resourceCounts={null} dataValues={[]} />
        )
    )
    expect(container.querySelector('[role="img"]')).toBeNull()
    expect(container.textContent).toContain(
        'No recorded counts available to show in a chart.'
    )
})
