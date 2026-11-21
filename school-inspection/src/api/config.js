// Keep DHIS2 IDs here so they are easy to update.
export const SCHOOL_INSPECTION_PROGRAM = 'UxK2o06ScIe' // event program for inspections
export const SCHOOL_INSPECTION_STAGE = 'eJiBjm9Rl7E' // needed when submitting an inspection
export const CENSUS_DATA_SET = 'x0V4c4DxJHE' // yearly census (learners, resources)
export const BANJUL_DISTRICT = 'RlPlK44dtoo' // parent of the schools (issue #13)

// IDs for the recorded resource counts.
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

// Match inspection questions to school census fields for Review.
export const INSPECTION_CENSUS_FIELDS = {
    ya5SyA5hej4: { dataElement: CENSUS_RESOURCES.classrooms, type: 'number' },
    I13NTyLrHBm: { dataElement: CENSUS_RESOURCES.toilets, type: 'number' },
    StSl5ec9ROz: { dataElement: 'jsIM64TwSUm', type: 'yesno' },
    I5QJq5pVF4N: {
        dataElement: 'b0YUzqNJf5v',
        type: 'yesno',
        label: 'Drinking water',
    },
    n9KwS4rY2HC: { dataElement: 'v02n6FHpyKe', type: 'yesno' },
}

// Yes/No inspection questions that decide whether a resource is counted.
// Answering No means the school does not have it, so there is nothing to count.
export const INSPECTION_RESOURCE_AVAILABILITY = {
    computerLab: 'Nvp4hIbXrzF',
}

// Show library counts in resource review, not beside Yes/No answers.
export const CENSUS_LIBRARY = 'L1oRLuJzDXN'
