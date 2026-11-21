import {
    getInspectionTypeDescription,
    getInspectionTypeWarning,
} from '../../../utils/inspectionSetup/getInspectionTypeDescription.js'

// Keep each reason distinct: missing history must not imply an older visit.
test.each([
    [undefined, 'shown once the previous inspection is confirmed'],
    [{ state: 'loading' }, 'shown once the previous inspection is confirmed'],
    [{ state: 'none' }, 'no previous inspection'],
    [{ state: 'error' }, 'inspection history could not be loaded'],
    [
        { state: 'recorded', date: null },
        'date of the previous inspection is unknown',
    ],
    [
        {
            state: 'recorded',
            date: '2026-01-10',
            lastType: 'routine',
            sixMonthDate: '2026-07-10',
            followUpPossible: true,
            routinePossible: false,
        },
        'A follow-up inspection is recommended, no later than 10 Jul 2026',
    ],
    [
        {
            state: 'recorded',
            date: '2026-01-10',
            lastType: 'routine',
            sixMonthDate: '2026-07-10',
            followUpPossible: false,
            routinePossible: true,
        },
        'follow-up period has ended',
    ],
    [
        {
            state: 'recorded',
            date: '2026-04-10',
            lastType: 'follow-up',
            sixMonthDate: '2026-10-10',
            followUpPossible: false,
            routinePossible: false,
        },
        'next routine inspection is recommended from 10 Oct 2026',
    ],
    [
        {
            state: 'recorded',
            date: '2026-04-10',
            lastType: 'follow-up',
            sixMonthDate: '2026-10-10',
            followUpPossible: false,
            routinePossible: true,
        },
        'At least six months have passed',
    ],
])('explains the recommended type for %j', (inspection, message) => {
    expect(getInspectionTypeDescription(inspection)).toContain(message)
})

const recorded = {
    state: 'recorded',
    date: '2026-04-10',
    sixMonthDate: '2026-10-10',
}
test.each([
    [
        'follow-up',
        { lastType: 'follow-up', followUpPossible: false },
        'already a follow-up',
    ],
    [
        'follow-up',
        { lastType: 'routine', followUpPossible: false },
        'more than six months',
    ],
    [
        'routine',
        { lastType: 'follow-up', routinePossible: false },
        'from 10 Oct 2026',
    ],
    [
        'routine',
        { lastType: 'routine', routinePossible: false },
        'less than six months',
    ],
])('warns when %s breaks the cycle', (value, history, message) => {
    expect(
        getInspectionTypeWarning({ ...recorded, ...history }, value)
    ).toContain(message)
})

test.each([
    ['follow-up', { lastType: 'routine', followUpPossible: true }],
    ['routine', { lastType: 'follow-up', routinePossible: true }],
    ['routine', { state: 'none' }],
])('does not warn when %s follows the cycle', (value, history) => {
    expect(
        getInspectionTypeWarning({ ...recorded, ...history }, value)
    ).toBeNull()
})
