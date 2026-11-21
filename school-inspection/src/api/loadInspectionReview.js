// Load the answers and school details needed for Review.

import {
    getVisitDay,
    selectEarlierInspections,
    selectPreviousInspection,
    mapInspectionValues,
} from '../utils/inspectionReview/inspectionComparison.js'
import { createDraftInspection } from '../utils/inspectionReview/inspectionDraft.js'
import { SCHOOL_INSPECTION_PROGRAM, SCHOOL_INSPECTION_STAGE } from './config.js'
import { inspectionReviewQuery } from './inspectionQueries.js'
import { loadCompletedInspection } from './loadCompletedInspection.js'

const PAGE_SIZE = 100

// Include the selected day. The shared selector applies the exact date boundary.
export const previousInspectionsQuery = {
    inspections: {
        resource: 'tracker/events',
        params: ({ schoolId, day, page }) => ({
            program: SCHOOL_INSPECTION_PROGRAM,
            orgUnit: schoolId,
            orgUnitMode: 'SELECTED',
            status: 'COMPLETED',
            ...(day ? { occurredBefore: day } : {}),
            fields: inspectionReviewQuery.inspection.params.fields,
            order: 'occurredAt:desc',
            pageSize: PAGE_SIZE,
            page,
        }),
    },
}

// Get the school name and district.
const schoolQuery = {
    school: {
        resource: 'organisationUnits',
        id: ({ schoolId }) => schoolId,
        params: { fields: 'id,displayName,parent[id,displayName]' },
    },
}

// occurredBefore is an exclusive boundary, so request through the following day.
export const dayAfter = (value) => {
    const day = getVisitDay(value)
    if (!day) {
        return null
    }
    const next = new Date(`${day}T00:00:00Z`)
    next.setUTCDate(next.getUTCDate() + 1)
    return next.toISOString().slice(0, 10)
}

// Read every page before selecting a reference visit.
const loadInspectionEvents = async (engine, current, signal) => {
    const events = []
    let page = 1
    while (true) {
        const result = await engine.query(previousInspectionsQuery, {
            variables: {
                schoolId: current.orgUnit,
                day: dayAfter(current.occurredAt),
                page,
            },
            signal,
        })
        const response = result.inspections
        const items = response?.events ?? response?.instances
        if (!Array.isArray(items)) {
            throw new Error('Unexpected inspection history response')
        }
        events.push(...items)
        const pageCount = response.pager?.pageCount ?? response.pageCount
        if (pageCount != null ? page >= pageCount : items.length < PAGE_SIZE) {
            break
        }
        page += 1
    }
    return events
}

// A draft keeps its selected event ID through the form and Review.
// undefined means an older draft needs a lookup; null means no previous visit was found.
export const loadPreviousInspection = async (engine, current, signal) => {
    const { referenceEventId } = current
    if (referenceEventId === null) {
        return null
    }
    if (referenceEventId !== undefined) {
        const previous = await loadCompletedInspection(
            engine,
            {
                eventId: referenceEventId,
                schoolId: current.orgUnit,
            },
            signal
        )
        if (!selectPreviousInspection(current, [previous])) {
            throw new Error(
                'Reference inspection is outside the selected visit history'
            )
        }
        return previous
    }
    const events = await loadInspectionEvents(engine, current, signal)
    const previous = selectPreviousInspection(current, events)
    mapInspectionValues(previous)
    return previous
}

// The earlier inspections decide which inspection type the visit can be.
export const loadEarlierInspections = (engine, current, signal) =>
    loadInspectionEvents(engine, current, signal).then((events) =>
        selectEarlierInspections(current, events)
    )

// A pinned reference event (draft) is kept as the previous visit. The earlier
// inspections are still needed to know whether the visit is routine or follow-up.
export const loadInspectionSetupHistory = async (engine, current, signal) => {
    const { referenceEventId } = current
    if (referenceEventId === null) {
        return { previous: null, history: [] }
    }
    const history = await loadEarlierInspections(engine, current, signal)
    const previous =
        referenceEventId === undefined
            ? (history[0] ?? null)
            : await loadPreviousInspection(engine, current, signal)
    mapInspectionValues(previous)
    return { previous, history }
}

// Check the saved inspection, then load its school and previous visit.
export const loadInspectionReview = async (engine, eventId, signal) => {
    const { inspection: current } = await engine.query(inspectionReviewQuery, {
        variables: { eventId },
        signal,
    })
    if (
        current?.event !== eventId ||
        current.deleted ||
        current.status !== 'COMPLETED' ||
        current.program !== SCHOOL_INSPECTION_PROGRAM ||
        current.programStage !== SCHOOL_INSPECTION_STAGE ||
        !current.orgUnit
    ) {
        throw new Error('Unexpected inspection response')
    }
    mapInspectionValues(current)
    const { school } = await engine.query(schoolQuery, {
        variables: { schoolId: current.orgUnit },
        signal,
    })
    if (school?.id !== current.orgUnit || !school.displayName) {
        throw new Error('Unexpected school response')
    }
    if (!getVisitDay(current.occurredAt)) {
        return {
            current,
            school,
            previous: null,
            historyState: 'date-unavailable',
        }
    }
    // Keep current answers visible if previous answers cannot be loaded.
    try {
        const previous = await loadPreviousInspection(engine, current, signal)
        return { current, school, previous, historyState: 'ready' }
    } catch (error) {
        if (signal?.aborted) {
            throw error
        }
        return { current, school, previous: null, historyState: 'error' }
    }
}

// Current answers are not saved yet. Only load the previous visit from DHIS2.
export const loadDraftInspectionReview = async (engine, draft, signal) => {
    const current = createDraftInspection(
        draft,
        SCHOOL_INSPECTION_PROGRAM,
        SCHOOL_INSPECTION_STAGE
    )
    const school = {
        ...draft.school,
        parent: { displayName: draft.school.districtName },
    }
    if (!getVisitDay(current.occurredAt)) {
        return {
            current,
            school,
            previous: null,
            historyState: 'date-unavailable',
        }
    }
    try {
        const previous = await loadPreviousInspection(
            engine,
            { ...current, referenceEventId: draft.referenceEventId },
            signal
        )
        return { current, school, previous, historyState: 'ready' }
    } catch (error) {
        if (signal?.aborted) {
            throw error
        }
        return { current, school, previous: null, historyState: 'error' }
    }
}
