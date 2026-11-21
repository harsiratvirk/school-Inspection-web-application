import {
    addSixMonths,
    getInspectionCycle,
    getInspectionType,
} from '../../../utils/inspectionSetup/inspectionCycle.js'

const visit = (occurredAt) => ({ event: occurredAt, occurredAt })
const type = (days, visitDay) =>
    getInspectionType(getInspectionCycle(days.map(visit), visitDay))

test('the first inspection is routine', () => {
    expect(type([], '2026-01-10')).toBe('routine')
})

// Routine in January, follow-up within six months, then routine from six months after the follow-up.
test('follows the routine -> follow-up -> routine cycle', () => {
    expect(type(['2026-01-10'], '2026-04-10')).toBe('follow-up')
    expect(type(['2026-01-10'], '2026-07-10')).toBe('follow-up')
    expect(type(['2026-01-10', '2026-04-10'], '2026-07-10')).toBeNull()
    expect(type(['2026-01-10', '2026-04-10'], '2026-10-09')).toBeNull()
    expect(type(['2026-01-10', '2026-04-10'], '2026-10-10')).toBe('routine')
    expect(type(['2026-01-10', '2026-04-10', '2026-10-10'], '2027-04-10')).toBe(
        'follow-up'
    )
})

test('a routine inspection without a follow-up in time makes the next one routine', () => {
    expect(type(['2026-01-10'], '2026-07-11')).toBe('routine')
    expect(
        getInspectionCycle([visit('2026-01-10')], '2026-07-11')
    ).toMatchObject({ followUpPossible: false, routinePossible: true })
})

test('reports when the next routine inspection can start', () => {
    expect(
        getInspectionCycle(
            [visit('2026-01-10'), visit('2026-04-10')],
            '2026-07-10'
        )
    ).toMatchObject({
        lastType: 'follow-up',
        sixMonthDate: '2026-10-10',
        followUpPossible: false,
        routinePossible: false,
    })
})

test('ignores inspections after the visit date and ones without a valid date', () => {
    expect(type(['2026-01-10', '2026-04-10'], '2026-03-01')).toBe('follow-up')
    expect(type(['2026-04-10'], '2026-03-01')).toBe('routine')
    expect(
        getInspectionType(
            getInspectionCycle([{ occurredAt: 'nonsense' }], '2026-03-01')
        )
    ).toBe('routine')
})

test('adds six calendar months and clamps to the end of the month', () => {
    expect(addSixMonths('2026-01-10')).toBe('2026-07-10')
    expect(addSixMonths('2025-08-31')).toBe('2026-02-28')
    expect(addSixMonths('2023-08-31')).toBe('2024-02-29')
    expect(addSixMonths('2026-10-31')).toBe('2027-04-30')
})
