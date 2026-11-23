// Check change labels for numeric and other answers, including missing history.
import { getAnswerChange } from '../../../utils/inspectionReview/getAnswerChange.js'

// Direction describes the count, not whether the school has improved.
test.each([
    [10, 8, { difference: 2 }],
    [4, 5, { difference: -1 }],
    [0, 2, { difference: -2 }],
    [2, 0, { difference: 2 }],
    ['Yes', 'No', { changed: true }],
    ['Good', 'Needs improvement', { changed: true }],
])('compares %p with %p', (current, previous, expected) => {
    expect(getAnswerChange(current, previous)).toEqual(expected)
})

// Do not imply a change for equal values or when either answer is unknown.
test.each([
    [6, 6],
    [0, 0],
    ['Yes', 'Yes'],
    [5, null],
    [undefined, 5],
    ['', 'No'],
    [NaN, 5],
    [5, Infinity],
])('does not mark %p compared with %p', (current, previous) => {
    expect(getAnswerChange(current, previous)).toBeNull()
})
