// Form fields in the same order as the paper form. IDs are DHIS2 data elements.
export const SECTIONS = [
    {
        id: 'classrooms',
        title: 'Classrooms',
        fields: [
            { id: 'ya5SyA5hej4', label: 'Number of classrooms', type: 'number', required: true },
            { id: 'XIgpDhDC4Ol', label: 'Clean and secure classrooms', type: 'number', required: true },
        ],
    },
    {
        id: 'water',
        title: 'Water and sanitation',
        fields: [
            { id: 'I13NTyLrHBm', label: 'Number of toilets', type: 'number', required: true, conditionId: 'IVFiIObhvFO' },
            { id: 'I5QJq5pVF4N', label: 'Clean water', type: 'yesno', required: true, conditionId: 'SGbTS4E9ou3' },
            // ... handwashing, electricity, computer lab, library, playground
        ],
    },
]

// DHIS2 stores condition codes 1–4; we show simpler words
export const CONDITION_OPTIONS = [
    { code: '1', label: 'Not good' },
    { code: '2', label: 'Needs improvement' },
    { code: '3', label: 'Good' },
    { code: '4', label: 'Very good' },
]