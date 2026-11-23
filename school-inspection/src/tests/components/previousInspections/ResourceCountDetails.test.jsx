// Check the resource counts for the visit year, including missing counts.
import { CustomDataProvider } from '@dhis2/app-runtime'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { CENSUS_RESOURCES } from '../../../api/config.js'
import ResourceCountDetails from '../../../components/previousInspections/ResourceCountDetails.jsx'

const schoolId = 'Shc3qNhrPAz'
const value = (period, amount, dataElement = CENSUS_RESOURCES.classrooms) => ({
    orgUnit: schoolId,
    dataElement,
    period,
    value: String(amount),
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
const render = async (year) => {
    const dataValueSets = {
        dataValues: [
            value('2024', 10),
            value('2025', 4),
            value('2025', 5, CENSUS_RESOURCES.toilets),
        ],
    }
    await act(async () =>
        root.render(
            <CustomDataProvider data={{ 'dataValueSets.json': dataValueSets }}>
                <ResourceCountDetails schoolId={schoolId} year={year} />
            </CustomDataProvider>
        )
    )
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
    })
}

test('shows only the count from the year of the visit, without comparing it', async () => {
    await render(2025)
    expect(container.textContent).toContain('Resource count')
    expect(container.textContent).toContain('Classrooms')
    expect(container.textContent).toContain('Last recorded count')
    expect(container.textContent).not.toContain('Earlier count')
    expect(container.textContent).not.toContain('Change')
    expect(container.textContent).not.toContain('−60%')
    expect(container.textContent).toContain('Toilet stances')
})

test('says so when no count was recorded for the year of the visit', async () => {
    await render(2023)
    expect(container.textContent).toContain(
        'No resource count was recorded for 2023.'
    )
    expect(container.textContent).not.toContain('Classrooms')
})
