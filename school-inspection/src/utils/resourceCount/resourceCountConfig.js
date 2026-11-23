import i18n from '@dhis2/d2-i18n'
// UIDs are kept in config.js with the other DHIS2 metadata IDs (issue #13)
import { CENSUS_RESOURCES } from '../../api/config.js'

// Both resource count pages read history from the same starting year.
export const RESOURCE_HISTORY_START_YEAR = 2015

// A change of this size or more is flagged for checking (issue #13)
// A decrease is flagged earlier, as it affects learners directly (issue #13)
// This is our own assumption, not a rule from the Ministry.
export const LARGE_DECREASE_PERCENT = 20
// An increase is flagged later, mostly to catch counting errors (issue #13)
export const LARGE_INCREASE_PERCENT = 50

// Add a resource here to show it on the page. No changes to the UI are needed (issue #13)
export const getResourceGroups = () => [
    {
        id: 'furniture',
        label: i18n.t('Furniture'),
        resources: [
            {
                id: 'learnerDesks',
                label: i18n.t('Learner desks'),
                censusUid: CENSUS_RESOURCES.learnerDesks,
            },
            {
                id: 'staffDesks',
                label: i18n.t('Staff desks'),
                censusUid: CENSUS_RESOURCES.staffDesks,
            },
            {
                id: 'bookShelves',
                label: i18n.t('Bookshelves'),
                censusUid: CENSUS_RESOURCES.bookShelves,
            },
            {
                id: 'whiteBoards',
                label: i18n.t('Whiteboards'),
                censusUid: CENSUS_RESOURCES.whiteBoards,
            },
        ],
    },
    {
        id: 'buildings',
        label: i18n.t('Buildings and rooms'),
        resources: [
            {
                id: 'classrooms',
                label: i18n.t('Classrooms'),
                censusUid: CENSUS_RESOURCES.classrooms,
            },
            {
                id: 'toilets',
                label: i18n.t('Toilet stances'),
                censusUid: CENSUS_RESOURCES.toilets,
            },
            {
                id: 'computerLab',
                label: i18n.t('Computer lab'),
                censusUid: CENSUS_RESOURCES.computerLab,
            },
        ],
    },
    {
        id: 'materials',
        label: i18n.t('Books and materials'),
        resources: [
            {
                id: 'books',
                label: i18n.t('Books'),
                censusUid: CENSUS_RESOURCES.books,
            },
            {
                id: 'teachingMaterials',
                label: i18n.t('Teaching materials'),
                censusUid: CENSUS_RESOURCES.teachingMaterials,
            },
        ],
    },
    {
        id: 'staff',
        label: i18n.t('Teachers'),
        resources: [
            {
                id: 'qualifiedTeachers',
                label: i18n.t('Qualified teachers'),
                censusUid: CENSUS_RESOURCES.qualifiedTeachers,
            },
        ],
    },
]
