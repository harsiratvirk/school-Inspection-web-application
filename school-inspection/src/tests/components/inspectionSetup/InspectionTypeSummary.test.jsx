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
    lastType: 'routine',
    sixMonthDate: '2026-07-10',
    followUpPossible: true,
    routinePossible: false,
}
const followUpDone = {
    state: 'recorded',
    date: '2026-04-10',
    lastType: 'follow-up',
    sixMonthDate: '2026-10-10',
    followUpPossible: false,
    routinePossible: false,
}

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

// Either type can be chosen; the cycle only decides the recommendation and the warning.
test('recommends the cycle type and warns only when the other type is chosen', async () => {
    await act(async () => root.render(<Setup inspection={routineDone} />))
    expect(radio('follow-up').checked).toBe(true)
    expect(container.textContent).toContain('Recommended')
    expect(notice()).toBeNull()
    await act(async () => radio('routine').click())
    expect(radio('routine').checked).toBe(true)
    expect(notice().textContent).toContain(
        'A follow-up inspection is recommended'
    )
    await act(async () => radio('follow-up').click())
    expect(notice()).toBeNull()
})

test('warns when a follow-up is chosen right after a follow-up', async () => {
    await act(async () => root.render(<Setup inspection={followUpDone} />))
    expect(radio('routine').checked).toBe(true)
    expect(notice().textContent).toContain('from 10 Oct 2026')
    await act(async () => radio('follow-up').click())
    expect(radio('follow-up').checked).toBe(true)
    expect(notice().textContent).toContain('already a follow-up')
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
