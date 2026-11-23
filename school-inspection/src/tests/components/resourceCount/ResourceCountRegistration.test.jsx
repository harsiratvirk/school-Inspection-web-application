import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import { CENSUS_DATA_SET, CENSUS_RESOURCES } from '../../../api/config.js'
import ResourceCountRegistration from '../../../components/resourceCount/ResourceCountRegistration.jsx'
import ResourceCountPage from '../../../pages/ResourceCountPage.jsx'
import { prepareCensus } from '../../../utils/prepareCensus.js'
import { getDemoDataValues } from '../../../utils/resourceCountDemo.js'
import useResourceCensus from '@/hooks/useResourceCensus'

// Keep the chart adapter/options real; only replace browser SVG rendering.
jest.mock('highcharts-react-official', () => ({
    __esModule: true,
    default: ({ options }) => (
        <div
            role="img"
            aria-label={
                options.accessibility?.description ?? options.title.text
            }
        >
            {JSON.stringify(options.series)}
        </div>
    ),
}))
jest.mock('highcharts/modules/accessibility', () => ({}))
jest.mock('@/api/config', () => jest.requireActual('../../../api/config.js'), {
    virtual: true,
})
jest.mock('react-router', () => ({
    useLocation: () => ({ state: { school: { id: 'Other123456' } } }),
    useNavigate: () => jest.fn(),
}))
jest.mock(
    '@/utils/compareResourceCounts',
    () => jest.requireActual('../../../utils/compareResourceCounts.js'),
    { virtual: true }
)
jest.mock(
    '@/utils/resourceCountConfig',
    () => jest.requireActual('../../../utils/resourceCountConfig.js'),
    { virtual: true }
)
jest.mock(
    '@/hooks/useResourceCensus',
    () => ({ __esModule: true, default: jest.fn() }),
    { virtual: true }
)
const school = { id: 'Other123456', displayName: 'Another school' }
const metadata = {
    id: CENSUS_DATA_SET,
    periodType: 'Yearly',
    access: { data: { write: true } },
    organisationUnits: [{ id: school.id }],
    dataSetElements: [
        {
            dataElement: {
                id: CENSUS_RESOURCES.learnerDesks,
                categoryCombo: {
                    categoryOptionCombos: [
                        { id: 'good', displayName: 'Good' },
                        { id: 'bad', displayName: 'Needs repair' },
                    ],
                },
            },
        },
        {
            dataElement: {
                id: CENSUS_RESOURCES.books,
                categoryCombo: {
                    categoryOptionCombos: [
                        { id: 'english', displayName: 'English' },
                    ],
                },
            },
        },
    ],
}
const record = ([dataElement, period, categoryOptionCombo, value]) => ({
    orgUnit: school.id,
    dataElement,
    period,
    categoryOptionCombo,
    value,
})
const dataValues = [
    record([CENSUS_RESOURCES.learnerDesks, '2026', 'good', '1']),
    record([CENSUS_RESOURCES.learnerDesks, '2025', 'good', '8']),
    record([CENSUS_RESOURCES.learnerDesks, '2025', 'bad', '2']),
    record([CENSUS_RESOURCES.books, '2023', 'english', '7']),
]
let root, container, calls, result, refresh, editing
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    jest.useFakeTimers('modern')
    jest.setSystemTime(new Date(2026, 10, 22, 12))
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    calls = []
    result = { status: 'SUCCESS', importCount: { imported: 3 } }
    refresh = jest.fn().mockResolvedValue(undefined)
    editing = jest.fn()
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
    jest.useRealTimers()
})
const render = async (props = {}, dataset = metadata, showPage = false) => {
    useResourceCensus.mockReturnValue({
        schools: [school],
        censusByUid: props.censusByUid ?? {},
        dataValues,
        refresh,
        censusLoading: false,
        isDemo: Boolean(props.isDemo),
    })
    await act(async () =>
        root.render(
            <CustomDataProvider
                data={{
                    dataSets: (type, query) => {
                        calls.push({ type, resource: query.resource })
                        return dataset
                    },
                    dataValueSets: (type, query) => {
                        calls.push({
                            type,
                            resource: query.resource,
                            data: query.data,
                        })
                        return result
                    },
                }}
            >
                {showPage ? (
                    <ResourceCountPage />
                ) : (
                    <ResourceCountRegistration
                        school={school}
                        isDemo={false}
                        dataValues={dataValues}
                        loading={false}
                        onSaved={refresh}
                        onEditingChange={editing}
                        {...props}
                    />
                )}
            </CustomDataProvider>
        )
    )
    await act(async () => jest.advanceTimersByTime(0))
}
const button = (text) =>
    [...container.querySelectorAll('button')].find(
        (item) => item.textContent === text
    )
