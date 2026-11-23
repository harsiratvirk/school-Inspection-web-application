// Check school assignment and prevent counts from one school appearing for another.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { CENSUS_DATA_SET, CENSUS_RESOURCES } from '../../api/config.js'
import useResourceCensus from '../../hooks/useResourceCensus.jsx'
import { getDemoSchools } from '../../utils/resourceCountDemo.js'

jest.mock('@/api/config', () => jest.requireActual('../../api/config.js'), {
    virtual: true,
})

const district = { id: 'district', displayName: 'District' }
const assigned = { id: 'assigned', displayName: 'Assigned school' }
const noHistory = { id: 'noHistory', displayName: 'School without counts' }
const unassigned = { id: 'unassigned', displayName: 'Other school' }
const outsideUser = { id: 'outsideUser', displayName: 'Outside user scope' }
let root, container, latest, calls, dataset

const Harness = ({ schoolId }) => {
    latest = useResourceCensus(schoolId)
    return (
        <ul>
            {latest.schools.map((school) => (
                <li key={school.id}>{school.displayName}</li>
            ))}
        </ul>
    )
}

beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    calls = []
    dataset = { organisationUnits: [assigned, noHistory, outsideUser] }
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
})

const data = {
    me: () => ({
        organisationUnits: [
            { ...district, children: [unassigned, noHistory, assigned] },
        ],
    }),
    dataSets: async (type, query) => {
        calls.push(query)
        return await dataset
    },
    'dataValueSets.json': (type, query) => {
        calls.push(query)
        return {
            dataValues:
                query.params.orgUnit === assigned.id
                    ? [
                          {
                              orgUnit: assigned.id,
                              dataElement: CENSUS_RESOURCES.books,
                              categoryOptionCombo: 'books',
                              period: '2025',
                              value: '7',
                          },
                      ]
                    : [],
        }
    },
}
const settleQueries = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 25))
    })
const render = async (schoolId) => {
    await act(async () =>
        root.render(
            <CustomDataProvider data={data}>
                <Harness schoolId={schoolId} />
            </CustomDataProvider>
        )
    )
}
const countRequests = () =>
    calls.filter(({ resource }) => resource === 'dataValueSets.json')

test('offers only dataset-assigned schools in user scope, including schools without counts', async () => {
    await render(noHistory.id)
    await settleQueries()
    await settleQueries()
    expect(latest.schools).toEqual([
        ...getDemoSchools(),
        { ...assigned, parent: district },
        { ...noHistory, parent: district },
    ])
    expect(latest.dataValues).toEqual([])
    expect(latest.censusLoading).toBe(false)
    expect(countRequests()).toHaveLength(1)
    expect(countRequests()[0].params.orgUnit).toBe(noHistory.id)
    expect(calls.find(({ resource }) => resource === 'dataSets').id).toBe(
        CENSUS_DATA_SET
    )
})

test('a school from navigation cannot bypass assignment or retain another school counts', async () => {
    await render(unassigned.id)
    expect(countRequests()).toEqual([])
    await render(assigned.id)
    await settleQueries()
    expect(latest.dataValues).toHaveLength(1)
    await render(outsideUser.id)
    expect(latest.dataValues).toEqual([])
    expect(latest.censusByUid).toEqual({})
    expect(latest.censusLoading).toBe(false)
    await act(async () => latest.refresh())
    expect(countRequests()).toHaveLength(1)
    await render('demo-large')
    expect(countRequests()).toHaveLength(1)
})

test('waits for dataset assignment before fetching a selected school', async () => {
    let resolve
    dataset = new Promise((done) => {
        resolve = done
    })
    await render(assigned.id)
    expect(latest.schoolsLoading).toBe(true)
    expect(latest.schools).toEqual(getDemoSchools())
    expect(countRequests()).toEqual([])
    await act(async () => resolve({ organisationUnits: [assigned] }))
    await settleQueries()
    expect(latest.schools.map(({ id }) => id)).toEqual([
        ...getDemoSchools().map(({ id }) => id),
        assigned.id,
    ])
    expect(countRequests()).toHaveLength(1)
})

test('an unavailable assignment list does not fall back to all schools', async () => {
    dataset = {}
    await render(assigned.id)
    expect(latest.schools).toEqual(getDemoSchools())
    expect(countRequests()).toEqual([])
})

test.each(['demo-large', 'demo-small'])(
    'demo %s shows local counts without requesting school data',
    async (schoolId) => {
        await render(schoolId)
        await settleQueries()
        expect(latest.isDemo).toBe(true)
        expect(latest.censusLoading).toBe(false)
        expect(
            latest.censusByUid[CENSUS_RESOURCES.learnerDesks].latest.value
        ).toBe(schoolId === 'demo-large' ? 30 : 58)
        expect(latest.dataValues).toEqual([])
        expect(latest.historyDataValues.length).toBeGreaterThan(0)
        expect(
            latest.historyDataValues.every(({ period }) =>
                ['2024', '2025'].includes(period)
            )
        ).toBe(true)
        await act(async () => latest.refresh())
        expect(countRequests()).toEqual([])
    }
)
