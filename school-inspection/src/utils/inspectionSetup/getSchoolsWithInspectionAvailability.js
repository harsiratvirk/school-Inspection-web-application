// Mark which schools in the user's districts belong to the inspection program.
export const getSchoolsWithInspectionAvailability = (
    districts,
    assignedUnits
) => {
    const assignedIds = new Set(assignedUnits.map(({ id }) => id))
    const schools = new Map()

    // Keep each school once, with its district and program assignment.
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
