import i18n from '@dhis2/d2-i18n'
import { validateInspectionReport } from '../utils/inspectionReview/inspectionReport.js'
import { SCHOOL_INSPECTION_PROGRAM } from './config.js'

// Determines where the reports are stored in the Data Store.
export const INSPECTION_REPORT_NAMESPACE = 'school-inspection-reports'
const resource = `dataStore/${INSPECTION_REPORT_NAMESPACE}`
const reportQuery = { report: { resource, id: ({ eventId }) => eventId } }
const statusCode = (error) =>
    error?.details?.httpStatusCode ??
    error?.details?.statusCode ??
    error?.details?.response?.httpStatusCode ??
    error?.statusCode ??
    error?.status
//This is useful because the code first creates an empty report in the Data Store,
// before filling it with content. Therefore, the app must be able to distinguish between an empty report
// and a fully saved report.
const isEmpty = (value) =>
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === 0

//Attempting to retrieve a report. If it does not exist, null is returned.
const readEntry = async (engine, eventId, signal) => {
    try {
        const { report } = await engine.query(reportQuery, {
            variables: { eventId },
            signal,
        })
        return report
    } catch (error) {
        if (statusCode(error) === 404) {
            return null
        }
        throw error
    }
}

//Retrieves the report and checks that the data is valid.
export const loadInspectionReport = async (engine, selection, signal) => {
    const report = await readEntry(engine, selection.eventId, signal)
    return report == null || isEmpty(report)
        ? null
        : validateInspectionReport(report, selection)
}

const programSharingQuery = {
    sharing: {
        resource: 'sharing',
        params: { type: 'program', id: SCHOOL_INSPECTION_PROGRAM },
    },
}
const readAccess = (access) => (access?.[2] === 'r' ? 'r-------' : '--------')

// Only users/groups with program data-read access receive read access. The creator remains owner.
const prepareEntrySharing = async (engine, eventId) => {
    const [{ sharing }, { metadata }] = await Promise.all([
        engine.query(programSharingQuery),
        engine.query({
            metadata: { resource: `${resource}/${eventId}/metaData` },
        }),
    ])
    const program = sharing?.object
    if (
        !metadata?.id ||
        !program ||
        typeof program.publicAccess !== 'string' ||
        !Array.isArray(program.userAccesses ?? []) ||
        !Array.isArray(program.userGroupAccesses ?? [])
    ) {
        throw new Error(i18n.t('Could not determine report sharing'))
    }
    const readers = (items) =>
        items
            .filter(({ access }) => access?.[2] === 'r')
            .map(({ id }) => ({ id, access: 'r-------' }))
    await engine.mutate({
        resource: 'sharing',
        type: 'create',
        params: { type: 'dataStore', id: metadata.id },
        data: {
            object: {
                publicAccess: readAccess(program.publicAccess),
                externalAccess: false,
                userAccesses: readers(program.userAccesses ?? []),
                userGroupAccesses: readers(program.userGroupAccesses ?? []),
            },
        },
    })
}

// A retry uses the same event key, instead of creating another Tracker inspection.
export const saveInspectionReport = async (engine, report) => {
    const selection = { eventId: report.eventId, schoolId: report.schoolId }
    const validated = validateInspectionReport(report, selection)
    const existing = await readEntry(engine, report.eventId)
    if (existing != null && !isEmpty(existing)) {
        const saved = validateInspectionReport(existing, selection)
        if (JSON.stringify(saved) === JSON.stringify(validated)) {
            return saved
        }
        throw new Error(
            i18n.t(
                'A different report has already been saved for this inspection'
            )
        )
    }
    if (existing == null) {
        await engine.mutate({
            // App Runtime create mutations need the key in the resource path.
            resource: `${resource}/${report.eventId}`,
            type: 'create',
            data: {},
        })
    }
    await prepareEntrySharing(engine, report.eventId)
    await engine.mutate({
        resource,
        id: report.eventId,
        type: 'update',
        data: validated,
    })
    const saved = await loadInspectionReport(engine, selection)
    if (JSON.stringify(saved) !== JSON.stringify(validated)) {
        throw new Error(
            i18n.t('DHIS2 did not confirm that the report was saved')
        )
    }
    return saved
}
