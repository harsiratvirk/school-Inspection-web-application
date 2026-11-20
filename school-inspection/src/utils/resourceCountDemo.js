import i18n from '@dhis2/d2-i18n'
import { CENSUS_RESOURCES } from '@/api/config'

// Made-up example schools for the presentation. Nothing here is stored in DHIS2 (issue #13)
// One school has large changes and one has small changes, to show both cases.

export const getDemoSchools = () => [
    {
        id: 'demo-large',
        displayName: i18n.t('Example school: large changes', {
            nsSeparator: false,
        }),
    },
    {
        id: 'demo-small',
        displayName: i18n.t('Example school: small changes', {
            nsSeparator: false,
        }),
    },
]

// [resource, previous year value, latest year value]. null means no number that year (issue #13)
const DEMO_NUMBERS = {
    'demo-large': [
        ['learnerDesks', 60, 30],
        ['whiteBoards', 4, 1],
        ['classrooms', 6, 6],
        ['toilets', 8, 4],
        ['books', 210, 240],
        ['qualifiedTeachers', 6, 6],
        ['certifiedTeachers', 4, 5],
        ['staffDesks', null, 8],
    ],
    'demo-small': [
        ['learnerDesks', 60, 58],
        ['whiteBoards', 4, 4],
        ['classrooms', 6, 6],
        ['toilets', 8, 8],
        ['books', 210, 225],
        ['qualifiedTeachers', 6, 6],
        ['certifiedTeachers', 5, 5],
    ],
}

// Returns the numbers in the same format as the DHIS2 API, so the page treats them the same way (issue #13)
export const getDemoDataValues = (schoolId) =>
    (DEMO_NUMBERS[schoolId] ?? []).flatMap(([resource, previous, latest]) =>
        [
            ['2024', previous],
            ['2025', latest],
        ]
            .filter(([, value]) => value !== null)
            .map(([period, value]) => ({
                dataElement: CENSUS_RESOURCES[resource],
                period,
                value: String(value),
            }))
    )
