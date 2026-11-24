// Utility functions to load inspection history for districts and schools.

import { SCHOOL_INSPECTION_PROGRAM, SCHOOL_INSPECTION_STAGE } from './config.js'

// Ask DHIS2 for maximum of 100 inspections per page.
const PAGE_SIZE = 100

// Use SELECTED for one school and DESCENDANTS for a district.
export const inspectionHistoryQuery = {
    inspections: {
        resource: 'tracker/events',
        params: ({ orgUnitId, page, orgUnitMode = 'DESCENDANTS' }) => ({
            program: SCHOOL_INSPECTION_PROGRAM,
            orgUnit: orgUnitId,
            orgUnitMode,
            status: 'COMPLETED',
            fields: 'event,orgUnit,program,programStage,status,occurredAt,createdAt,deleted',
            order: 'occurredAt:desc',
            pageSize: PAGE_SIZE,
            page,
        }),
    },
}

// Load districts or one selected school, including every page.
export const loadInspectionHistory = async (
    engine,
    { orgUnitIds, orgUnitMode = 'DESCENDANTS' },
    signal
) => {
    // Independent scopes can load in parallel.
    const scopeEvents = await Promise.all(
        orgUnitIds.map(async (orgUnitId) => {
            const events = []
            let page = 1

            // Read every page before treating a missing school as having no history.
            while (true) {
                // If the request was aborted, throw an error to stop further processing.
                if (signal?.aborted) {
                    throw new Error('Inspection request cancelled')
                }

                // Ask DHIS2 for the next page of inspection events for this scope.
                const result = await engine.query(inspectionHistoryQuery, {
                    variables: { orgUnitId, page, orgUnitMode },
                    signal,
                })

                // Extract the events from the response.
                const response = result.inspections
                const items = response?.events ?? response?.instances
                if (!Array.isArray(items)) {
                    throw new Error('Unexpected inspection response')
                }

                // Add the events to the list and check if there are more pages to fetch.
                events.push(
                    ...items.filter(
                        (event) =>
                            event.program === SCHOOL_INSPECTION_PROGRAM &&
                            event.programStage === SCHOOL_INSPECTION_STAGE &&
                            event.status === 'COMPLETED' &&
                            !event.deleted
                    )
                )
                const pageCount =
                    response.pager?.pageCount ?? response.pageCount
                if (
                    pageCount != null
                        ? page >= pageCount
                        : items.length < PAGE_SIZE
                ) {
                    return events
                }
                page += 1
            }
        })
    )

    // Flatten the list of events from all districts into a single array and return it.
    return scopeEvents.flat()
}
