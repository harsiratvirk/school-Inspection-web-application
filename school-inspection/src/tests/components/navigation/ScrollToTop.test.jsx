// Check that navigation starts at the top without resetting ordinary re-renders.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, useNavigate } from 'react-router'
import ScrollToTop from '../../../components/navigation/ScrollToTop.jsx'

// React Router expects browser encoding APIs that this Jest environment lacks.
jest.mock('react-router', () => {
    const { TextEncoder, TextDecoder } = jest.requireActual('util')
    global.TextEncoder = TextEncoder
    global.TextDecoder = TextDecoder
    return jest.requireActual('react-router')
})

let root, container, scrollIntoView, originalScroll
beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    originalScroll = Element.prototype.scrollIntoView
    scrollIntoView = jest.fn()
    Element.prototype.scrollIntoView = scrollIntoView
})
afterEach(() => {
    act(() => root.unmount())
    container.remove()
    if (originalScroll) {
        Element.prototype.scrollIntoView = originalScroll
    } else {
        delete Element.prototype.scrollIntoView
    }
})

// New pages start at the top, while ordinary updates keep the user's position.
test('resets route scrolling after navigation and back, without resetting on a re-render', async () => {
    let navigate
    const Content = () => {
        navigate = useNavigate()
        return (
            <div data-content>
                <ScrollToTop />
                <p>Page content</p>
            </div>
        )
    }
    const app = () => (
        <MemoryRouter initialEntries={['/schools']}>
            <Content />
        </MemoryRouter>
    )
    await act(async () => root.render(app()))
    const main = container.querySelector('[data-content]')
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    main.scrollTop = 900
    await act(async () => navigate('/inspection/start?schoolId=Shc3qNhrPAz'))
    expect(main.scrollTop).toBe(0)
    expect(scrollIntoView).toHaveBeenCalledTimes(2)
    main.scrollTop = 400
    await act(async () => root.render(app()))
    expect(main.scrollTop).toBe(400)
    expect(scrollIntoView).toHaveBeenCalledTimes(2)
    await act(async () => navigate(-1))
    expect(main.scrollTop).toBe(0)
    expect(scrollIntoView).toHaveBeenLastCalledWith({
        block: 'start',
        inline: 'nearest',
        behavior: 'instant',
    })
})