const input = (name) => container.querySelector(`input[name="${name}"]`)
const enter = (name, value) =>
    act(async () => Simulate.change(input(name), { target: { value } }))
const fillCounts = async () => {
    await act(async () => button('Register resource count').click())
    expect(input('learnerDesks-good').value).toBe('1')
    await enter('learnerDesks-good', '3')
    await enter('learnerDesks-bad', '1')
    await enter('books-english', '05')
}

test('a school outside the inspection program can review and save changed resource counts', async () => {
    await render()
    expect(container.textContent).toContain('Some counts are recorded for 2026')
    await fillCounts()
    expect(container.textContent).toContain('−62%')
    expect(container.textContent).toContain('Large decrease')
    expect(container.textContent).toContain('2023')
    expect(container.textContent).toContain('2025')
    expect(calls.filter((call) => call.type === 'create')).toEqual([])
    await act(async () => button('Save counts').click())
    expect(calls.find((call) => call.type === 'create').data).toEqual({
        orgUnit: school.id,
        period: '2026',
        dataSet: CENSUS_DATA_SET,
        dataValues: [
            {
                dataElement: CENSUS_RESOURCES.learnerDesks,
                categoryOptionCombo: 'good',
                value: '3',
            },
            {
                dataElement: CENSUS_RESOURCES.learnerDesks,
                categoryOptionCombo: 'bad',
                value: '1',
            },
            {
                dataElement: CENSUS_RESOURCES.books,
                categoryOptionCombo: 'english',
                value: '5',
            },
        ],
    })
    expect(container.textContent).toContain(
        'Resource counts saved for Another school for 2026'
    )
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(calls.every((call) => call.resource !== 'tracker')).toBe(true)
})

test('failed imports keep the counts and can be retried, without treating conflicts as success', async () => {
    result = { status: 'ERROR', conflicts: [{ value: 'The period is locked' }] }
    await render()
    await fillCounts()
    const scroll = jest.fn()
    const originalScroll = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = scroll
    try {
        await act(async () => button('Save counts').click())
        const alert = container.querySelector('[role="alert"]')
        expect(alert.textContent).toContain('Could not save resource counts')
        expect(document.activeElement).toBe(alert)
        expect(scroll).toHaveBeenCalledWith({ block: 'center' })
    } finally {
        HTMLElement.prototype.scrollIntoView = originalScroll
    }
    expect(container.textContent).toContain('The period is locked')
    expect(refresh).not.toHaveBeenCalled()
    expect(button('Save counts').disabled).toBe(false)
    expect(input('books-english').value).toBe('05')
    expect(editing).toHaveBeenLastCalledWith(true)
})

test.each([
    [{ ...metadata, organisationUnits: [] }, 'not assigned'],
    [{ ...metadata, access: { data: { write: false } } }, 'permission'],
])(
    'schools without assignment or capture permission cannot register',
    async (dataset, message) => {
        await render({}, dataset)
        expect(container.textContent).toContain(message)
        expect(button('Register resource count')).toBeUndefined()
        expect(calls.some((call) => call.type === 'create')).toBe(false)
    }
)

