// Check saved answers, comments and missing values without example report data.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
    SCHOOL_INSPECTION_PROGRAM,
    SCHOOL_INSPECTION_STAGE,
} from '../../../api/config.js'
import InspectionDetails from '../../../components/previousInspections/InspectionDetails.jsx'

const schoolId = 'Shc3qNhrPAz'
const firstId = 'a1234567890'
const secondId = 'b1234567890'
const event = (id, extra = {}) => ({
    event: id,
    orgUnit: schoolId,
    program: SCHOOL_INSPECTION_PROGRAM,
    programStage: SCHOOL_INSPECTION_STAGE,
    status: 'COMPLETED',
    occurredAt: '2020-03-10',
    notes: [{ value: 'A real comment from the saved visit.' }],
    dataValues: [
        { dataElement: 'ya5SyA5hej4', value: '0' },
        { dataElement: 'XIgpDhDC4Ol', value: '0' },
        { dataElement: 'nKaKsAC77ZF', value: 'false' },
        { dataElement: 'IVFiIObhvFO', value: '2' },
    ],
    ...extra,
})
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
const button = (text) =>
    [...container.querySelectorAll('button')].find(
        (item) => item.textContent === text
    )
const Harness = () => {
    const [id, setId] = useState(firstId)
    return (
        <>
            <button onClick={() => setId(secondId)}>
                Choose another visit
            </button>
            <InspectionDetails key={id} eventId={id} schoolId={schoolId} />
        </>
    )
}
const noReport = () => {
    throw Object.assign(new Error('Missing'), {
        details: { httpStatusCode: 404 },
    })
}
const renderPage = async (events, reports = noReport) =>
    act(async () =>
        root.render(
            <CustomDataProvider
                data={{
                    'tracker/events': events,
                    'dataStore/school-inspection-reports': reports,
                }}
            >
                <Harness />
            </CustomDataProvider>
        )
    )
const answer = (question) =>
    [...container.querySelectorAll('tr')]
        .find((row) => row.textContent.includes(question))
        ?.querySelector('td')?.textContent

test('shows saved comments and all answers by data element ID with no example report content', async () => {
    const query = jest.fn((type, { id }) => event(id))
    await renderPage(query)
    expect(container.textContent).toContain(
        'A real comment from the saved visit.'
    )
    expect(container.textContent).not.toContain(
        'Repair two damaged classroom doors'
    )
    expect(container.textContent).not.toContain('Ola Nordmann')
    expect(container.textContent).toContain(
        'No saved improvements or approval were found for this inspection.'
    )
    await act(async () => button('View full report').click())
    expect(answer('Number of classrooms')).toBe('0')
    expect(answer('Anti-bullying policy')).toBe('No')
    expect(answer('Toilet condition')).toBe('Needs improvement')
    expect(answer('Library')).toBe('Not recorded')
    expect(query).toHaveBeenCalledTimes(1)
    expect(query.mock.calls[0][0]).toBe('read')
    expect(query.mock.calls[0][1].id).toBe(firstId)
})

test('shows missing comments and missing answers honestly', async () => {
    await renderPage((type, { id }) => event(id, { notes: [], dataValues: [] }))
    expect(container.textContent).toContain(
        'No comments were recorded for this visit.'
    )
    await act(async () => button('View full report').click())
    expect(answer('Number of classrooms')).toBe('Not recorded')
})

test('shows an error rather than empty answers when the detail request fails', async () => {
    await renderPage(() => Promise.reject(new Error('offline')))
    expect(container.textContent).toContain('Could not load this inspection')
    expect(container.textContent).not.toContain('No comments were recorded')
    expect(button('View full report')).toBeUndefined()
})

test('keeps late responses from a previous selection out of the new visit', async () => {
    let resolveFirst
    await renderPage((type, { id }) =>
        id === firstId
            ? new Promise((resolve) => {
                  resolveFirst = resolve
              })
            : event(secondId, {
                  notes: [{ value: 'Comment for the second visit.' }],
              })
    )
    expect(container.textContent).toContain('Loading inspection...')
    await act(async () => button('Choose another visit').click())
    expect(container.textContent).toContain('Comment for the second visit.')
    await act(async () => resolveFirst(event(firstId)))
    expect(container.textContent).not.toContain(
        'A real comment from the saved visit.'
    )
    expect(container.textContent).toContain('Comment for the second visit.')
})

test('does not display saved answers belonging to another school', async () => {
    await renderPage((type, { id }) => event(id, { orgUnit: 'RVonF1pqAyH' }))
    expect(container.textContent).toContain('Could not load this inspection')
    expect(container.textContent).not.toContain(
        'A real comment from the saved visit.'
    )
})

test('shows saved improvements, approval and the recorded type for the selected event', async () => {
    await renderPage(
        (type, { id }) => event(id),
        (type, { id }) => {
            if (id !== firstId) {
                return noReport()
            }
            return {
                schemaVersion: 1,
                eventId: id,
                schoolId,
                inspectionType: 'follow-up',
                improvements: [
                    {
                        id: 1,
                        description: 'Repair the library roof.',
                        dueDate: '2027-01-10',
                    },
                ],
                approval: {
                    approved: true,
                    headTeacherName: 'A. Teacher',
                    approvedAt: '2026-11-19T10:30:00Z',
                },
            }
        }
    )
    expect(container.textContent).toContain('Repair the library roof.')
    expect(container.textContent).toContain('A. Teacher')
    expect(container.textContent).toContain('2027-01-10')
    expect(container.textContent).toContain('Follow-up inspection')
    await act(async () => button('Choose another visit').click())
    expect(container.textContent).not.toContain('Repair the library roof.')
    expect(container.textContent).not.toContain('A. Teacher')
    expect(container.textContent).toContain(
        'No saved report information is available'
    )
})

test('keeps saved inspection answers available when report access fails', async () => {
    await renderPage(
        (type, { id }) => event(id),
        () => {
            throw Object.assign(new Error('Forbidden'), {
                details: { httpStatusCode: 403 },
            })
        }
    )
    expect(container.textContent).toContain('Report information unavailable')
    expect(container.textContent).not.toContain('No saved report information')
    await act(async () => button('View full report').click())
    expect(answer('Anti-bullying policy')).toBe('No')
})
