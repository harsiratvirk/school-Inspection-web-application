// Keep all schools in user scope; program assignment controls the start action.
export const getSchoolsWithInspectionAvailability = (
    districts,
    assignedUnits
) => {
    const assignedIds = new Set(assignedUnits.map(({ id }) => id))
    const schools = new Map()

    for (const district of districts) {
        for (const school of district.children ?? []) {
            if (!schools.has(school.id)) {
                schools.set(school.id, {
                    ...school,
                    districtId: district.id,
                    districtName: district.displayName,
                    inspectionReady: assignedIds.has(school.id),
                })
            }
        }
    }

    return [...schools.values()]
}
