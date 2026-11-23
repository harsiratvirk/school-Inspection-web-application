// Check the recommended type and the six-month limit for follow-up.
import React, { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import InspectionTypeSummary from '../../../components/inspectionSetup/InspectionTypeSummary.jsx'
import { useInspectionTypeSelection } from '../../../hooks/useInspectionTypeSelection.js'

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

const radio = (value) => container.querySelector(`[value="${value}"]`)
const notice = () =>
    container.querySelector('[data-test="dhis2-uicore-noticebox"]')
const routineDone = {
    state: 'recorded',
    date: '2026-01-10',
    followUpPossible: true,
}
const olderVisit = { ...routineDone, followUpPossible: false }

const Setup = ({ inspection }) => {
    const { inspectionType, recommended, onTypeChange } =
        useInspectionTypeSelection(inspection)
    return (
        <InspectionTypeSummary
            inspection={inspection}
            value={inspectionType}
            recommended={recommended}
            onChange={onTypeChange}
        />
    )
}

// Routine is a valid choice even when follow-up is recommended.
test('recommends follow-up and allows routine without a warning', async () => {
    await act(async () => root.render(<Setup inspection={routineDone} />))
    expect(radio('follow-up').checked).toBe(true)
    expect(container.textContent).toContain('Recommended')
    await act(async () => radio('routine').click())
    expect(radio('routine').checked).toBe(true)
    expect(notice()).toBeNull()
})

test('disables follow-up outside six months', async () => {
    await act(async () => root.render(<Setup inspection={olderVisit} />))
    expect(radio('routine').checked).toBe(true)
    expect(radio('follow-up').disabled).toBe(true)
    expect(container.textContent).toContain('within six months of this visit')
})

test('keeps Follow-up disabled when there is no earlier inspection', async () => {
    await act(async () => root.render(<Setup inspection={{ state: 'none' }} />))
    expect(radio('follow-up').disabled).toBe(true)
    expect(radio('routine').checked).toBe(true)
    expect(notice()).toBeNull()
})

test('moves to Routine when the date changes to one without an earlier inspection', async () => {
    let setInspection
    const Changing = () => {
        const [inspection, set] = useState(routineDone)
        setInspection = set
        return <Setup inspection={inspection} />
    }
    await act(async () => root.render(<Changing />))
    expect(radio('follow-up').checked).toBe(true)
    await act(async () => setInspection({ state: 'none' }))
    expect(radio('routine').checked).toBe(true)
})

// A previously chosen follow-up cannot survive a date change outside the window.
test('falls back to Routine if an explicit follow-up is no longer eligible', async () => {
    await act(async () => root.render(<Setup inspection={routineDone} />))
    await act(async () => radio('routine').click())
    await act(async () => radio('follow-up').click())
    await act(async () => root.render(<Setup inspection={olderVisit} />))
    expect(radio('routine').checked).toBe(true)
    expect(radio('follow-up').disabled).toBe(true)
})
