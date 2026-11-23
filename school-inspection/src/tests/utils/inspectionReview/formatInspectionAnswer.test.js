// Check readable labels for stored numbers, conditions and Yes/No answers.
// Check numbers, Yes/No answers and condition labels.
import { formatInspectionAnswer } from '../../../utils/inspectionReview/formatInspectionAnswer.js'

test.each([
    [null, 'number', 'Not recorded'],
    [undefined, 'yesno', 'Not recorded'],
    [0, 'number', 0],
    [12, 'number', 12],
    ['true', 'yesno', 'Yes'],
    ['false', 'yesno', 'No'],
    ['1', 'condition', 'Not good'],
    ['2', 'condition', 'Needs improvement'],
    ['3', 'condition', 'Good'],
    ['4', 'condition', 'Very good'],
    ['unknown', 'condition', 'unknown'],
])(
    'formats %p (%s) as %p without changing the recorded meaning',
    (value, type, expected) => {
        expect(formatInspectionAnswer(value, type)).toBe(expected)
    }
)
