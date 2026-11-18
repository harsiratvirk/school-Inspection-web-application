// Return the saved inspection ID only when one event was created without errors.
export const getCreatedInspectionId = (report) => {
    const events = report?.bundleReport?.typeReportMap?.EVENT
    const objects = events?.objectReports
    if (
        !['OK', 'WARNING'].includes(report?.status) ||
        events?.stats?.created !== 1 ||
        !Array.isArray(objects) ||
        objects.length !== 1 ||
        objects[0]?.errorReports?.length ||
        !/^[A-Za-z][A-Za-z0-9]{10}$/.test(objects[0]?.uid ?? '')
    ) {
        return null
    }
    return objects[0].uid
}