test('example schools never fetch registration metadata or save counts', async () => {
    await render({ isDemo: true })
    expect(container.textContent).toContain('Example schools cannot save')
    expect(calls).toEqual([])
})

test('missing historical counts are shown without inventing a previous value', async () => {
    await render({ dataValues: [] })
    await act(async () => button('Register resource count').click())
    await enter('books-english', '0')
    expect(container.textContent).toContain(
        'No earlier counts available for comparison.'
    )
    await act(async () => button('Save counts').click())
    expect(
        calls.find((call) => call.type === 'create').data.dataValues[0].value
    ).toBe('0')
})

test.each([2026, 2027])(
    'standalone counts show and save the current year %s without a year selector',
    async (year) => {
        jest.setSystemTime(new Date(year, 10, 22, 12))
        await render()
        expect(container.querySelector('h2').textContent).toBe(
            `Resource count for ${year}`
        )
        expect(container.querySelector('[role="combobox"]')).toBeNull()
        await act(async () => button('Register resource count').click())
        // Earlier years are comparison data, never copied into the new count.
        expect(input('learnerDesks-good').value).toBe(year === 2026 ? '1' : '')
        expect(input('books-english').value).toBe('')
        await enter('books-english', '10')
        await act(async () => button('Save counts').click())
        expect(calls.find((call) => call.type === 'create').data.period).toBe(
            String(year)
        )
    }
)

test('refresh failure after saving is not reported as a failed import', async () => {
    refresh.mockRejectedValue(new Error('Connection lost'))
    await render()
    await fillCounts()
    await act(async () => button('Save counts').click())
    expect(container.textContent).toContain(
        'The counts were saved, but the overview could not be refreshed'
    )
    expect(calls.filter((call) => call.type === 'create')).toHaveLength(1)
    expect(button('Save counts')).toBeUndefined()
})

test('partial counts can be saved without turning empty categories into zeroes', async () => {
    await render()
    await act(async () => button('Register resource count').click())
    await enter('learnerDesks-good', '3')
    expect(input('learnerDesks-bad').value).toBe('')
    expect(container.textContent).toContain(
        'Counted so far: 3 (incomplete count)'
    )
    await act(async () => button('Save counts').click())
    expect(
        calls.find((call) => call.type === 'create').data.dataValues
    ).toEqual([
        {
            dataElement: CENSUS_RESOURCES.learnerDesks,
            categoryOptionCombo: 'good',
            value: '3',
        },
    ])
    expect(container.textContent).toContain('Resource counts saved')
})

test('unchanged counts show feedback without an import or an error', async () => {
    await render()
    await act(async () => button('Register resource count').click())
    await act(async () => button('Save counts').click())
    expect(container.textContent).toContain('These counts are already saved.')
    expect(container.querySelector('[role="alert"]')).toBeNull()
    expect(document.activeElement.textContent).toContain(
        'These counts are already saved.'
    )
    expect(calls.some((call) => call.type === 'create')).toBe(false)
    expect(input('learnerDesks-good')).toBeNull()
    expect(editing).toHaveBeenLastCalledWith(false)
})

test('an empty book category in another subject tab does not block saving', async () => {
    const books = {
        dataElement: {
            id: CENSUS_RESOURCES.books,
            categoryCombo: {
                categoryOptionCombos: [
                    { id: 'english', displayName: 'English, Level 1' },
                    { id: 'maths', displayName: 'Mathematics, Level 1' },
                ],
            },
        },
    }
    await render({}, { ...metadata, dataSetElements: [books] })
    await act(async () => button('Register resource count').click())
    await enter('books-english', '5')
    expect(input('books-maths')).toBeNull()
    expect(container.textContent).toContain(
        'Counted so far: 5 (incomplete count)'
    )
    await act(async () => button('Save counts').click())
    expect(
        calls.find((call) => call.type === 'create').data.dataValues
    ).toEqual([
        {
            dataElement: CENSUS_RESOURCES.books,
            categoryOptionCombo: 'english',
            value: '5',
        },
    ])
})

