// DHIS2 metadata IDs in one place – never hard-code them in components.
// If the app is moved to another DHIS2 instance, only this file changes.
export const SCHOOL_INSPECTION_PROGRAM = 'UxK2o06ScIe' // event program for inspections
export const SCHOOL_INSPECTION_STAGE = 'eJiBjm9Rl7E' // needed when submitting an inspection
export const CENSUS_DATA_SET = 'x0V4c4DxJHE' // yearly census (learners, resources)
export const BANJUL_DISTRICT = 'RlPlK44dtoo' // parent of the schools (issue #13)

// Census data elements used on the resource count page (issue #13)
export const CENSUS_RESOURCES = {
    learnerDesks: 'KJrMNhHKpFj',
    staffDesks: 'SQlUksosv0p',
    bookShelves: 'LGhYlJG3iKR',
    whiteBoards: 'ZGcntaEgM3Y',
    classrooms: 'gAncEUIftwu',
    toilets: 'n0wlUuIV7ff',
    computerLab: 'Pb97gs6xIlm',
    books: 'FaAsIdQC3GM',
    teachingMaterials: 'EceDxuePkVN',
    qualifiedTeachers: 'RJi5MW86kCs',
}

