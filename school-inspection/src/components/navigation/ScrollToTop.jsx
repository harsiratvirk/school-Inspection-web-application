import React, { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'

// Scroll on page changes, not when saving submission state on the same page.
const ScrollToTop = () => {
    const { pathname, search } = useLocation()
    const topRef = useRef(null)
    useLayoutEffect(() => {
        const top = topRef.current
        if (top?.parentElement) {
            top.parentElement.scrollTop = 0
            top.parentElement.scrollLeft = 0
        }
        top?.scrollIntoView?.({
            block: 'start',
            inline: 'nearest',
            behavior: 'instant',
        })
    }, [pathname, search])

    return <div ref={topRef} aria-hidden="true" />
}

export default ScrollToTop
