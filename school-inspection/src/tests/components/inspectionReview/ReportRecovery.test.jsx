// Check that a failed report save can be retried without creating another inspection.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { SECTIONS } from '../../../api/fields.js'
import ReviewContent from '../../../components/inspectionReview/ReviewContent.jsx'

jest.mock('@/api/config', () => jest.requireActual('../../../api/config.js'), {
    virtual: true,
})
jest.mock('react-router', () => {
    const { TextEncoder, TextDecoder } = jest.requireActual('util')
    global.TextEncoder = TextEncoder
    global.TextDecoder = TextDecoder
    return jest.requireActual('react-router')
})
jest.mock('@/api/fields', () => jest.requireActual('../../../api/fields.js'), {
    virtual: true,
})
jest.mock(
    '@/utils/toNumber',
    () => jest.requireActual('../../../utils/toNumber.js'),
    { virtual: true }
)
jest.mock('../../../hooks/useReviewComparisons.js', () => ({
    useReviewComparisons: () => ({
        groups: [],
        showPreviousInspection: false,
        hasWarnings: false,
        censusState: 'ready',
    }),
}))
jest.mock(
    '../../../components/inspectionReview/ReviewAnalytics.jsx',
    () => () => null
)

// The real router must retain the pending job without resetting the review after Tracker saves.
test.each(['routine', 'follow-up'])(
    'restores a %s report-only retry after refreshing the review route',
    async (inspectionType) => {
        global.IS_REACT_ACT_ENVIRONMENT = true
        const container = document.createElement('div')
        document.body.appendChild(container)
        let root = createRoot(container),
            locationSnapshot,
            stored,
            failReport = true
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
        const plan = {
            approved: true,
            headTeacherName: 'A. Teacher',
            improvements: [],
        }
        const draft = {
            schoolId: school.id,
            school,
            values,
            occurredAt: '2020-03-10',
            inspectionType,
            ...(inspectionType === 'follow-up'
                ? {
                      followUpReview: {
                          sourceEventId: 'b1234567890',
                          sourceVisitDate: '2020-03-01',
                          visitDate: '2020-03-10',
                          items: [
                              {
                                  id: 1,
                                  description: 'Repair the doors',
                                  confirmedDone: true,
                              },
                              {
                                  id: 2,
                                  description: 'Check the toilets',
                                  confirmedDone: false,
                              },
                          ],
                      },
                  }
                : {}),
            reportPlan: plan,
        }
        const current = {
            orgUnit: school.id,
            occurredAt: draft.occurredAt,
            notes: [],
            dataValues: Object.entries(values).map(([dataElement, value]) => ({
                dataElement,
                value,
            })),
        }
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
        const store = (type, query) => {
            if (type === 'read') {
                if (stored === undefined) {
                    throw Object.assign(new Error('Missing'), {
                        details: { httpStatusCode: 404 },
                    })
                }
                return stored
            }
            if (type === 'replace' && failReport) {
                throw new Error('Report connection failed')
            }
            stored = query.data
            return { status: 'OK' }
        }
        const data = {
            tracker,
            'dataStore/school-inspection-reports': store,
            [`dataStore/school-inspection-reports/${eventId}`]: store,
            [`dataStore/school-inspection-reports/${eventId}/metaData`]: {
                id: 'm1234567890',
            },
            sharing: (type) =>
                type === 'read'
                    ? {
                          object: {
                              publicAccess: 'rw------',
                              userAccesses: [],
                              userGroupAccesses: [],
                          },
                      }
                    : { status: 'OK' },
        }
        const Review = () => {
            const location = useLocation()
            locationSnapshot = location
            return (
                <ReviewContent
                    current={current}
                    school={school}
                    historyState="ready"
                    draft={location.state.inspectionDraft}
                    navigationState={location.state}
                />
            )
        }
        const render = async (entry) =>
            act(async () =>
                root.render(
                    <CustomDataProvider data={data}>
                        <MemoryRouter initialEntries={[entry]}>
                            <Routes>
                                <Route
                                    path="/inspection/review"
                                    element={<Review />}
                                />
                                <Route
                                    path="/inspection/submitted"
                                    element={<div>Saved successfully</div>}
                                />
                            </Routes>
                        </MemoryRouter>
                    </CustomDataProvider>
                )
            )
        const button = (text) =>
            [...container.querySelectorAll('button')].find(
                (item) => item.textContent === text
            )
        try {
            await render({
                pathname: '/inspection/review',
                search: `?schoolId=${school.id}`,
                state: { inspectionDraft: draft, resourceSkipped: true },
            })
            // Other tabs stay locked until the answers are confirmed.
            await act(async () => button('2. View results').click())
            expect(
                button('1. Check answers').getAttribute('aria-selected')
            ).toBe('true')
            await act(async () =>
                container.querySelector('[name="reviewChecked"]').click()
            )
            await act(async () => button('2. View results').click())
            await act(async () => button('Back to check answers').click())
            // Changing tabs preserves both the confirmation and the report plan.
            expect(
                container.querySelector('[name="reviewChecked"]').checked
            ).toBe(true)
            expect(
                container.querySelector('[name="headTeacherName"]').value
            ).toBe('A. Teacher')
            await act(async () => button('2. View results').click())
            await act(async () => button('Send inspection').click())
            expect(container.textContent).toContain(
                'Inspection saved. Some details still need saving.'
            )
            expect(locationSnapshot.state.pendingReport.eventId).toBe(eventId)
            if (inspectionType === 'follow-up') {
                expect(
                    locationSnapshot.state.pendingReport.report.followUpReview
                ).toEqual(draft.followUpReview)
            }
            expect(
                container.querySelector('[name="headTeacherName"]').disabled
            ).toBe(true)
            expect(button('Back to resource count').disabled).toBe(true)
            expect(tracker).toHaveBeenCalledTimes(1)
            const restored = locationSnapshot
            act(() => root.unmount())
            root = createRoot(container)
            await render(restored)
            expect(button('Retry saving')).toBeDefined()
            failReport = false
            await act(async () => button('Retry saving').click())
            expect(container.textContent).toContain('Saved successfully')
            expect(tracker).toHaveBeenCalledTimes(1)
            expect(stored.approval.headTeacherName).toBe('A. Teacher')
            if (inspectionType === 'follow-up') {
                expect(stored.followUpReview).toEqual(draft.followUpReview)
            }
        } finally {
            act(() => root.unmount())
            container.remove()
        }
    }
)
