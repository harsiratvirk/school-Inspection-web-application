import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { useLocation, useNavigate } from 'react-router'
import SubmittedPage from '../../pages/SubmittedPage.jsx'

jest.mock('react-router', () => ({
    useLocation: jest.fn(),
    useNavigate: jest.fn(),
}))
let container, root, navigate
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    navigate = jest.fn()
    useNavigate.mockReturnValue(navigate)
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
    jest.clearAllMocks()
})

// The confirmation shows the actual selected school and chosen visit date.
test('shows submission details, completes every step and returns to the dashboard', async () => {
    useLocation.mockReturnValue({
        state: {
            school: { displayName: 'Bethel LBS' },
            occurredAt: '2026-09-15',
        },
    })
    await act(async () => root.render(<SubmittedPage />))
    expect(container.querySelector('h1').textContent).toBe(
        'Inspection submitted'
    )
    expect(
        [...container.querySelectorAll('dd')].map((item) => item.textContent)
    ).toEqual(['Bethel LBS', '2026-09-15'])
    expect(
        container.querySelectorAll('.inspection-progress__step--completed')
    ).toHaveLength(5)
    expect(container.querySelector('[aria-current="step"]')).toBeNull()
    await act(async () =>
        [...container.querySelectorAll('button')]
            .find((item) => item.textContent === 'Back to dashboard')
            .click()
    )
    expect(navigate).toHaveBeenCalledWith('/')
})

test('does not invent school details when opened without navigation state', async () => {
    useLocation.mockReturnValue({ state: null })
    await act(async () => root.render(<SubmittedPage />))
    expect(container.querySelector('dl')).toBeNull()
    expect(container.textContent).not.toContain('undefined')
})
