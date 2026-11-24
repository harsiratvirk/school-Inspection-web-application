// Inspection form fields in the same order as the paper form.
// IDs are DHIS2 data elements from the School Inspection program stage.
// label = short title, question = optional plain-language question, help = optional hint
export const SECTIONS = [
    {
        id: 'classrooms',
        title: 'Classrooms',
        fields: [
            {
                id: 'ya5SyA5hej4',
                label: 'Number of classrooms',
                type: 'number',
                required: true,
            },
            {
                id: 'XIgpDhDC4Ol',
                label: 'Clean and secure classrooms',
                // Shown before the user types, so the rule is known in advance
                help: 'Cannot be more than the number of classrooms.',
                type: 'number',
                required: true,
            },
        ],
    },
    {
        id: 'water',
        title: 'Water and sanitation',
        fields: [
            {
                id: 'I13NTyLrHBm',
                label: 'Number of toilets',
                type: 'number',
                required: true,
                conditionId: 'IVFiIObhvFO',
            },
            {
                id: 'I5QJq5pVF4N',
                label: 'Clean water',
                question:
                    'Does the school have clean drinking water for learners?',
                type: 'yesno',
                required: true,
                conditionId: 'SGbTS4E9ou3',
            },
            {
                id: 'n9KwS4rY2HC',
                label: 'Handwashing facilities',
                question:
                    'Does the school have places where learners can wash their hands?',
                type: 'yesno',
                required: true,
                conditionId: 'ie3bFiVatHT',
            },
        ],
    },
    {
        id: 'facilities',
        title: 'Other facilities',
        fields: [
            {
                id: 'StSl5ec9ROz',
                label: 'Electricity',
                question: 'Does the school have electricity?',
                type: 'yesno',
                required: true,
                conditionId: 'MH2eDd7qWxR',
            },
            {
                id: 'Nvp4hIbXrzF',
                label: 'Computer lab',
                question: 'Does the school have a computer lab for learners?',
                type: 'yesno',
                required: true,
                conditionId: 'gzhjCMe7OyS',
            },
            {
                id: 'Y6DQqwTdhiZ',
                label: 'Library',
                question: 'Does the school have a library?',
                type: 'yesno',
                required: true,
                conditionId: 'IAomDvMcUDr',
            },
            {
                id: 'XThfmg6f2oC',
                label: 'Playground',
                question: 'Does the school have a playground?',
                type: 'yesno',
                required: true,
                conditionId: 'JzZfwXtdL6G',
            },
        ],
    },
    {
        id: 'policies',
        title: 'School policies',
        fields: [
            // No condition in DHIS2 for this one, so only Yes/No
            {
                id: 'nKaKsAC77ZF',
                label: 'Anti-bullying policy',
                question:
                    'Does the school have rules or actions against bullying?',
                type: 'yesno',
                required: true,
            },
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
