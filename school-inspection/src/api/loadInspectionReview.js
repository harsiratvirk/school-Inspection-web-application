// Load the answers and school details needed for Review.

import {
    getVisitDay,
    selectPreviousInspection,
    selectLatestInspection,
    mapInspectionValues,
} from '../utils/inspectionReview/inspectionComparison.js'
import { createDraftInspection } from '../utils/inspectionReview/inspectionDraft.js'
import { SCHOOL_INSPECTION_PROGRAM, SCHOOL_INSPECTION_STAGE } from './config.js'

const EVENT_FIELDS =
    'event,orgUnit,program,programStage,status,occurredAt,deleted,dataValues[dataElement,value],notes[value]'
const PAGE_SIZE = 100

// Load the exact inspection selected by its ID.
export const inspectionReviewQuery = {
    inspection: {
        resource: 'tracker/events',
        id: ({ eventId }) => eventId,
        params: { fields: EVENT_FIELDS },
    },
}

// Find completed visits for this school before the current visit.
export const previousInspectionsQuery = {
    inspections: {
        resource: 'tracker/events',
        params: ({ schoolId, day, page }) => ({
            program: SCHOOL_INSPECTION_PROGRAM,
            orgUnit: schoolId,
            orgUnitMode: 'SELECTED',
            status: 'COMPLETED',
            ...(day ? { occurredBefore: day } : {}),
            fields: EVENT_FIELDS,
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

// Read all result pages before choosing the previous visit.
// Changed to allow both the date picker and Review to reuse the same function to
// find the last completed inspection prior to the selected visit date.
const loadInspectionEvents = async (engine, current, signal) => {
    const events = []
    let page = 1
    while (true) {
        const result = await engine.query(previousInspectionsQuery, {
            variables: {
                schoolId: current.orgUnit,
                day: getVisitDay(current.occurredAt),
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

export const loadPreviousInspection = async (engine, current, signal) => {
    const events = await loadInspectionEvents(engine, current, signal)
    const previous = selectPreviousInspection(current, events)
    mapInspectionValues(previous)
    return previous
}

// Setup also checks the selected day for duplicates. Review keeps its strict earlier-date rule.
export const loadInspectionSetupHistory = async (engine, current, signal) => {
    const day = getVisitDay(current.occurredAt)
    const nextDay = new Date(`${day}T00:00:00Z`)
    nextDay.setUTCDate(nextDay.getUTCDate() + 1)
    const until = nextDay.toISOString().slice(0, 10)
    const events = await loadInspectionEvents(
        engine,
        { ...current, occurredAt: until },
        signal
    )
    const previous = selectPreviousInspection(current, events)
    const latest = selectPreviousInspection(
        { ...current, occurredAt: until },
        events
    )
    return {
        previous,
        sameDay: getVisitDay(latest?.occurredAt) === day ? latest : null,
    }
}

// No date bound: recommendations always belong to the latest completed school visit.
export const loadLatestSchoolInspection = async (engine, schoolId, signal) => {
    const school = {
        orgUnit: schoolId,
        program: SCHOOL_INSPECTION_PROGRAM,
        programStage: SCHOOL_INSPECTION_STAGE,
    }
    const events = await loadInspectionEvents(engine, school, signal)
    return selectLatestInspection(school, events)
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
        const previous = await loadPreviousInspection(engine, current, signal)
        return { current, school, previous, historyState: 'ready' }
    } catch (error) {
        if (signal?.aborted) {
            throw error
        }
        return { current, school, previous: null, historyState: 'error' }
    }
}
