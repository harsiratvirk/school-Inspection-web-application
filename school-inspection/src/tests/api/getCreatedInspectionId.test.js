import { getCreatedInspectionId } from '../../api/getCreatedInspectionId.js'

// Simulate Tracker import reports, including failures in a resolved API response.
const eventId = 'Abc12345678'
const report = (eventReport = {}, status = 'OK') => ({
    status,
    bundleReport: {
        typeReportMap: {
            EVENT: {
                stats: { created: 1 },
                objectReports: [{ uid: eventId }],
                ...eventReport,
            },
        },
    },
})

test('returns the created ID for successful imports, including warnings', () => {
    expect(getCreatedInspectionId(report())).toBe(eventId)
    expect(getCreatedInspectionId(report({}, 'WARNING'))).toBe(eventId)
})

test('never treats rejected, missing or ambiguous imports as a saved inspection', () => {
    const responses = [
        undefined,
        {},
        report({}, 'ERROR'),
        report({ stats: { created: 0 } }),
        report({ stats: { created: 2 } }),
        report({ objectReports: [] }),
        report({ objectReports: [{ uid: eventId }, { uid: 'Other123456' }] }),
        report({ objectReports: [{ uid: 'invalid' }] }),
        report({
            objectReports: [
                { uid: eventId, errorReports: [{ message: 'Invalid value' }] },
            ],
        }),
    ]
    responses.forEach((response) => {
        expect(getCreatedInspectionId(response)).toBeNull()
    })
})
