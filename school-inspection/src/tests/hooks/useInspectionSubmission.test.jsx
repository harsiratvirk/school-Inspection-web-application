import { useDataEngine, useDataMutation } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { SECTIONS } from '../../api/fields.js'
import { saveInspectionReport } from '../../api/inspectionReports.js'
import { useInspectionSubmission } from '../../hooks/useInspectionSubmission.js'

jest.mock('@dhis2/app-runtime', () => ({
    ...jest.requireActual('@dhis2/app-runtime'),
    useDataEngine: jest.fn(),
    useDataMutation: jest.fn(),
}))
jest.mock('../../api/inspectionReports.js', () => ({
    saveInspectionReport: jest.fn(),
}))

// Exercise the real hook without sending anything to DHIS2.
test('retries the frozen report without creating another inspection', async () => {
    const eventId = 'Abc12345678'
    const school = { id: 'Shc3qNhrPAz', inspectionReady: true }
    const values = Object.fromEntries(
        SECTIONS.flatMap(({ fields }) =>
            fields.map((field) => [
                field.id,
                field.type === 'number' ? '0' : 'false',
            ])
        )
    )
    const submit = jest.fn().mockResolvedValue({
        status: 'OK',
        bundleReport: {
            typeReportMap: {
                EVENT: {
                    stats: { created: 1 },
                    objectReports: [{ uid: eventId }],
                },
            },
        },
    })
    useDataEngine.mockReturnValue({})
    useDataMutation.mockReturnValue([submit, { loading: false, error: null }])
    saveInspectionReport
        .mockRejectedValueOnce(new Error('Report could not be saved'))
        .mockResolvedValueOnce({})
    const onSubmitted = jest.fn()
    const onPendingReport = jest.fn()
    const props = {
        school,
        values,
        occurredAt: '2025-01-15',
        onSubmitted,
        onPendingReport,
        reportDetails: {
            schoolId: school.id,
            inspectionType: 'routine',
            occurredAt: '2025-01-15',
            plan: {
                approved: true,
                headTeacherName: 'A. Teacher',
                improvements: [],
            },
        },
    }
    let result
    const Harness = () => {
        result = useInspectionSubmission(props)
        return null
    }
    const container = document.createElement('div')
    const root = createRoot(container)
    const previousActEnvironment = global.IS_REACT_ACT_ENVIRONMENT
    global.IS_REACT_ACT_ENVIRONMENT = true
    try {
        await act(async () => root.render(<Harness />))
        await act(async () => result.onSend())
        expect(result.savedEventId).toBe(eventId)
        expect(result.submitError).toBe('Report could not be saved')
        expect(onSubmitted).not.toHaveBeenCalled()
        expect(onPendingReport).toHaveBeenCalledWith(
            expect.objectContaining({ eventId })
        )
        const snapshot = saveInspectionReport.mock.calls[0][1]

        // Later changes must not alter the already approved report used by a retry.
        props.reportDetails = {
            ...props.reportDetails,
            plan: {
                ...props.reportDetails.plan,
                headTeacherName: 'Changed name',
            },
        }
        await act(async () => root.render(<Harness />))
        await act(async () => result.onSend())
        expect(submit).toHaveBeenCalledTimes(1)
        expect(saveInspectionReport).toHaveBeenCalledTimes(2)
        expect(saveInspectionReport.mock.calls[1][1]).toEqual(snapshot)
        expect(result.reportSaved).toBe(true)
        expect(onSubmitted).toHaveBeenCalledWith({ eventId, school })
    } finally {
        await act(async () => root.unmount())
        global.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment
        jest.clearAllMocks()
    }
})
