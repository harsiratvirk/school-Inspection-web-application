import { getInspectionStepPath } from '../../../utils/inspectionSetup/inspectionNavigation.js'

test('keeps the inspection type when going back to the form', () => {
    expect(
        getInspectionStepPath(3, {
            schoolId: 'school',
            inspectionType: 'follow-up',
        })
    ).toBe('/inspection/follow-up?schoolId=school')
    expect(
        getInspectionStepPath(3, {
            schoolId: 'school',
            inspectionType: 'routine',
        })
    ).toBe('/inspection/form?schoolId=school')
})
test('preserves selection IDs and leaves school selection without a query', () => {
    expect(
        getInspectionStepPath(4, { schoolId: 'school', eventId: 'event' })
    ).toBe('/inspection/resource-count?schoolId=school&eventId=event')
    expect(getInspectionStepPath(5, { eventId: 'event' })).toBe(
        '/inspection/review?eventId=event'
    )
    expect(getInspectionStepPath(1, { schoolId: 'school' })).toBe('/schools')
    expect(getInspectionStepPath(99)).toBeNull()
})
