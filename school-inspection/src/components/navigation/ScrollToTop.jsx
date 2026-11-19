import React, { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'

// A route change starts at the top, including when the app has a scrolling parent.
const ScrollToTop = () => {
    const { key, pathname, search } = useLocation()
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
    }, [key, pathname, search])

    return <div ref={topRef} aria-hidden="true" />
}

export default ScrollToTop
