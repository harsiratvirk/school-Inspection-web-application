// Check category entry, field checks and keeping values when switching subjects.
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

// The inspection form already asked for the number of classrooms.
test('shows the inspection number and blocks saving until the categories add up', async () => {
    const combosByResource = {
        classrooms: [
            { id: 'perm', name: 'Permanent' },
            { id: 'temp', name: 'Temporary' },
        ],
    }
    const onSubmit = jest.fn()
    await act(async () =>
        root.render(
            <ResourceCountForm
                year={2026}
                combosByResource={combosByResource}
                previous={{ year: null, totals: {}, combos: {} }}
                inspectionCounts={{ classrooms: 6 }}
                saving={false}
                onBack={jest.fn()}
                onSubmit={onSubmit}
            />
        )
    )
    const input = (name) => container.querySelector(`input[name="${name}"]`)
    const change = async (name, value) =>
        act(async () => Simulate.change(input(name), { target: { value } }))
    const save = () =>
        [...container.querySelectorAll('button')].find(
            (button) => button.textContent === 'Continue to review'
        )
    const legend = [...container.querySelectorAll('legend')].find((item) =>
        item.textContent.startsWith('Classrooms')
    )
    expect(legend.textContent).toContain('6 in the inspection form')
    expect(container.textContent).not.toContain('The categories add up to')
    await change('classrooms-perm', '4')
    expect(container.textContent).toContain(
        'The categories add up to 4, but you entered 6'
    )
    // Save can be pressed, but it only takes the inspector to the error.
    const error = container.querySelector('[data-test="resource-count-error"]')
    error.scrollIntoView = jest.fn()
    expect(save().disabled).toBe(false)
    await act(async () => save().click())
    expect(onSubmit).not.toHaveBeenCalled()
    expect(error.scrollIntoView).toHaveBeenCalled()
    await change('classrooms-temp', '2')
    expect(container.textContent).not.toContain('The categories add up to')
    await act(async () => save().click())
    expect(onSubmit).toHaveBeenCalledTimes(1)
})

test('does not ask about a resource the inspection form answered No for', async () => {
    const combosByResource = {
        computerLab: [{ id: 'perm', name: 'Permanent' }],
        classrooms: [{ id: 'perm', name: 'Permanent' }],
    }
    await act(async () =>
        root.render(
            <ResourceCountForm
                year={2026}
                combosByResource={combosByResource}
                previous={{ year: null, totals: {}, combos: {} }}
                unavailableResources={['computerLab']}
                saving={false}
                onBack={jest.fn()}
                onSubmit={jest.fn()}
            />
        )
    )
    expect(container.querySelector('input[name="computerLab-perm"]')).toBeNull()
    expect(
        container.querySelector('input[name="classrooms-perm"]')
    ).not.toBeNull()
    expect(container.textContent).not.toContain('Computer lab')
})

test('a resource the inspection says exists must be counted before saving', async () => {
    const combosByResource = {
        computerLab: [{ id: 'perm', name: 'Permanent' }],
        classrooms: [{ id: 'perm', name: 'Permanent' }],
    }
    const onSubmit = jest.fn()
    await act(async () =>
        root.render(
            <ResourceCountForm
                year={2026}
                combosByResource={combosByResource}
                previous={{ year: null, totals: {}, combos: {} }}
                inspectionCounts={{ classrooms: 6 }}
                requiredResources={['computerLab', 'classrooms']}
                saving={false}
                onBack={jest.fn()}
                onSubmit={onSubmit}
            />
        )
    )
    const input = (name) => container.querySelector(`input[name="${name}"]`)
    const save = () =>
        [...container.querySelectorAll('button')].find(
            (button) => button.textContent === 'Continue to review'
        )
    expect(container.textContent).not.toContain('This must be counted')
    await act(async () => save().click())
    expect(onSubmit).not.toHaveBeenCalled()
    expect(container.textContent).toContain('answers before continuing')
    expect(container.textContent).toContain(
        'You answered Yes in the inspection form, so count it here too.'
    )
    expect(container.textContent).toContain(
        'You entered 6 in the inspection form, so count them here too.'
    )
    await act(async () => {
        Simulate.change(input('computerLab-perm'), { target: { value: '1' } })
        Simulate.change(input('classrooms-perm'), { target: { value: '6' } })
    })
    await act(async () => save().click())
    expect(onSubmit).toHaveBeenCalledTimes(1)
})

// Numbers typed so far go back to the page, so they are still there on return.
test('going back hands over the typed numbers, and the form starts from saved ones', async () => {
    const combosByResource = { classrooms: [{ id: 'perm', name: 'Permanent' }] }
    const onBack = jest.fn()
    const render = (initialValues) =>
        act(async () =>
            root.render(
                <ResourceCountForm
                    year={2026}
                    combosByResource={combosByResource}
                    previous={{ year: null, totals: {}, combos: {} }}
                    initialValues={initialValues}
                    saving={false}
                    onBack={onBack}
                    onSubmit={jest.fn()}
                />
            )
        )
    await render(undefined)
    await act(async () =>
        Simulate.change(
            container.querySelector('input[name="classrooms-perm"]'),
            { target: { value: '5' } }
        )
    )
    await act(async () =>
        [...container.querySelectorAll('button')]
            .find((button) => button.textContent === 'Back to inspection form')
            .click()
    )
    expect(onBack).toHaveBeenCalledWith({ classrooms: { perm: '5' } })
    act(() => root.unmount())
    root = createRoot(container)
    await render(onBack.mock.calls[0][0])
    expect(container.querySelector('input[name="classrooms-perm"]').value).toBe(
        '5'
    )
})

test('reports every change in the typed numbers', async () => {
    const combosByResource = { classrooms: [{ id: 'perm', name: 'Permanent' }] }
    const onValuesChange = jest.fn()
    await act(async () =>
        root.render(
            <ResourceCountForm
                year={2026}
                combosByResource={combosByResource}
                previous={{ year: null, totals: {}, combos: {} }}
                saving={false}
                onBack={jest.fn()}
                onSubmit={jest.fn()}
                onValuesChange={onValuesChange}
            />
        )
    )
    await act(async () =>
        Simulate.change(
            container.querySelector('input[name="classrooms-perm"]'),
            { target: { value: '3' } }
        )
    )
    expect(onValuesChange).toHaveBeenLastCalledWith({
        classrooms: { perm: '3' },
    })
})