test('a completely empty form gives neutral feedback without saving', async () => {
    await render({ dataValues: [] })
    await act(async () => button('Register resource count').click())
    await act(async () => button('Save counts').click())
    expect(container.textContent).toContain('No counts entered.')
    expect(container.querySelector('[role="alert"]')).toBeNull()
    expect(calls.some((call) => call.type === 'create')).toBe(false)
    expect(refresh).not.toHaveBeenCalled()
    expect(button('Save counts')).toBeUndefined()
    expect(editing).toHaveBeenLastCalledWith(false)
})

test('counts equal to an earlier year still save as a new annual count', async () => {
    await render({
        dataValues: dataValues.filter((item) => item.period !== '2026'),
    })
    await act(async () => button('Register resource count').click())
    await enter('books-english', '7')
    await act(async () => button('Save counts').click())
    expect(calls.find((call) => call.type === 'create').data).toMatchObject({
        period: '2026',
        dataValues: [
            {
                dataElement: CENSUS_RESOURCES.books,
                categoryOptionCombo: 'english',
                value: '7',
            },
        ],
    })
    expect(container.textContent).toContain('Resource counts saved')
})

test.each([false, true])(
    'save opens and focuses the comparison, with changes: %s',
    async (changed) => {
        await render({}, metadata, true)
        await act(async () => button('Register resource count').click())
        if (changed) {
            await enter('books-english', '5')
        }
        expect(
            container.querySelector('[aria-label="Resource count comparison"]')
        ).toBeNull()
        await act(async () => button('Save counts').click())
        const comparison = container.querySelector(
            '[aria-label="Resource count comparison"]'
        )
        expect(comparison).not.toBeNull()
        expect(document.activeElement).toBe(comparison)
        expect(button('Save counts')).toBeUndefined()
        expect(calls.filter((call) => call.type === 'create')).toHaveLength(
            changed ? 1 : 0
        )
    }
)

test('failed saving keeps the form open instead of opening the comparison', async () => {
    result = { status: 'ERROR', conflicts: [{ value: 'The period is locked' }] }
    await render({}, metadata, true)
    await act(async () => button('Register resource count').click())
    await enter('books-english', '5')
    await act(async () => button('Save counts').click())
    expect(
        container.querySelector('[aria-label="Resource count comparison"]')
    ).toBeNull()
    expect(input('books-english').value).toBe('5')
    expect(document.activeElement.textContent).toContain(
        'Could not save resource counts'
    )
})

test('overview never lists historical gaps or old data as quality warnings', async () => {
    await render()
    expect(
        container.querySelector('[data-test="resource-count-quality"]')
    ).toBeNull()
    expect(container.textContent).not.toContain('Last recorded in 2023')
    expect(button('Show missing fields for 2026')).toBeUndefined()
    expect(button('Enter counts for 2026')).toBeUndefined()
})

test('only active counts appear in the compact summary, and optional blanks still save', async () => {
    await render()
    await act(async () => button('Register resource count').click())
    expect(
        container.querySelector('[data-test="resource-count-quality"]')
    ).toBeNull()
    await enter('learnerDesks-good', '3')
    const summary = container.querySelector(
        '[data-test="resource-count-quality"]'
    )
    expect(summary.textContent).toContain('Learner desks')
    expect(summary.textContent).toContain('The total may be incomplete')
    expect(summary.textContent).not.toContain('Books')
    expect(
        summary.querySelector('[data-test="dhis2-uicore-noticebox"]')
    ).toBeNull()
    await act(async () => button('Save counts').click())
    expect(container.textContent).toContain('Resource counts saved')
    expect(
        container.querySelector('[data-test="resource-count-quality"]')
    ).toBeNull()
})

