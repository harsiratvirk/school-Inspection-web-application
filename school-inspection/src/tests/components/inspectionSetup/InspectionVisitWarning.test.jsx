import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, useLocation } from 'react-router'
import InspectionSetupContext from '../../../components/inspectionSetup/InspectionSetupContext.jsx'
import InspectionVisitWarning from '../../../components/inspectionSetup/InspectionVisitWarning.jsx'
import SchoolInspectionSetup from '../../../components/inspectionSetup/SchoolInspectionSetup.jsx'

jest.mock('react-router', () => {
    const { TextEncoder, TextDecoder } = jest.requireActual('util')
    global.TextEncoder = TextEncoder
    global.TextDecoder = TextDecoder
    return jest.requireActual('react-router')
})

// Keep one inspection link in recommendations, whether or not the warning is shown.
test('updates the warning below the date field and keeps one link beside recommendations', async () => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    let location
    const CaptureLocation = () => {
        location = useLocation()
        return null
    }
    const school = { id: 'school', displayName: 'Selected school' }
    const inspection = {
        state: 'recorded',
        date: '2026-11-19',
        previousEventId: 'previous',
        sameDayEventId: 'previous',
    }
    const render = (visitDate, history) =>
        act(async () =>
            root.render(
                <MemoryRouter>
                    <CaptureLocation />
                    <SchoolInspectionSetup
                        school={school}
                        inspection={history}
                        visitDate={visitDate}
                        today="2026-11-20"
                        onDateChange={jest.fn()}
                        visitWarning={
                            <InspectionVisitWarning
                                inspection={history}
                                visitDate={visitDate}
                            />
                        }
                    >
                        <InspectionSetupContext
                            schoolId={school.id}
                            inspection={{
                                ...history,
                                event: history.previousEventId
                                    ? {
                                          event: history.previousEventId,
                                          occurredAt: history.date,
                                      }
                                    : null,
                            }}
                            followUp={{
                                enabled: false,
                                report: { state: 'missing' },
                            }}
                        />
                    </SchoolInspectionSetup>
                </MemoryRouter>
            )
        )
    try {
        await render('2026-11-19', inspection)
        const notice = container.querySelector(
            '[data-test="dhis2-uicore-noticebox"]'
        )
        const date = container.querySelector('[name="visitDate"]')
        expect(notice.textContent).toContain('19 Nov 2026')
        expect(
            date.compareDocumentPosition(notice) &
                Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy()
        expect(notice.querySelector('button')).toBeNull()
        const inspectionButtons = () =>
            [...container.querySelectorAll('button')].filter(
                (button) => button.textContent === 'View previous inspection'
            )
        expect(inspectionButtons()).toHaveLength(1)
        await act(async () => inspectionButtons()[0].click())
        expect(location.pathname).toBe('/previous-inspections')
        expect(new URLSearchParams(location.search).get('eventId')).toBe(
            'previous'
        )
        await render('2026-11-20', { ...inspection, sameDayEventId: null })
        expect(container.textContent).toContain(
            'This school was already inspected on 19 Nov 2026.'
        )
        await render('2026-11-20', {
            ...inspection,
            sameDayEventId: null,
            date: '2026-11-10',
        })
        expect(
            container.querySelector('[data-test="dhis2-uicore-noticebox"]')
        ).toBeNull()
        expect(inspectionButtons()).toHaveLength(1)
        await render('2026-11-20', { state: 'none' })
        expect(
            container.querySelector('[data-test="dhis2-uicore-noticebox"]')
        ).toBeNull()
        expect(inspectionButtons()).toHaveLength(0)
    } finally {
        act(() => root.unmount())
        container.remove()
    }
})
