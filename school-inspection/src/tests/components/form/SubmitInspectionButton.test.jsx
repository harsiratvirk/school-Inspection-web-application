import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { toEvent, useSubmitInspection } from '../../../api/submitInspection.js'
import SubmitInspectionButton from '../../../components/form/SubmitInspectionButton.jsx'
import { validate } from '../../../utils/validate.js'

// Mock saving so these tests never send data to DHIS2.
jest.mock('../../../api/submitInspection.js', () => ({
    useSubmitInspection: jest.fn(),
    toEvent: jest.fn(),
}))
jest.mock('../../../utils/validate.js', () => ({ validate: jest.fn() }))

const school = { id: 'Shc3qNhrPAz', inspectionReady: true }
const values = { question: '5' }
let container
let root
let submit

beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    submit = jest.fn()
    useSubmitInspection.mockReturnValue([submit, { loading: false }])
    validate.mockReturnValue([])
    toEvent.mockImplementation(({ orgUnit, values }) => ({
        orgUnit,
        dataValues: values,
    }))
})

afterEach(() => {
    act(() => root.unmount())
    container.remove()
    jest.clearAllMocks()
})

const render = (props = {}) =>
    act(() => {
        root.render(
            <SubmitInspectionButton
                school={school}
                values={values}
                {...props}
            />
        )
    })
const click = async () =>
    act(async () => {
        container.querySelector('button').click()
    })

test('saves on the selected school and returns the confirmed event ID only once', async () => {
    submit.mockResolvedValue({
        status: 'OK',
        bundleReport: {
            typeReportMap: {
                EVENT: {
                    stats: { created: 1 },
                    objectReports: [{ uid: 'A1234567890', errorReports: [] }],
                },
            },
        },
    })
    const onSubmitted = jest.fn()
    render({ onSubmitted })
    await click()
    expect(toEvent).toHaveBeenCalledWith({ orgUnit: school.id, values })
    expect(submit).toHaveBeenCalledWith({
        events: [{ orgUnit: school.id, dataValues: values }],
    })
    expect(onSubmitted).toHaveBeenCalledWith({ eventId: 'A1234567890', school })
    await click()
    expect(submit).toHaveBeenCalledTimes(1)
})

test('shows validation errors without saving invalid answers', async () => {
    validate.mockReturnValue([
        { fieldId: 'question', label: 'Question', message: 'Required' },
    ])
    render()
    await click()
    expect(submit).not.toHaveBeenCalled()
    expect(container.textContent).toContain('Required')
})

test.each([
    { ...school, isDemo: true },
    null,
    { ...school, inspectionReady: false },
])('does not save for an unavailable school: %p', async (school) => {
    render({ school })
    expect(container.querySelector('button').disabled).toBe(true)
    await click()
    expect(submit).not.toHaveBeenCalled()
})

test('shows a failed save and does not navigate', async () => {
    submit.mockRejectedValue(new Error('Connection failed'))
    const onSubmitted = jest.fn()
    render({ onSubmitted })
    await click()
    expect(container.textContent).toContain('Connection failed')
    expect(onSubmitted).not.toHaveBeenCalled()
})

test('does not treat an unconfirmed import report as success', async () => {
    submit.mockResolvedValue({ status: 'ERROR' })
    const onSubmitted = jest.fn()
    render({ onSubmitted })
    await click()
    expect(container.textContent).toContain('did not confirm')
    expect(onSubmitted).not.toHaveBeenCalled()
})
