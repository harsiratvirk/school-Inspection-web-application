// Check when review confirmation is kept and when changed answers reset it.
import React, { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
    ReviewConfirmation,
    ReviewContinueAction,
} from '../../../components/inspectionReview/ReviewCompletion.jsx'

// The restored checkbox must still control whether the inspector can continue.
test.each([false, true])(
    'requires confirmation before continuing, with warnings: %s',
    async (hasWarnings) => {
        global.IS_REACT_ACT_ENVIRONMENT = true
        const container = document.createElement('div')
        document.body.appendChild(container)
        const root = createRoot(container)
        const onContinue = jest.fn()
        const Review = () => {
            const [checked, setChecked] = useState(false)
            return (
                <>
                    <ReviewConfirmation
                        checked={checked}
                        onChange={setChecked}
                        hasWarnings={hasWarnings}
                    />
                    <ReviewContinueAction
                        checkedAnswers={checked}
                        canContinue={checked}
                        onContinue={onContinue}
                    />
                </>
            )
        }
        try {
            await act(async () => root.render(<Review />))
            const checkbox = container.querySelector('input[type="checkbox"]')
            const button = container.querySelector('button')
            expect(
                container.querySelectorAll('input[type="checkbox"]')
            ).toHaveLength(1)
            expect(container.textContent).toContain(
                hasWarnings
                    ? 'I have checked all answers, including the highlighted changes.'
                    : 'I have checked all answers.'
            )
            expect(button.disabled).toBe(true)
            button.click()
            expect(onContinue).not.toHaveBeenCalled()
            expect(container.textContent).toContain('Tick the box to continue.')
            await act(async () => checkbox.click())
            expect(button.disabled).toBe(false)
            expect(container.querySelector('[role="status"]')).toBeNull()
            button.click()
            expect(onContinue).toHaveBeenCalledTimes(1)
            await act(async () => checkbox.click())
            expect(button.disabled).toBe(true)
        } finally {
            act(() => root.unmount())
            container.remove()
        }
    }
)
