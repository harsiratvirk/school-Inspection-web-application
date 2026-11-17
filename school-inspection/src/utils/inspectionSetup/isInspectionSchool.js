// A real school needs a DHIS2 UID and confirmed program assignment.
export const isInspectionSchool = (school) =>
    /^[A-Za-z][A-Za-z0-9]{10}$/.test(school?.id ?? '') &&
    school.inspectionReady === true
