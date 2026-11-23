// Check final submission and the report details sent with it.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { SECTIONS } from '../../../api/fields.js'
import ReviewSubmission from '../../../components/inspectionReview/ReviewSubmission.jsx'

jest.mock('@/api/fields', () => jest.requireActual('../../../api/fields.js'), {
    virtual: true,
})
jest.mock(
    '@/utils/toNumber',
    () => jest.requireActual('../../../utils/toNumber.js'),
    { virtual: true }
)

const school = {
    id: 'Shc3qNhrPAz',
    displayName: 'Albion LBS',
    inspectionReady: true,
}
const eventId = 'a1234567890'
const values = Object.fromEntries(
    SECTIONS.flatMap(({ fields }) =>
        fields.flatMap((field) => [
            [field.id, field.type === 'number' ? '6' : 'true'],
            ...(field.conditionId ? [[field.conditionId, '3']] : []),
        ])
    )
)
const current = {
    event: null,
    orgUnit: school.id,
    occurredAt: '2020-03-10',
    notes: [{ value: 'Saved comments' }],
    dataValues: Object.entries(values).map(([dataElement, value]) => ({
        dataElement,
        value,
    })),
}
const plan = {
    approved: true,
    headTeacherName: 'A. Teacher',
    improvements: [
        {
            id: 1,
            description: 'Repair the doors',
            dueDate: '2027-01-10',
        },
    ],
}
let container, root
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
})
const button = (text) =>
    [...container.querySelectorAll('button')].find(
        (item) => item.textContent === text
    )

// Use the real SDK for both Tracker and Data Store. No real instance is written to.
test.each([false, true])(
    'retries only the report after failure (restore review: %s)',
    async (restoreReview) => {
        let stored, pending
        let failUpdate = true
        const missing = Object.assign(new Error('Missing'), {
            details: { httpStatusCode: 404 },
        })
        const tracker = jest.fn().mockResolvedValue({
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
        const reportApi = jest.fn((type, query) => {
            if (type === 'read') {
                if (stored === undefined) {
                    throw missing
                }
                return stored
            }
            if (type === 'replace' && failUpdate) {
                failUpdate = false
                throw new Error('Connection lost while saving report')
            }
            stored = query.data
            return { status: 'OK' }
        })
        const sharing = jest.fn((type) =>
            type === 'read'
                ? {
                      object: {
                          publicAccess: 'rw------',
                          userAccesses: [],
                          userGroupAccesses: [],
                      },
                  }
                : { status: 'OK' }
        )
        const data = {
            tracker,
            'dataStore/school-inspection-reports': reportApi,
            [`dataStore/school-inspection-reports/${eventId}`]: reportApi,
            [`dataStore/school-inspection-reports/${eventId}/metaData`]: {
                id: 'm1234567890',
            },
            sharing,
        }
        const onSubmitted = jest.fn()
        const render = async (restored) =>
            act(async () =>
                root.render(
                    <CustomDataProvider data={data}>
                        <ReviewSubmission
                            current={current}
                            school={school}
                            plan={plan}
                            inspectionType="follow-up"
                            canSubmit
                            onSubmitted={onSubmitted}
                            onBack={jest.fn()}
                            onPendingReport={(job) => {
                                pending = job
                            }}
                            pendingReport={restored}
                        />
                    </CustomDataProvider>
                )
            )
        await render()
        await act(async () => button('Send inspection').click())
        expect(tracker).toHaveBeenCalledTimes(1)
        expect(pending.eventId).toBe(eventId)
        expect(pending.report.inspectionType).toBe('follow-up')
        expect(pending.report.approval.headTeacherName).toBe('A. Teacher')
        expect(container.textContent).toContain(
            'Inspection saved. Some details still need saving.'
        )
        expect(onSubmitted).not.toHaveBeenCalled()
        // Reopening the review uses the pending snapshot, never another Tracker POST.
        if (restoreReview) {
            act(() => root.unmount())
            root = createRoot(container)
            await render(pending)
        }
        await act(async () => button('Retry saving').click())
        expect(tracker).toHaveBeenCalledTimes(1)
        expect(onSubmitted).toHaveBeenCalledWith({ eventId, school })
        expect(stored.improvements[0].description).toBe('Repair the doors')
        expect(stored.approval.approved).toBe(true)
        expect(
            reportApi.mock.calls.filter(([type]) => type === 'create')
        ).toHaveLength(1)
    }
)
