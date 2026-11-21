import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, useLocation } from 'react-router'
import InspectionSetupContext from '../../../components/inspectionSetup/InspectionSetupContext.jsx'

jest.mock('react-router', () => {
    const { TextEncoder, TextDecoder } = jest.requireActual('util')
    global.TextEncoder = TextEncoder
    global.TextDecoder = TextDecoder
    return jest.requireActual('react-router')
})

// One link to the previous inspection is shown beside the recommendations.
test('links to the previous inspection only when one exists', async () => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    let location
    const CaptureLocation = () => {
        location = useLocation()
        return null
    }
    const render = (inspection) =>
        act(async () =>
            root.render(
                <MemoryRouter>
                    <CaptureLocation />
                    <InspectionSetupContext
                        schoolId="school"
                        inspection={inspection}
                        followUp={{
                            enabled: false,
                            report: { state: 'missing' },
                        }}
                    />
                </MemoryRouter>
            )
        )
    const links = () =>
        [...container.querySelectorAll('button')].filter(
            (button) => button.textContent === 'View previous inspection'
        )
    try {
        await render({
            state: 'recorded',
            date: '2026-11-19',
            previousEventId: 'previous',
            event: { event: 'previous', occurredAt: '2026-11-19' },
        })
        expect(links()).toHaveLength(1)
        await act(async () => links()[0].click())
        expect(location.pathname).toBe('/previous-inspections')
        expect(new URLSearchParams(location.search).get('eventId')).toBe(
            'previous'
        )
        await render({ state: 'none' })
        expect(links()).toHaveLength(0)
    } finally {
        act(() => root.unmount())
        container.remove()
    }
})
