// Made-up data for the analytics page (phase 1: UI only).
// Nothing here is read from or saved to DHIS2.
//
// Every visit is turned into { [dataElementId]: value }, the same shape as the
// inspection form answers. Later these are replaced by:
//  - visits:   GET /api/tracker/events (program School Inspection, one school)
//  - learners: GET /api/dataValueSets (census data set)
//  - cluster:  GET /api/tracker/events with orgUnitMode=DESCENDANTS

// Data elements from api/fields.js: [yes/no or count, condition]
const FACILITIES = {
    water: ['I5QJq5pVF4N', 'SGbTS4E9ou3'],
    handwashing: ['n9KwS4rY2HC', 'ie3bFiVatHT'],
    electricity: ['StSl5ec9ROz', 'MH2eDd7qWxR'],
    computerLab: ['Nvp4hIbXrzF', 'gzhjCMe7OyS'],
    library: ['Y6DQqwTdhiZ', 'IAomDvMcUDr'],
    playground: ['XThfmg6f2oC', 'JzZfwXtdL6G'],
}

// conditions: 0 = the school does not have it, 1-4 = condition
const toValues = ({
    classrooms,
    cleanClassrooms,
    toilets,
    toiletCondition,
    antiBullying,
    conditions,
}) => {
    const values = {
        ya5SyA5hej4: String(classrooms),
        XIgpDhDC4Ol: String(cleanClassrooms),
        I13NTyLrHBm: String(toilets),
        IVFiIObhvFO: String(toiletCondition),
        nKaKsAC77ZF: String(antiBullying),
    }
    Object.entries(conditions).forEach(([facility, condition]) => {
        const [existsId, conditionId] = FACILITIES[facility]
        values[existsId] = String(condition > 0)
        if (condition > 0) {
            values[conditionId] = String(condition)
        }
    })
    return values
}

export const DEMO_SCHOOL = {
    id: 'RVonF1pqAyH',
    displayName: 'Atta Awun Islamic LBS',
    learners: 252, // from the census
    censusYear: 2024,
}

// Oldest first. The last one is the visit that was just filled in.
export const DEMO_VISITS = [
    {
        date: '2025-05-14',
        values: toValues({
            classrooms: 6,
            cleanClassrooms: 4,
            toilets: 8,
            toiletCondition: 2,
            antiBullying: false,
            conditions: {
                water: 2,
                handwashing: 0,
                electricity: 3,
                computerLab: 0,
                library: 0,
                playground: 2,
            },
        }),
    },
    {
        date: '2025-11-20',
        values: toValues({
            classrooms: 6,
            cleanClassrooms: 4,
            toilets: 8,
            toiletCondition: 2,
            antiBullying: false,
            conditions: {
                water: 3,
                handwashing: 2,
                electricity: 3,
                computerLab: 0,
                library: 0,
                playground: 2,
            },
        }),
    },
    {
        date: '2026-05-12',
        values: toValues({
            classrooms: 6,
            cleanClassrooms: 5,
            toilets: 8,
            toiletCondition: 2,
            antiBullying: true,
            conditions: {
                water: 3,
                handwashing: 3,
                electricity: 3,
                computerLab: 2,
                library: 0,
                playground: 3,
            },
        }),
    },
    {
        date: '2026-11-15',
        values: toValues({
            classrooms: 6,
            cleanClassrooms: 5,
            toilets: 6,
            toiletCondition: 2,
            antiBullying: true,
            conditions: {
                water: 4,
                handwashing: 3,
                electricity: 3,
                computerLab: 3,
                library: 0,
                playground: 3,
            },
        }),
    },
]

// Latest visit for the other schools in the same cluster
export const DEMO_CLUSTER = [
    {
        id: 'demo-albion',
        displayName: 'Albion LBS',
        learners: 180,
        values: toValues({
            classrooms: 6,
            cleanClassrooms: 6,
            toilets: 9,
            toiletCondition: 3,
            antiBullying: true,
            conditions: {
                water: 3,
                handwashing: 3,
                electricity: 4,
                computerLab: 3,
                library: 3,
                playground: 3,
            },
        }),
    },
    {
        id: 'demo-campama',
        displayName: 'Campama LBS',
        learners: 420,
        values: toValues({
            classrooms: 9,
            cleanClassrooms: 7,
            toilets: 10,
            toiletCondition: 2,
            antiBullying: true,
            conditions: {
                water: 3,
                handwashing: 2,
                electricity: 3,
                computerLab: 0,
                library: 2,
                playground: 3,
            },
        }),
    },
    {
        id: 'demo-wesley',
        displayName: 'Wesley LBS',
        learners: 310,
        values: toValues({
            classrooms: 8,
            cleanClassrooms: 8,
            toilets: 14,
            toiletCondition: 3,
            antiBullying: false,
            conditions: {
                water: 4,
                handwashing: 3,
                electricity: 3,
                computerLab: 2,
                library: 3,
                playground: 2,
            },
        }),
    },
    {
        id: 'demo-st-josephs',
        displayName: "St. Joseph's LBS",
        learners: 365,
        values: toValues({
            classrooms: 7,
            cleanClassrooms: 4,
            toilets: 7,
            toiletCondition: 1,
            antiBullying: false,
            conditions: {
                water: 2,
                handwashing: 0,
                electricity: 2,
                computerLab: 0,
                library: 0,
                playground: 2,
            },
        }),
    },
]
