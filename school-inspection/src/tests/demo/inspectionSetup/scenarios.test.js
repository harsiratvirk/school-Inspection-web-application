// Check that demo schools stay local and cannot enter the real submission flow.
import {
    createDemoScenarios,
    getDemoInspection,
} from '../../../demo/inspectionSetup/scenarios.js'
import { getInspectionTypeDescription } from '../../../utils/inspectionSetup/getInspectionTypeDescription.js'
import { isInspectionSchool } from '../../../utils/inspectionSetup/isInspectionSchool.js'

beforeEach(() => {
    jest.useFakeTimers('modern')
    jest.setSystemTime(new Date(2026, 10, 17, 12))
})
afterEach(() => jest.useRealTimers())

test('local scenarios have no program assignment and cannot enter the real workflow', () => {
    const scenarios = createDemoScenarios()
    expect(scenarios).toHaveLength(1)
    for (const { school } of scenarios) {
        expect(isInspectionSchool(school)).toBe(false)
        expect(school.inspectionReady).toBeUndefined()
        expect(school.isDemo).toBeUndefined()
    }
})

test('the no-history example permits only routine and uses the real explanation', () => {
    expect(createDemoScenarios()[0].history).toEqual([])
    const inspection = getDemoInspection('2026-11-17')
    expect(inspection).toEqual({ state: 'none' })
    expect(getInspectionTypeDescription(inspection, 'routine')).toContain(
        'first recorded inspection'
    )
})

test.each(['', '2026-02-30', '2999-01-01'])(
    'demo uses the same date validation for %s',
    (visitDate) => {
        expect(getDemoInspection(visitDate).state).toBe('invalid-date')
    }
)

test('invalid real-school IDs or missing assignment cannot be submitted', () => {
    expect(
        isInspectionSchool({ id: 'RVonF1pqAyH', inspectionReady: true })
    ).toBe(true)
    expect(
        isInspectionSchool({ id: 'demo-no-inspection', inspectionReady: true })
    ).toBe(false)
    expect(
        isInspectionSchool({ id: 'RVonF1pqAyH', inspectionReady: false })
    ).toBe(false)
    expect(isInspectionSchool(null)).toBe(false)
})
