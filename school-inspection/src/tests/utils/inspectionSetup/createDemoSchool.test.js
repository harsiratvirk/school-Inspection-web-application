// Tests for the demo school creation functions, which are used to create fictional schools for demonstration purposes in the school inspection setup page.
// Uses Jest, in line with d2-app-scripts test.
import {
    createDemoSchool,
    createDemoSchoolWithoutHistory,
} from '../../../utils/inspectionSetup/createDemoSchool.js'
import { getInspectionText } from '../../../utils/inspectionSetup/getInspectionText.js'
import { getInspectionTypeDescription } from '../../../utils/inspectionSetup/getInspectionTypeDescription.js'

test('the fictional school has a dated inspection outside the follow-up window', () => {
    const school = createDemoSchool(new Date(2026, 10, 6, 12))
    expect(school.id).toBe('demo-old-inspection')
    expect(school.isDemo).toBe(true)
    expect(school.inspection).toEqual({
        state: 'recorded',
        date: '2025-11-01',
        followUpPossible: false,
    })
})

test('the second demo has confirmed empty history and explains why follow-up is unavailable', () => {
    const school = createDemoSchoolWithoutHistory()
    expect(school.id).toBe('demo-no-inspection')
    expect(school.isDemo).toBe(true)
    expect(school.inspectionReady).toBe(true)
    expect(school.inspection).toEqual({ state: 'none' })
    expect(getInspectionText(school.inspection)).toBe('No recorded inspection')
    expect(
        getInspectionTypeDescription(school.inspection, 'routine')
    ).toContain('no recorded completed inspection')
})
