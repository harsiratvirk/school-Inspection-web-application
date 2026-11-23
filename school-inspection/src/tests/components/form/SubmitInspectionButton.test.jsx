// Check submission feedback and retry behavior with mocked DHIS2 requests.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { SECTIONS } from '../../../api/fields.js'
import SubmitInspectionButton from '../../../components/form/SubmitInspectionButton.jsx'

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
const values = Object.fromEntries(
    SECTIONS.flatMap(({ fields }) =>
        fields.flatMap((field) => [
            [field.id, field.type === 'number' ? '6' : 'true'],
            ...(field.conditionId ? [[field.conditionId, '3']] : []),
        ])
    )
)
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

// Use the real DHIS2 mutation hook: unlike a rejected mock Promise, it stores errors in state.
test('shows an SDK mutation error and allows retry before navigating on confirmed success', async () => {
    const tracker = jest
        .fn()
        .mockRejectedValueOnce(new Error('Connection lost'))
        .mockResolvedValueOnce({
            status: 'OK',
            bundleReport: {
                typeReportMap: {
                    EVENT: {
                        stats: { created: 1 },
                        objectReports: [{ uid: 'NewEvent123' }],
                    },
                },
            },
        })
    const onSubmitted = jest.fn()
    await act(async () =>
        root.render(
            <CustomDataProvider data={{ tracker }}>
                <SubmitInspectionButton
                    school={school}
                    values={{
                        ...values,
                        ya5SyA5hej4: '06',
                        XIgpDhDC4Ol: '05',
                        I13NTyLrHBm: '00',
                    }}
                    occurredAt="2020-03-10"
                    onSubmitted={onSubmitted}
                />
            </CustomDataProvider>
        )
    )
    const send = () =>
        [...container.querySelectorAll('button')].find(
            (item) => item.textContent === 'Send inspection'
        )
    await act(async () => send().click())
    expect(tracker).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Connection lost')
    expect(onSubmitted).not.toHaveBeenCalled()
    expect(send().disabled).toBe(false)
    await act(async () => send().click())
    expect(tracker).toHaveBeenCalledTimes(2)
    expect(tracker.mock.calls[1][1].data.events[0].dataValues).toEqual(
        expect.arrayContaining([
            { dataElement: 'ya5SyA5hej4', value: '6' },
            { dataElement: 'XIgpDhDC4Ol', value: '5' },
            { dataElement: 'I13NTyLrHBm', value: '0' },
        ])
    )
    expect(onSubmitted).toHaveBeenCalledWith({ eventId: 'NewEvent123', school })
    expect(container.textContent).toContain('Inspection submitted')
})

test('shows Tracker validation details instead of a generic forbidden message', async () => {
    const tracker = jest.fn().mockRejectedValue(
        Object.assign(new Error('Forbidden'), {
            details: {
                response: {
                    validationReport: {
                        errorReports: [
                            {
                                message:
                                    'School is not assigned to the inspection program.',
                            },
                        ],
                    },
                },
            },
        })
    )
    const onSubmitted = jest.fn()
    await act(async () =>
        root.render(
            <CustomDataProvider data={{ tracker }}>
                <SubmitInspectionButton
                    school={school}
                    values={values}
                    occurredAt="2020-03-10"
                    onSubmitted={onSubmitted}
                />
            </CustomDataProvider>
        )
    )
    await act(async () =>
        [...container.querySelectorAll('button')]
            .find((item) => item.textContent === 'Send inspection')
            .click()
    )
    expect(container.querySelector('[role="alert"]').textContent).toContain(
        'School is not assigned to the inspection program.'
    )
    expect(document.activeElement).toBe(
        container.querySelector('[role="alert"]')
    )
    expect(onSubmitted).not.toHaveBeenCalled()
})

// The resource count is only saved when the inspection is sent.
test('saves the resource count after the inspection, and does not continue if that fails', async () => {
    const tracker = jest.fn().mockResolvedValue({
        status: 'OK',
        bundleReport: {
            typeReportMap: {
                EVENT: {
                    stats: { created: 1 },
                    objectReports: [{ uid: 'NewEvent123' }],
                },
            },
        },
    })
    const dataValueSets = jest
        .fn()
        .mockResolvedValueOnce({
            status: 'ERROR',
            description: 'The census is closed',
        })
        .mockResolvedValueOnce({ status: 'OK', importCount: { ignored: 2 } })
    const onSubmitted = jest.fn()
    const resourceCount = {
        orgUnit: school.id,
        period: '2026',
        dataValues: [
            { dataElement: 'el1', categoryOptionCombo: 'c1', value: '4' },
        ],
    }
    await act(async () =>
        root.render(
            <CustomDataProvider data={{ tracker, dataValueSets }}>
                <SubmitInspectionButton
                    school={school}
                    values={values}
                    occurredAt="2020-03-10"
                    onSubmitted={onSubmitted}
                    resourceCount={resourceCount}
                />
            </CustomDataProvider>
        )
    )
    const send = () =>
        [...container.querySelectorAll('button')].find(
            (item) => item.textContent === 'Send inspection'
        )
    await act(async () => send().click())
    expect(dataValueSets).toHaveBeenCalledTimes(1)
    expect(dataValueSets.mock.calls[0][1].data).toMatchObject({
        period: '2026',
        orgUnit: school.id,
        dataValues: resourceCount.dataValues,
    })
    expect(container.textContent).toContain('The census is closed')
    expect(onSubmitted).not.toHaveBeenCalled()
})

// DHIS2 answers an import with conflicts with an HTTP error; the real reason is in its details.
test('shows the conflict from DHIS2 instead of the generic import message', async () => {
    const tracker = jest.fn().mockResolvedValue({
        status: 'OK',
        bundleReport: {
            typeReportMap: {
                EVENT: {
                    stats: { created: 1 },
                    objectReports: [{ uid: 'NewEvent123' }],
                },
            },
        },
    })
    const conflictError = Object.assign(
        new Error(
            'One more conflicts encountered, please check import summary.'
        ),
        {
            details: {
                response: {
                    conflicts: [
                        { value: 'Period is not open for this data set' },
                    ],
                },
            },
        }
    )
    const dataValueSets = jest.fn().mockRejectedValue(conflictError)
    await act(async () =>
        root.render(
            <CustomDataProvider data={{ tracker, dataValueSets }}>
                <SubmitInspectionButton
                    school={school}
                    values={values}
                    occurredAt="2020-03-10"
                    onSubmitted={jest.fn()}
                    resourceCount={{
                        orgUnit: school.id,
                        period: '2026',
                        dataValues: [
                            {
                                dataElement: 'el1',
                                categoryOptionCombo: 'c1',
                                value: '4',
                            },
                        ],
                    }}
                />
            </CustomDataProvider>
        )
    )
    await act(async () =>
        [...container.querySelectorAll('button')]
            .find((item) => item.textContent === 'Send inspection')
            .click()
    )
    expect(container.textContent).toContain(
        'Period is not open for this data set'
    )
    expect(container.textContent).not.toContain('please check import summary')
})
