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
