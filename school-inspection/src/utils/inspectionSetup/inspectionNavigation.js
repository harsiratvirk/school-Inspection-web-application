// Keep buttons and the progress indicator on the same routes.
export const getInspectionStepPath = (
    step,
    { schoolId, eventId, inspectionType } = {}
) => {
    const paths = {
        1: '/schools',
        2: '/inspection/start',
        3:
            inspectionType === 'follow-up'
                ? '/inspection/follow-up'
                : '/inspection/form',
        4: '/inspection/resource-count',
        5: '/inspection/review',
        6: '/inspection/submitted',
    }
    const path = paths[step]
    if (!path || step === 1) {
        return path ?? null
    }
    const params = new URLSearchParams()
    if (schoolId) {
        params.set('schoolId', schoolId)
    }
    if (eventId) {
        params.set('eventId', eventId)
    }
    const query = params.toString()
    return query ? `${path}?${query}` : path
}
