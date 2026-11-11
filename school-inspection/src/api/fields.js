// Inspection form fields in the same order as the paper form. IDs are DHIS2 data elements.
// IDs are DHIS2 data elements from the School Inspection program stage.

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
            { id: 'n9KwS4rY2HC', label: 'Handwashing facilities', type: 'yesno', required: true, conditionId: 'ie3bFiVatHT' },
        ],
    },
    {
        id: 'facilities',
        title: 'Facilities',
        fields: [
            { id: 'StSl5ec9ROz', label: 'Electricity', type: 'yesno', required: true, conditionId: 'MH2eDd7qWxR' },
            { id: 'Nvp4hIbXrzF', label: 'Computer lab', type: 'yesno', required: true, conditionId: 'gzhjCMe7OyS' },
            { id: 'Y6DQqwTdhiZ', label: 'Library', type: 'yesno', required: true, conditionId: 'IAomDvMcUDr' },
            { id: 'XThfmg6f2oC', label: 'Playground', type: 'yesno', required: true, conditionId: 'JzZfwXtdL6G' },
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