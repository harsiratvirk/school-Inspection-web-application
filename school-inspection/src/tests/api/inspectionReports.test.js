// Check report storage, sharing and safe retries after the inspection is saved.
import {
    loadInspectionReport,
    saveInspectionReport,
} from '../../api/inspectionReports.js'
import {
    createReportDetails,
    validateInspectionReport,
} from '../../utils/inspectionReview/inspectionReport.js'

const selection = { eventId: 'a1234567890', schoolId: 'Shc3qNhrPAz' }
const plan = {
    approved: true,
    headTeacherName: 'A. Teacher',
    improvements: [
        {
            id: 1,
            description: 'Repair doors',
            dueDate: '2027-01-10',
        },
    ],
}
const report = {
    ...createReportDetails(
        { schoolId: selection.schoolId, inspectionType: 'follow-up', plan },
        new Date('2026-11-19T10:30:00Z')
    ),
    eventId: selection.eventId,
}
const httpError = (status) =>
    Object.assign(new Error(`HTTP ${status}`), {
        details: { httpStatusCode: status },
    })

const makeEngine = () => {
    let stored
    const engine = {
        query: jest.fn(async (query) => {
            if (query.report) {
                if (stored === undefined) {
                    throw httpError(404)
                }
                return { report: stored }
            }
            if (query.metadata) {
                return { metadata: { id: 'm1234567890' } }
            }
            return {
                sharing: {
                    object: {
                        publicAccess: 'rw------',
                        userAccesses: [],
                        userGroupAccesses: [
                            { id: 'g1234567890', access: 'r-rw----' },
                            { id: 'g0000000000', access: 'rw------' },
                        ],
                    },
                },
            }
        }),
        mutate: jest.fn(async (mutation) => {
            if (mutation.resource === 'sharing') {
                return { status: 'OK' }
            }
            stored = mutation.data
            return { status: 'OK' }
        }),
    }
    return {
        engine,
        setStored: (value) => {
            stored = value
        },
    }
}

test('creates an empty key, restricts sharing, then writes the approved report', async () => {
    const { engine } = makeEngine()
    await saveInspectionReport(engine, report)
    const writes = engine.mutate.mock.calls.map(([mutation]) => mutation)
    expect(writes.map(({ type }) => type)).toEqual([
        'create',
        'create',
        'update',
    ])
    expect(writes[0].data).toEqual({})
    expect(writes[0].resource).toBe(
        `dataStore/school-inspection-reports/${selection.eventId}`
    )
    expect(writes[1].resource).toBe('sharing')
    expect(writes[1].data.object).toMatchObject({
        publicAccess: '--------',
        externalAccess: false,
        userGroupAccesses: [{ id: 'g1234567890', access: 'r-------' }],
    })
    expect(writes[2].data).toEqual(validateInspectionReport(report, selection))
    expect(await loadInspectionReport(engine, selection)).toEqual(
        validateInspectionReport(report, selection)
    )
})

test('retries reuse the saved event key and do not overwrite a different report', async () => {
    const { engine } = makeEngine()
    await saveInspectionReport(engine, report)
    engine.mutate.mockClear()
    await saveInspectionReport(engine, report)
    expect(engine.mutate).not.toHaveBeenCalled()
    await expect(
        saveInspectionReport(engine, { ...report, inspectionType: 'routine' })
    ).rejects.toThrow('different report')
    expect(engine.mutate).not.toHaveBeenCalled()
})

test('does not write names or report content if sharing cannot be configured', async () => {
    const { engine } = makeEngine()
    engine.mutate.mockImplementation(async (mutation) => {
        if (mutation.resource === 'sharing') {
            throw httpError(403)
        }
        return { status: 'OK' }
    })
    await expect(saveInspectionReport(engine, report)).rejects.toThrow('403')
    expect(
        engine.mutate.mock.calls.some(
            ([mutation]) => mutation.type === 'update'
        )
    ).toBe(false)
})

test('404 means no report; 403 and network failures remain errors', async () => {
    const { engine, setStored } = makeEngine()
    expect(await loadInspectionReport(engine, selection)).toBeNull()
    setStored({})
    expect(await loadInspectionReport(engine, selection)).toBeNull()
    for (const error of [httpError(403), new Error('offline')]) {
        engine.query.mockRejectedValueOnce(error)
        await expect(loadInspectionReport(engine, selection)).rejects.toBe(
            error
        )
    }
})

// Reports saved earlier may still contain a responsible person; it is ignored.
test('reads saved reports that still have a responsible person', () => {
    const legacy = {
        ...report,
        improvements: [{ ...report.improvements[0], responsible: 'Caretaker' }],
    }
    expect(validateInspectionReport(legacy, selection)).toEqual(
        validateInspectionReport(report, selection)
    )
})

test('rejects reports linked to another school or visit', async () => {
    const { engine, setStored } = makeEngine()
    setStored({ ...report, schoolId: 'RVonF1pqAyH' })
    await expect(loadInspectionReport(engine, selection)).rejects.toThrow()
    setStored({ ...report, eventId: 'b1234567890' })
    await expect(loadInspectionReport(engine, selection)).rejects.toThrow()
})

test('builds an approved snapshot and ignores only fully empty improvement rows', () => {
    const input = {
        schoolId: selection.schoolId,
        inspectionType: 'routine',
        plan: {
            ...plan,
            headTeacherName: '  A. Teacher  ',
            improvements: [
                ...plan.improvements,
                { description: '', dueDate: '' },
            ],
        },
    }
    const details = createReportDetails(input)
    input.plan.improvements[0] = { description: 'Changed later' }
    expect(details.approval.headTeacherName).toBe('A. Teacher')
    expect(details.improvements).toHaveLength(1)
    expect(details.improvements[0].description).toBe('Repair doors')
    expect(() =>
        createReportDetails({ ...input, plan: { ...plan, approved: false } })
    ).toThrow()
    expect(() =>
        createReportDetails({ ...input, inspectionType: undefined })
    ).toThrow()
    expect(() =>
        createReportDetails({
            ...input,
            plan: {
                ...plan,
                improvements: [{ description: '', dueDate: '2026-12-01' }],
            },
        })
    ).toThrow()
})
