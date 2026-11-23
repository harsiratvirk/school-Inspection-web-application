// Check chart updates and the description available to screen readers.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import Chart from '../../../components/charts/Chart.jsx'

// Render the actual chart library once, including its accessibility module.
test('renders and updates a Highcharts chart with accessible description', async () => {
    global.IS_REACT_ACT_ENVIRONMENT = true
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    const options = (value) => ({
        chart: { type: 'bar', animation: false },
        title: { text: 'Inspection conditions' },
        accessibility: { description: 'Conditions for the selected visit' },
        series: [{ name: 'Condition', data: [value] }],
    })
    try {
        await act(async () => root.render(<Chart options={options(3)} />))
        expect(container.querySelector('svg')).not.toBeNull()
        expect(container.textContent).toContain('Inspection conditions')
        expect(container.textContent).toContain(
            'Conditions for the selected visit'
        )
        await act(async () => root.render(<Chart options={options(4)} />))
        expect(container.querySelectorAll('svg').length).toBe(1)
    } finally {
        act(() => root.unmount())
        container.remove()
    }
})
