import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import ResourceCountForm from '../../../components/resourceCount/ResourceCountForm.jsx'
import { getResourceGroups } from '../../../utils/resourceCountConfig.js'

jest.mock('@/api/config', () => jest.requireActual('../../../api/config.js'), {
    virtual: true,
})
jest.mock(
    '@/utils/resourceCountConfig',
    () => jest.requireActual('../../../utils/resourceCountConfig.js'),
    { virtual: true }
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

test('switching subject tab keeps the numbers and does not submit the form', async () => {
    const resource = getResourceGroups().flatMap((g) => g.resources)[0]
    const onSubmit = jest.fn()
    const combosByResource = {
        [resource.id]: [
            { id: 'm1', name: 'Mathematics, Level 1' },
            { id: 's1', name: 'Sciences, Level 1' },
        ],
    }
    await act(async () =>
        root.render(
            <ResourceCountForm
                year={2026}
                combosByResource={combosByResource}
                previous={{ year: null, totals: {}, combos: {} }}
                saving={false}
                onBack={jest.fn()}
                onSubmit={onSubmit}
            />
        )
    )
    const input = (name) => container.querySelector(`input[name="${name}"]`)
    await act(async () => {
        Simulate.change(input(`${resource.id}-m1`), {
            target: { value: '5' },
        })
    })
    const tab = (text) =>
        [...container.querySelectorAll('button[role="tab"]')].find(
            (b) => b.textContent === text
        )
    let submitted = false
    container
        .querySelector('form')
        .addEventListener('submit', () => (submitted = true))
    await act(async () => tab('Sciences').click())
    await act(async () => tab('Mathematics').click())
    expect(submitted).toBe(false)
    expect(input(`${resource.id}-m1`).value).toBe('5')
})
