// Check the read-only comments and the message shown when comments are missing.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import InspectorComments from '../../../components/inspectionReview/InspectorComments.jsx'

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

// Comments come from the inspection, not from example text.
test('shows inspection comments read-only and explains when no comments exist', async () => {
    await act(async () =>
        root.render(
            <InspectorComments
                notes={[{ value: 'Repair the library.' }, { value: ' ' }]}
            />
        )
    )
    expect(container.textContent).toContain('Repair the library.')
    expect(container.querySelectorAll('textarea')).toHaveLength(0)
    await act(async () => root.render(<InspectorComments />))
    expect(container.textContent).toContain(
        'No comments were entered in the inspection form.'
    )
    expect(container.textContent).not.toContain('Repair the library.')
})