test('summary links reveal missing fields in a hidden subject tab and update after correction', async () => {
    const books = {
        dataElement: {
            id: CENSUS_RESOURCES.books,
            categoryCombo: {
                categoryOptionCombos: [
                    { id: 'english', displayName: 'English, Level 1' },
                    { id: 'maths', displayName: 'Mathematics, Level 1' },
                ],
            },
        },
    }
    await render({ dataValues: [] }, { ...metadata, dataSetElements: [books] })
    await act(async () => button('Register resource count').click())
    expect(
        container.textContent.match(
            /No earlier counts available for comparison/g
        )
    ).toHaveLength(1)
    expect(container.textContent).not.toContain('Last count: none')
    await enter('books-english', '0')
    expect(input('books-maths')).toBeNull()
    await act(async () => button('Go to Books').click())
    expect(document.activeElement).toBe(input('books-maths'))
    expect(input('books-maths').value).toBe('')
    expect(calls.some((call) => call.type === 'create')).toBe(false)
    await enter('books-maths', '0')
    expect(
        container.querySelector('[data-test="resource-count-quality"]')
    ).toBeNull()
    expect(container.textContent).not.toContain('No issues found')
    await act(async () => button('Save counts').click())
    expect(calls.find((call) => call.type === 'create').data).toMatchObject({
        period: '2026',
    })
})

test('unusual values remain saveable and their link focuses the actual changed field', async () => {
    await render()
    await act(async () => button('Register resource count').click())
    await enter('learnerDesks-good', '0')
    await enter('learnerDesks-bad', '2')
    expect(container.textContent).toContain('Large decrease')
    expect(container.textContent).toContain('Good changed from 8 to 0')
    await act(async () => button('Go to Learner desks').click())
    expect(document.activeElement).toBe(input('learnerDesks-good'))
    await act(async () => button('Save counts').click())
    expect(
        calls.find((call) => call.type === 'create').data.dataValues[0].value
    ).toBe('0')
})

test.each(['-1', '1.5'])(
    'invalid data %s is still blocked, with no false all-clear',
    async (value) => {
        await render()
        await act(async () => button('Register resource count').click())
        await enter('learnerDesks-good', value)
        await act(async () => button('Save counts').click())
        expect(calls.some((call) => call.type === 'create')).toBe(false)
        expect(container.textContent).not.toContain(
            'No issues found in the entered counts.'
        )
        expect(container.textContent).toContain(
            'Enter a whole number, 0 or more'
        )
    }
)

test('a newly entered value without history gives no saved-change notice or false all-clear', async () => {
    await render({ dataValues: [] })
    await act(async () => button('Register resource count').click())
    await enter('books-english', '20')
    expect(container.textContent).toContain(
        'No earlier counts available for comparison.'
    )
    expect(container.textContent).not.toContain("You're changing a saved count")
    expect(container.textContent).not.toContain('No issues found')
    expect(container.textContent).not.toContain('Previously saved:')
    expect(
        container.querySelector('[data-test="resource-count-quality"]')
    ).toBeNull()
})

test.each([
    ['0', 'Large decrease: −100% (−8). Check the count.'],
    ['20', 'Large increase: +150% (+12). Check the count.'],
])(
    'large changes to %s show percentage feedback without saved-count messages',
    async (value, message) => {
        await render()
        await act(async () => button('Register resource count').click())
        await enter('learnerDesks-good', value)
        expect(
            input('learnerDesks-good').closest('fieldset').textContent
        ).toContain(message)
        expect(container.textContent).not.toContain(
            "You're changing a saved count"
        )
        expect(
            container.querySelector('[data-test="resource-count-quality"]')
        ).not.toBeNull()
    }
)

