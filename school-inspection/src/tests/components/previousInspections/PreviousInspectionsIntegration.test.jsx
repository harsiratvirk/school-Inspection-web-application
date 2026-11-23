// Check school selection, visit selection and history pagination together.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'
import { MemoryRouter } from 'react-router'
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../../api/config.js'
import PreviousInspectionsPage from '../../../pages/PreviousInspectionsPage.jsx'

jest.mock('react-router', () => {
    const { TextEncoder, TextDecoder } = jest.requireActual('util')
    global.TextEncoder = TextEncoder
    global.TextDecoder = TextDecoder
    return jest.requireActual('react-router')
})

// Test school selection, pagination and exact-event loading together with the real SDK.
test('opens the completed visit chosen on each history page', async () => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    const schoolId = 'Shc3qNhrPAz'
    const visits = Array.from({ length: 11 }, (_, index) => ({
        event: `a${String(index).padStart(10, '0')}`,
        orgUnit: schoolId,
        status: 'COMPLETED',
        program: SCHOOL_INSPECTION_PROGRAM,
        programStage: SCHOOL_INSPECTION_STAGE,
        occurredAt: `2026-09-${String(index + 1).padStart(2, '0')}`,
    }))
    const tracker = jest.fn((type, { id }) => {
        if (!id) {
            return { events: visits }
        }
        const visit = visits.find((item) => item.event === id)
        return {
            ...visit,
            program: SCHOOL_INSPECTION_PROGRAM,
            programStage: SCHOOL_INSPECTION_STAGE,
            dataValues: [{ dataElement: 'ya5SyA5hej4', value: '6' }],
            notes: [{ value: `Saved comment for ${id}` }],
        }
    })
    const button = (text) =>
        [...container.querySelectorAll('button')].find(
            (item) => item.textContent === text
        )
    try {
        await act(async () =>
            root.render(
                <CustomDataProvider
                    data={{
                        me: {
                            organisationUnits: [
                                {
                                    id: 'district',
                                    displayName: 'Banjul',
                                    level: 3,
                                    children: [
                                        {
                                            id: schoolId,
                                            displayName: 'Albion LBS',
                                        },
                                    ],
                                },
                            ],
                        },
                        [`programs/${SCHOOL_INSPECTION_PROGRAM}`]: {
                            organisationUnits: [{ id: schoolId }],
                        },
                        'tracker/events': tracker,
                    }}
                >
                    <MemoryRouter>
                        <PreviousInspectionsPage />
                    </MemoryRouter>
                </CustomDataProvider>
            )
        )
        await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
        expect(
            container.querySelector('[aria-label="Inspection details"]')
        ).toBeNull()
        await act(async () =>
            Simulate.change(container.querySelector('input'), {
                target: { value: 'ALBION' },
            })
        )
        await act(async () => button('View inspections').click())
        expect(container.querySelector('input')).toBeNull()
        expect(container.querySelectorAll('time')).toHaveLength(10)
        expect(container.textContent).toContain('Saved comment for a0000000010')
        await act(async () => button('Next').click())
        expect(container.querySelectorAll('time')).toHaveLength(1)
        expect(container.textContent).toContain('Saved comment for a0000000000')
        expect(container.textContent).not.toContain(
            'Saved comment for a0000000010'
        )
        await act(async () => button('View full report').click())
        expect(
            container.querySelector('#whole-inspection-report').textContent
        ).toContain('6')
        expect(
            tracker.mock.calls
                .filter(([, query]) => query.id)
                .map(([, query]) => query.id)
        ).toEqual(['a0000000010', 'a0000000000'])
        await act(async () => button('Change school').click())
        expect(container.querySelector('input')).not.toBeNull()
        expect(container.querySelector('input').value).toBe('ALBION')
        expect(
            container.querySelector('[aria-label="Inspection details"]')
        ).toBeNull()
        await act(async () => button('View inspections').click())
        expect(container.querySelectorAll('time')).toHaveLength(10)
        expect(container.textContent).toContain('Saved comment for a0000000010')
    } finally {
        act(() => root.unmount())
        container.remove()
    }
})
