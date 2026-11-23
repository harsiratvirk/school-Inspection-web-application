// Check annual count entry, existing counts and navigation with preserved values.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import { MemoryRouter, Route, Routes } from 'react-router'
import { CENSUS_RESOURCES } from '../../api/config.js'
import ResourceCountStepPage from '../../pages/ResourceCountStepPage.jsx'

jest.mock('react-router', () => {
    const { TextEncoder, TextDecoder } = jest.requireActual('util')
    global.TextEncoder = TextEncoder
    global.TextDecoder = TextDecoder
    return jest.requireActual('react-router')
})
jest.mock('@/api/config', () => jest.requireActual('../../api/config.js'), {
    virtual: true,
})
jest.mock(
    '@/utils/resourceCountConfig',
    () => jest.requireActual('../../utils/resourceCountConfig.js'),
    { virtual: true }
)
jest.mock(
    '@/components/inspectionProgress/InspectionProgress',
    () => () => null,
    { virtual: true }
)
jest.mock(
    '@/components/resourceCount/ResourceCountComparison',
    () => () => null,
    { virtual: true }
)
jest.mock(
    '@/components/resourceCount/ResourceCountForm',
    () =>
        jest.requireActual(
            '../../components/resourceCount/ResourceCountForm.jsx'
        ),
    { virtual: true }
)
jest.mock(
    '@/components/resourceCount/ResourceCount.module.css',
    () =>
        jest.requireActual(
            '../../components/resourceCount/ResourceCount.module.css'
        ),
    { virtual: true }
)

const school = {
    id: 'Shc3qNhrPAz',
    displayName: 'Albion',
    inspectionReady: true,
}
// Numbers typed in every group are kept, also when the form is left without the Back button.
test('typed numbers survive leaving without the Back button', async () => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    window.sessionStorage.clear()
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    const combos = (n) => ({
        categoryCombo: {
            categoryOptionCombos: [
                { id: `${n}a`, displayName: 'A' },
                { id: `${n}b`, displayName: 'B' },
            ],
        },
    })
    const data = {
        dataValueSets: { dataValues: [] },
        dataElements: {
            dataElements: Object.values(CENSUS_RESOURCES).map((id) => ({
                id,
                ...combos(id.slice(0, 3)),
            })),
        },
    }
    const draft = {
        schoolId: school.id,
        school,
        occurredAt: '2026-11-21',
        values: {},
    }
    let n = 0
    const render = () =>
        act(async () =>
            root.render(
                <CustomDataProvider data={data}>
                    <MemoryRouter
                        key={n++}
                        initialEntries={[
                            {
                                pathname: '/inspection/resource-count',
                                search: `?schoolId=${school.id}`,
                                state: { school, inspectionDraft: draft },
                            },
                        ]}
                    >
                        <Routes>
                            <Route
                                path="/inspection/resource-count"
                                element={<ResourceCountStepPage />}
                            />
                        </Routes>
                    </MemoryRouter>
                </CustomDataProvider>
            )
        )
    const wait = () =>
        act(async () => {
            await new Promise((r) => setTimeout(r, 100))
        })
    await render()
    await wait()
    await act(async () =>
        [...container.querySelectorAll('button')]
            .find((b) => b.textContent === 'Enter counts')
            ?.click()
    )
    const inputs = [...container.querySelectorAll('input[type="number"]')]
    await act(async () => {
        Simulate.change(inputs[0], { target: { value: '7' } })
        Simulate.change(inputs[3], { target: { value: '4' } })
        Simulate.change(inputs[inputs.length - 1], { target: { value: '9' } })
    })
    // Leave in another way: the page is opened again with the same draft, without typed numbers.
    await render()
    await wait()
    const after = [...container.querySelectorAll('input[type="number"]')]
    expect(
        after.map((i) => `${i.name}=${i.value}`).filter((x) => !x.endsWith('='))
    ).toEqual([
        'learnerDesks-KJra=7',
        'staffDesks-SQlb=4',
        'qualifiedTeachers-RJib=9',
    ])
})

// While only the question is shown, there is still a way back to the inspection form.
test('the question about a missing count has a back button to the inspection form', async () => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    window.sessionStorage.clear()
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    const data = {
        dataValueSets: { dataValues: [] },
        dataElements: { dataElements: [] },
    }
    await act(async () =>
        root.render(
            <CustomDataProvider data={data}>
                <MemoryRouter
                    initialEntries={[
                        {
                            pathname: '/inspection/resource-count',
                            search: `?schoolId=${school.id}`,
                            state: {
                                school,
                                inspectionDraft: {
                                    schoolId: school.id,
                                    school,
                                    occurredAt: '2026-11-21',
                                    values: {},
                                },
                            },
                        },
                    ]}
                >
                    <Routes>
                        <Route
                            path="/inspection/resource-count"
                            element={<ResourceCountStepPage />}
                        />
                        <Route
                            path="/inspection/form"
                            element={<div>Inspection form page</div>}
                        />
                    </Routes>
                </MemoryRouter>
            </CustomDataProvider>
        )
    )
    await act(async () => {
        await new Promise((r) => setTimeout(r, 100))
    })
    expect(container.textContent).toContain(
        `No resource count for ${new Date().getFullYear()}`
    )
    await act(async () =>
        [...container.querySelectorAll('button')]
            .find((b) => b.textContent === 'Back to inspection form')
            .click()
    )
    expect(container.textContent).toContain('Inspection form page')
    act(() => root.unmount())
    container.remove()
})
