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
    expect(scenarios).toHaveLength(2)
    for (const { school } of scenarios) {
        expect(isInspectionSchool(school)).toBe(false)
        expect(school.inspectionReady).toBeUndefined()
        expect(school.isDemo).toBeUndefined()
    }
})

test('the older example uses the same six-month boundary as real visits', () => {
    const older = createDemoScenarios()[0]
    expect(getDemoInspection(older, '2026-11-17')).toEqual({
        state: 'recorded',
        date: '2025-11-01',
        followUpPossible: false,
    })
    expect(getDemoInspection(older, '2026-05-01').followUpPossible).toBe(true)
    expect(getDemoInspection(older, '2026-05-02').followUpPossible).toBe(false)
})

test('local history excludes same-day and later events when backdating', () => {
    const older = createDemoScenarios()[0]
    expect(getDemoInspection(older, '2025-11-01')).toEqual({ state: 'none' })
    expect(getDemoInspection(older, '2025-10-01')).toEqual({ state: 'none' })
})

test('the no-history example permits only routine and uses the real explanation', () => {
    const empty = createDemoScenarios()[1]
    const inspection = getDemoInspection(empty, '2026-11-17')
    expect(inspection).toEqual({ state: 'none' })
    expect(getInspectionTypeDescription(inspection, 'routine')).toContain(
        'no previous inspection'
    )
})

test.each(['', '2026-02-30', '2999-01-01'])(
    'demo uses the same date validation for %s',
    (visitDate) => {
        expect(
            getDemoInspection(createDemoScenarios()[0], visitDate).state
        ).toBe('invalid-date')
    }
)

test('invalid real-school IDs or missing assignment cannot be submitted', () => {
    expect(
        isInspectionSchool({ id: 'RVonF1pqAyH', inspectionReady: true })
    ).toBe(true)
    expect(
        isInspectionSchool({ id: 'demo-old-inspection', inspectionReady: true })
    ).toBe(false)
    expect(
        isInspectionSchool({ id: 'RVonF1pqAyH', inspectionReady: false })
    ).toBe(false)
    expect(isInspectionSchool(null)).toBe(false)
})
