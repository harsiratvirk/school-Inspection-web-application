// Static example data for the Resource Count step preview (phase 1, UI only).
// Nothing here is read from or saved to DHIS2.

export const PREVIEW_SCHOOL_NAME = 'Atta Awun Islamic LBS'

// Numbers from the last inspection, shown under each field in the form (scenario A).
// null means no number was recorded.
export const PREVIEW_LAST_INSPECTION = {
    date: '2026-03-12',
    counts: {
        learnerDesks: 60,
        staffDesks: 8,
        bookShelves: 5,
        whiteBoards: 4,
        classrooms: 6,
        toilets: 8,
        computerLab: 1,
        books: 210,
        teachingMaterials: null,
        qualifiedTeachers: 10,
    },
}

// Resource id (same ids as resourceCountConfig) -> [previous year, current year].
// null means no number was recorded that year.
export const PREVIEW_COUNTS = {
    learnerDesks: [60, 30],
    staffDesks: [8, 8],
    bookShelves: [5, 6],
    whiteBoards: [4, 1],
    classrooms: [6, 6],
    toilets: [8, 10],
    computerLab: [null, 1],
    books: [210, 340],
    teachingMaterials: [120, 110],
    qualifiedTeachers: [10, 7],
}
