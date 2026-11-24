import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, useNavigate } from 'react-router'
import ScrollToTop from '../../../components/navigation/ScrollToTop.jsx'

// React Router needs the browser TextEncoder missing from this Jest environment.
jest.mock('react-router', () => {
    global.TextEncoder = jest.requireActual('util').TextEncoder
    return jest.requireActual('react-router')
})

test('keeps the scroll position during submission and resets it on the confirmation page', async () => {
    let navigate
    const Harness = () => {
        navigate = useNavigate()
        return <ScrollToTop />
    }
    const container = document.createElement('div')
    const root = createRoot(container)
    const previousActEnvironment = global.IS_REACT_ACT_ENVIRONMENT
    global.IS_REACT_ACT_ENVIRONMENT = true
    try {
        await act(async () =>
            root.render(
                <MemoryRouter
                    initialEntries={['/inspection/review?schoolId=school']}
                >
                    <Harness />
                </MemoryRouter>
            )
        )
        container.scrollTop = 700
        await act(async () =>
            navigate('/inspection/review?schoolId=school', {
                replace: true,
                state: { pendingReport: { eventId: 'saved-event' } },
            })
        )
        expect(container.scrollTop).toBe(700)

        await act(async () =>
            navigate('/inspection/submitted?eventId=saved-event')
        )
        expect(container.scrollTop).toBe(0)
    } finally {
        await act(async () => root.unmount())
        global.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment
    }
})
