// Check visit-date validation, formatting and selection of earlier inspections.
import { selectPreviousInspection } from '../../../utils/inspectionReview/inspectionComparison.js'
import { getInspectionSummary } from '../../../utils/inspectionSetup/inspectionHistory.js'
import {
    formatVisitDate,
    getToday,
    getVisitDateError,
} from '../../../utils/inspectionSetup/visitDate.js'

const today = '2026-11-17'

// Display a month name while keeping the stored date unchanged.
test('shows a readable visit date without shifting the calendar day', () => {
    expect(formatVisitDate('2026-11-19')).toBe('19 Nov 2026')
    expect(formatVisitDate('2026-01-01')).toBe('1 Jan 2026')
    expect(formatVisitDate(null)).toBe('')
})

// Today must follow the user's calendar, including near midnight.
test('formats the local day', () => {
    expect(getToday(new Date(2026, 10, 17, 0, 1))).toBe(today)
})

test.each(['2026-11-17', '2026-01-01', '2024-02-29'])(
    'allows valid visit dates through today: %s',
    (value) => {
        expect(getVisitDateError(value, today)).toBeNull()
    }
)
test.each(['', '2026-02-30', '2026-2-01', '2026-11-17T10:00:00', null])(
    'rejects missing or invalid calendar dates: %s',
    (value) => {
        expect(getVisitDateError(value, today)).toContain('valid date')
    }
)
test('rejects tomorrow even if typed manually', () => {
    expect(getVisitDateError('2026-11-18', today)).toContain('future')
})

// Late entry is measured from the actual visit, not from today or completedAt.
test('an inspection outside today’s window can qualify for a backdated visit', () => {
    const event = {
        orgUnit: 'school',
        status: 'COMPLETED',
        occurredAt: '2026-02-01',
        completedAt: today,
    }
    expect(
        getInspectionSummary(event, new Date(2026, 10, 17)).followUpPossible
    ).toBe(false)
    expect(
        getInspectionSummary(event, new Date(2026, 6, 31)).followUpPossible
    ).toBe(true)
})
test.each([
    ['2026-05-17', '2026-11-17', true],
    ['2026-05-16', '2026-11-17', false],
    ['2024-02-29', '2024-08-29', true],
    ['2024-02-29', '2024-08-30', false],
    ['2025-08-31', '2026-02-28', true],
    ['2025-08-31', '2026-03-01', false],
])(
    'checks six calendar months from %s to %s',
    (previous, visitDate, eligible) => {
        const event = {
            orgUnit: 'school',
            status: 'COMPLETED',
            occurredAt: previous,
        }
        expect(
            getInspectionSummary(event, new Date(`${visitDate}T12:00:00`))
                .followUpPossible
        ).toBe(eligible)
    }
)

test('selects the latest visit before the chosen date, including same-day entries and excluding later entries', () => {
    const current = {
        event: null,
        orgUnit: 'school',
        program: 'program',
        programStage: 'stage',
        occurredAt: '2026-07-01',
    }
    const event = (event, occurredAt) => ({
        ...current,
        event,
        occurredAt,
        status: 'COMPLETED',
    })
    const previous = selectPreviousInspection(current, [
        event('later', '2026-10-01'),
        event('same-day', '2026-07-01'),
        event('older', '2026-01-01'),
        event('previous', '2026-06-01'),
    ])
    expect(previous.event).toBe('same-day')
    expect(
        selectPreviousInspection(current, [event('later', '2026-10-01')])
    ).toBeNull()
})
