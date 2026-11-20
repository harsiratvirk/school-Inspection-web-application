import React, { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import InspectionTypeSelector from '../../../components/inspectionSetup/InspectionTypeSelector.jsx'
import InspectionTypeSummary from '../../../components/inspectionSetup/InspectionTypeSummary.jsx'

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
const button = (label) =>
    [...container.querySelectorAll('button')].find(
        (item) => item.textContent === label
    )

// Removing the old layout must not change the choices opened with Change.
test('opens two choices, selects Routine and preserves it when the choices are reopened', async () => {
    const Setup = () => {
        const [value, onChange] = useState('follow-up')
        return (
            <InspectionTypeSummary
                inspection={{ state: 'recorded', followUpPossible: true }}
                value={value}
                onChange={onChange}
            />
        )
    }
    await act(async () => root.render(<Setup />))
    expect(container.querySelectorAll('[type="radio"]')).toHaveLength(0)
    await act(async () => button('Change').click())
    expect(container.querySelectorAll('[type="radio"]')).toHaveLength(2)
    expect(container.querySelector('[value="follow-up"]').checked).toBe(true)
    await act(async () => container.querySelector('[value="routine"]').click())
    expect(container.querySelector('[type="radio"]')).toBeNull()
    expect(container.textContent).toContain('Routine inspection')
    await act(async () => button('Change').click())
    expect(container.querySelector('[value="routine"]').checked).toBe(true)
    await act(async () => button('Close choices').click())
    expect(container.querySelector('[type="radio"]')).toBeNull()
    expect(container.textContent).toContain('Routine inspection')
})

test('keeps Follow-up disabled when the supplied history does not allow it', async () => {
    await act(async () =>
        root.render(
            <InspectionTypeSelector
                inspection={{ state: 'none' }}
                value="follow-up"
                onChange={jest.fn()}
            />
        )
    )
    expect(container.querySelector('[value="follow-up"]').disabled).toBe(true)
    expect(container.querySelector('[value="routine"]').checked).toBe(true)
})
