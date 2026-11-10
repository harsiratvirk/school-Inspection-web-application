// Tests for loadInspectionHistory.js, which fetches inspection history from DHIS2 
// and combines results across multiple districts. 
// The tests use a fake engine to return controlled responses without contacting DHIS2.
// Uses Jest in line with d2-app-scripts test.

import {
    districtInspectionQuery,
    loadInspectionHistory,
} from './loadInspectionHistory.js'

// A full page of events lets the tests check whether another page is needed.
// The fake engines below return controlled responses without contacting DHIS2.
const batch = Array.from({ length: 100 }, (_, index) => ({
    event: `event${index}`,
}))

test('requests completed history within the assigned district hierarchy', () => {
    // The API call retrieves only COMPLETED inspections from the correct district
    // and the schools under it (DESCENDANTS).
    const params = districtInspectionQuery.inspections.params({
        districtId: 'district1',
        page: 2,
    })
    expect(params.orgUnit).toBe('district1')
    expect(params.orgUnitMode).toBe('DESCENDANTS')
    expect(params.status).toBe('COMPLETED')
    expect(params.page).toBe(2)
    expect(params.pageSize).toBe(100)
})

test('reads beyond the first page before reporting complete history', async () => {
    // The function should retrieve multiple pages when there are more than 100 inspections, 
    // without losing any of them.
    const pages = []
    const engine = {
        query: async (_query, { variables }) => {
            pages.push(variables.page)
            return {
                inspections: {
                    events:
                        variables.page === 1 ? batch : [{ event: 'lastEvent' }],
                },
            }
        },
    }
    const events = await loadInspectionHistory(engine, ['district1'])
    expect(pages).toStrictEqual([1, 2])
    expect(events.length).toBe(101)
    expect(events[100].event).toBe('lastEvent')
})

test('uses the pager when the last page has exactly 100 records', async () => {
    // The function should stop when DHIS2 indicates that the last page has been reached,
    // even if the page contains exactly 100 events. Avoid making an unnecessary request for a non-existent page.
    let calls = 0
    const engine = {
        query: async () => {
            calls++
            return { inspections: { events: batch, pager: { pageCount: 1 } } }
        },
    }
    expect((await loadInspectionHistory(engine, ['district1'])).length).toBe(
        100
    )
    expect(calls).toBe(1)
})

test('supports the instances envelope and combines districts', async () => {
    // Accept events under "instances" as well as "events", and retain results
    // from both districts instead of replacing one district's history.
    const engine = {
        query: async (_query, { variables }) => ({
            inspections: { instances: [{ orgUnit: variables.districtId }] },
        }),
    }
    expect(
        (await loadInspectionHistory(engine, ['district1', 'district2'])).map(
            (e) => e.orgUnit
        )
    ).toStrictEqual(['district1', 'district2'])
})

test('rejects malformed or partially failed history instead of treating it as complete', async () => {
    // A response without an events/instances array is not an empty history.
    await expect(
        loadInspectionHistory({ query: async () => ({ inspections: {} }) }, [
            'district1',
        ])
    ).rejects.toThrow()
    // If page two fails, page one's events must not be returned as a complete
    // history: missing events could give schools a misleading priority.
    const engine = {
        query: async (_query, { variables }) => {
            if (variables.page === 2) {
                throw new Error('Request failed')
            }
            return { inspections: { events: batch } }
        },
    }
    await expect(loadInspectionHistory(engine, ['district1'])).rejects.toThrow(
        /Request failed/
    )
})

test('does not start a cancelled request', async () => {
    // Simulate cancellation before loading begins. Reject the operation and
    // leave the engine untouched to avoid unnecessary network traffic.
    let called = false
    const controller = new AbortController()
    controller.abort()
    await expect(
        loadInspectionHistory(
            {
                query: async () => {
                    called = true
                },
            },
            ['district1'],
            controller.signal
        )
    ).rejects.toThrow()
    expect(called).toBe(false)
})
