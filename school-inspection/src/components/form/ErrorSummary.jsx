import i18n from '@dhis2/d2-i18n'
import { Button, NoticeBox } from '@dhis2/ui'
import React, { useEffect, useRef } from 'react'

// Scroll and focus together, so keyboard users can correct the selected answer.
const goTo = (id) => {
    const target = document.getElementById(id)
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const field = target?.matches('input, textarea, select, button')
        ? target
        : target?.querySelector(
              'input:not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled)'
          )
    field?.focus({ preventScroll: true })
}

// Yellow summary shown when the user tries to send with problems (Norman:feedback)
// Each problem has a label, a message and the ID of the element to scroll to
// (fieldId, or targetId when several problems share one element).
// getTitle can replace the default title, e.g. for saving instead of sending.
const defaultTitle = (count) =>
    i18n.t('Check {{count}} answers before continuing.', { count })

const ErrorSummary = ({ problems, getTitle = defaultTitle, focusRequest }) => {
    const summaryRef = useRef(null)
    // Focus after a failed Continue, not every time the user edits an answer.
    useEffect(() => {
        if (focusRequest > 0) {
            summaryRef.current?.focus({ preventScroll: true })
            summaryRef.current?.scrollIntoView?.({ block: 'center' })
        }
    }, [focusRequest])
    return problems.length === 0 ? null : (
        <div ref={summaryRef} tabIndex={-1} role="alert">
            <NoticeBox warning title={getTitle(problems.length)}>
                <ul>
                    {problems.map((problem) => (
                        <li key={problem.key ?? problem.fieldId}>
                            <Button
                                small
                                secondary
                                onClick={() =>
                                    goTo(problem.targetId ?? problem.fieldId)
                                }
                            >
                                {i18n.t(problem.label)}
                            </Button>{' '}
                            {problem.message}
                        </li>
                    ))}
                </ul>
            </NoticeBox>
        </div>
    )
}

export default ErrorSummary
