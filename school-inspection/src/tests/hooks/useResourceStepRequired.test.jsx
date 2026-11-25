import { useDataEngine } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { useResourceStepRequired } from '../../hooks/useResourceStepRequired.js'
import { prepareStepResourceCounts } from '../../utils/resourceCount/resourceCountStep.js'

jest.mock('@dhis2/app-runtime', () => ({
    ...jest.requireActual('@dhis2/app-runtime'),
    useDataEngine: jest.fn(),
}))
jest.mock('../../utils/resourceCount/resourceCountStep.js', () => ({
    prepareStepResourceCounts: jest.fn(),
}))

const school = { id: 'Shc3qNhrPAz', inspectionReady: true }

const renderHook = async (visitDate, query) => {
    useDataEngine.mockReturnValue({ query })
    let result
    const Probe = () => {
        result = useResourceStepRequired(school, visitDate)
        return null
    }
    const root = createRoot(document.createElement('div'))
    await act(async () => root.render(<Probe />))
    return () => result
}

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

test('requires the Resources step when no count is recorded for the visit year', async () => {
    const query = jest.fn().mockResolvedValue({})
    prepareStepResourceCounts.mockReturnValue({ alreadyFilled: false })
    const result = await renderHook('2026-03-02', query)
    expect(result()).toBe(true)
    expect(query.mock.calls[0][1].variables).toEqual({
        orgUnit: school.id,
        year: 2026,
    })
})

test('skips the Resources step when counts are already recorded', async () => {
    prepareStepResourceCounts.mockReturnValue({ alreadyFilled: true })
    const result = await renderHook(
        '2026-03-02',
        jest.fn().mockResolvedValue({})
    )
    expect(result()).toBe(false)
})

test('does not require the step when the check fails', async () => {
    const result = await renderHook(
        '2026-03-02',
        jest.fn().mockRejectedValue(new Error('offline'))
    )
    expect(result()).toBe(false)
})
