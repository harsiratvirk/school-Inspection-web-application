// Test cases for inspectionHistory.js, which summarises a single inspection event for display in the school list.
// Uses Jest in line with d2-app-scripts test.

import { getInspectionSummary } from '../../../utils/inspectionSetup/inspectionHistory.js'

// Keep "today" fixed at 6 November 2026 so results do not change over time.
// JavaScript counts months from zero: 10 means November.
const today = new Date(2026, 10, 6, 12)
// Create a completed inspection.
const event = (occurredAt, extra = {}) => ({
    event: 'inspection1',
    orgUnit: 'school1',
    status: 'COMPLETED',
    occurredAt,
    ...extra,
})
const summary = (date, extra) => getInspectionSummary(event(date, extra), today)

test('recent inspections and the exact six-month boundary permit follow-up', () => {
    // Inspections within six months,
    // including those exactly at the six-month mark, allow for follow-up..
    expect(summary('2026-09-15T10:00:00').followUpPossible).toBe(true)
    expect(summary('2026-05-06T00:00:00').followUpPossible).toBe(true)
    expect(summary('2026-11-06T23:59:59').followUpPossible).toBe(true)
})

test('older inspections retain their date without a follow-up label', () => {
    // Even the end of 5 May falls outside the window. Keep the inspection
    // recorded and its date visible, but do not offer follow-up.
    expect(summary('2026-05-05T23:59:59')).toStrictEqual({
        state: 'recorded',
        date: '2026-05-05',
        lastType: 'routine',
        sixMonthDate: '2026-11-05',
        followUpPossible: false,
        routinePossible: true,
    })
})

test('later data-entry completion does not extend the follow-up period', () => {
    // We use the visit date (occurredAt),
    // not the date the registration was completed (completedAt).
    expect(
        summary('2026-02-12', { completedAt: '2026-11-01' }).followUpPossible
    ).toBe(false)
})

test('missing or invalid visit dates never fall back to completedAt', () => {
    // Missing or invalid dates do not allow for follow-up.
    for (const date of [undefined, null, '', 'invalid', '2026-02-30']) {
        expect(summary(date, { completedAt: '2026-10-20' })).toStrictEqual({
            state: 'recorded',
            date: null,
            followUpPossible: false,
            routinePossible: true,
        })
    }
})

test('future dates do not enable follow-up', () => {
    // Inspections with a future date do not allow for follow-up.
    expect(summary('2026-11-07').followUpPossible).toBe(false)
})

test('handles six calendar months at month-end in ordinary and leap years', () => {
    // Six months after 31 August is the last day of February, also in a leap year.
    expect(
        getInspectionSummary(event('2025-08-31'), new Date(2026, 1, 28, 12))
            .followUpPossible
    ).toBe(true)
    expect(
        getInspectionSummary(event('2023-08-31'), new Date(2024, 1, 29, 12))
            .followUpPossible
    ).toBe(true)
    expect(
        getInspectionSummary(event('2023-08-31'), new Date(2024, 2, 1, 12))
            .followUpPossible
    ).toBe(false)
})

test('unexpected data, incomplete events and missing school associations are rejected', () => {
    // Invalid data, ACTIVE events, and missing school ID shall result in errors.
    expect(() => getInspectionSummary(null, today)).toThrow()
    expect(() => getInspectionSummary({}, today)).toThrow()
    expect(() => summary('2026-10-20', { status: 'ACTIVE' })).toThrow()
    expect(() => summary('2026-10-20', { orgUnit: undefined })).toThrow()
    expect(() =>
        getInspectionSummary({ events: [event('2026-10-20')] }, today)
    ).toThrow()
})
