import { SCHOOL_INSPECTION_PROGRAM, SCHOOL_INSPECTION_STAGE } from './config.js'
import { dayAfter } from './loadInspectionReview.js'

const PAGE_SIZE = 100
const schoolsQuery = {
    school: {
        resource: 'organisationUnits',
        id: ({ schoolId }) => schoolId,
        // The district's name is shown as the cluster in the comparison
        params: { fields: 'id,parent[id,displayName]' },
    },
    program: {
        resource: `programs/${SCHOOL_INSPECTION_PROGRAM}`,
        params: { fields: 'organisationUnits[id,displayName,parent[id]]' },
    },
}
const historyQuery = {
    inspections: {
        resource: 'tracker/events',
        params: ({ districtId, schoolId, day, page }) => ({
            program: SCHOOL_INSPECTION_PROGRAM,
            orgUnit: districtId ?? schoolId,
            orgUnitMode: districtId ? 'DESCENDANTS' : 'SELECTED',
            status: 'COMPLETED',
            occurredBefore: dayAfter(day),
            fields: 'event,orgUnit,program,programStage,status,deleted,occurredAt,createdAt,dataValues[dataElement,value]',
            order: 'occurredAt:desc',
            pageSize: PAGE_SIZE,
            page,
        }),
    },
}
const learnersQuery = {
    learners: { resource: 'dataStore/school-inspection/exampleLearners' },
}

// Use the chosen school's district, and read every page before comparing schools.
export const loadAnalyticsHistory = async (
    engine,
    { schoolId, day },
    signal
) => {
    const metadata = await engine.query(schoolsQuery, {
        variables: { schoolId },
        signal,
    })
    if (
        metadata.school?.id !== schoolId ||
        !Array.isArray(metadata.program?.organisationUnits)
    ) {
        throw new Error('Unexpected analytics school response')
    }
    const districtId = metadata.school.parent?.id
    const schools = metadata.program.organisationUnits.filter((school) =>
        districtId ? school.parent?.id === districtId : school.id === schoolId
    )
    const events = []
    let page = 1
    while (true) {
        if (signal?.aborted) {
            throw new Error('Analytics request cancelled')
        }
        const { inspections } = await engine.query(historyQuery, {
            variables: { districtId, schoolId, day, page },
            signal,
        })
        const items = inspections?.events ?? inspections?.instances
        if (!Array.isArray(items)) {
            throw new Error('Unexpected analytics history response')
        }
        events.push(
            ...items.filter(
                (event) =>
                    !event.deleted &&
                    event.status === 'COMPLETED' &&
                    event.program === SCHOOL_INSPECTION_PROGRAM &&
                    event.programStage === SCHOOL_INSPECTION_STAGE
            )
        )
        const pageCount = inspections.pager?.pageCount ?? inspections.pageCount
        if (pageCount != null ? page >= pageCount : items.length < PAGE_SIZE) {
            break
        }
        page += 1
    }
    // Learner figures from the source branch are examples stored separately in DHIS2.
    // Missing example figures must not prevent the inspection charts from loading.
    let learners = {}
    try {
        const result = await engine.query(learnersQuery, { signal })
        learners = result.learners ?? {}
    } catch (error) {
        if (signal?.aborted) {
            throw error
        }
    }
    const clusterName = metadata.school.parent?.displayName ?? null
    return { events, schools, learners, clusterName }
}