test('editing a saved count without history shows one compact comparison without an extra summary', async () => {
    await render({
        dataValues: [record([CENSUS_RESOURCES.books, '2026', 'english', '3'])],
    })
    await act(async () => button('Register resource count').click())
    await enter('books-english', '100')
    expect(container.textContent).not.toContain("You're changing a saved count")
    expect(
        container.querySelector('[data-test="resource-count-quality"]')
    ).toBeNull()
    expect(container.textContent).toContain(
        'Previously saved: 3 → New count: 100'
    )
    await enter('books-english', '03')
    expect(container.textContent).not.toContain('Previously saved:')
    await enter('books-english', '20')
    expect(container.textContent).toContain(
        'Previously saved: 3 → New count: 20'
    )
    await enter('books-english', '100')
    await act(async () => button('Save counts').click())
    expect(
        calls.find((call) => call.type === 'create').data.dataValues[0].value
    ).toBe('100')
})

test('the compact saved-count comparison updates after server data reloads', async () => {
    const current = (value) => ({
        dataValues: [
            record([CENSUS_RESOURCES.books, '2026', 'english', value]),
        ],
    })
    await render(current('0'))
    await act(async () => button('Register resource count').click())
    await enter('books-english', '20')
    expect(container.textContent).toContain(
        'Previously saved: 0 → New count: 20'
    )
    await render(current('20'))
    expect(input('books-english').value).toBe('20')
    expect(container.textContent).not.toContain('Previously saved:')
    await enter('books-english', '7')
    expect(container.textContent).toContain(
        'Previously saved: 20 → New count: 7'
    )
})

test('the moved chart uses the same recorded counts and years as the school overview', async () => {
    const records = {
        [CENSUS_RESOURCES.books]: {
            latest: { year: '2025', value: 7 },
            previous: { year: '2023', value: 0 },
        },
    }
    await render({ censusByUid: records }, metadata, true)
    const chart = () =>
        container.querySelector(
            '[role="img"][aria-label="Resource count comparison"]'
        )
    const series = JSON.parse(chart().textContent)
    expect(series[0].data[0]).toMatchObject({ y: 0, recordedYear: '2023' })
    expect(series[1].name).toBe('Last recorded count')
    expect(series[1].data[0]).toMatchObject({ y: 7, recordedYear: '2025' })
    expect(container.textContent).not.toContain('The chart will appear here')
    expect(container.textContent).not.toContain('1. Check answers')
    const censusState =
        useResourceCensus.mock.results[
            useResourceCensus.mock.results.length - 1
        ].value
    refresh.mockImplementation(async () => {
        useResourceCensus.mockReturnValue({
            ...censusState,
            censusByUid: {
                [CENSUS_RESOURCES.books]: {
                    latest: { year: '2026', value: 5 },
                    previous: records[CENSUS_RESOURCES.books].latest,
                },
            },
        })
    })
    await act(async () => button('Register resource count').click())
    expect(chart()).toBeNull()
    await enter('books-english', '5')
    await act(async () => button('Save counts').click())
    expect(JSON.parse(chart().textContent)[1].data[0]).toMatchObject({
        y: 5,
        recordedYear: '2026',
    })
    expect(refresh).toHaveBeenCalledTimes(1)
})

test('missing counts show a neutral message instead of invented graph values', async () => {
    await render({}, metadata, true)
    expect(
        container.querySelector(
            '[role="img"][aria-label="Resource count comparison"]'
        )
    ).toBeNull()
    expect(container.textContent).toContain(
        'No recorded counts available to show in a chart.'
    )
})

test('demo graphs keep the original local resource counts without saving', async () => {
    await render(
        {
            isDemo: true,
            censusByUid: prepareCensus(getDemoDataValues('demo-large')),
        },
        metadata,
        true
    )
    const series = JSON.parse(
        container.querySelector(
            '[role="img"][aria-label="Resource count comparison"]'
        ).textContent
    )
    expect(series[0].data[0]).toMatchObject({ y: 60, recordedYear: '2024' })
    expect(series[1].data[0]).toMatchObject({ y: 30, recordedYear: '2025' })
    expect(container.textContent).toContain('Example data')
    expect(button('Register resource count')).toBeUndefined()
    expect(calls).toEqual([])
})
