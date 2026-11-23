// Check school access and program assignment independently of inspection history.
// Tests for the getSchoolsWithInspectionAvailability function,
// which determines which schools are available for inspection based on program assignments.
// Uses Jest, in line with d2-app-scripts test.

import { getSchoolsWithInspectionAvailability } from '../../../utils/inspectionSetup/getSchoolsWithInspectionAvailability.js'

// Sample districts with schools for testing purposes.
const districts = [
    {
        id: 'a',
        displayName: 'District A',
        children: [
            { id: 'school1', displayName: 'School One' },
            { id: 'school2', displayName: 'School Two' },
        ],
    },
    {
        id: 'b',
        displayName: 'District B',
        children: [{ id: 'school3', displayName: 'School Three' }],
    },
]

// Verify that all schools within the user's districts are retained,
// while only schools assigned to the inspection program are marked as ready.
test('keeps every school in user scope and marks only program assignments as ready', () => {
    const schools = getSchoolsWithInspectionAvailability(districts, [
        { id: 'school2' },
        { id: 'outside' },
    ])
    expect(
        schools.map(({ id, inspectionReady }) => [id, inspectionReady])
    ).toEqual([
        ['school1', false],
        ['school2', true],
        ['school3', false],
    ])
    expect(schools[1].districtName).toBe('District A')
})

// Verify that a school can be eligible for inspection even if
// no previous inspection events have been recorded.
test('readiness does not require previous inspection events', () => {
    const schools = getSchoolsWithInspectionAvailability(districts, [
        { id: 'school3' },
    ])
    expect(
        schools
            .filter(({ inspectionReady }) => inspectionReady)
            .map(({ id }) => id)
    ).toEqual(['school3'])
})

// Verify that newly assigned schools become eligible when
// the program assignments are loaded again.
test('marks new assignments as ready on the next load', () => {
    const before = getSchoolsWithInspectionAvailability(districts, [])
    const after = getSchoolsWithInspectionAvailability(districts, [
        { id: 'school1' },
    ])
    expect(before[0].inspectionReady).toBe(false)
    expect(after[0].inspectionReady).toBe(true)
})

// Verify that schools remain in the result when no program assignments exist,
// and that empty or missing school lists are handled safely.
test('retains all schools when the program has no assignments', () => {
    const schools = getSchoolsWithInspectionAvailability(districts, [])
    expect(schools).toHaveLength(3)
    expect(schools.every(({ inspectionReady }) => !inspectionReady)).toBe(true)
    expect(getSchoolsWithInspectionAvailability([], [])).toEqual([])
    expect(getSchoolsWithInspectionAvailability([{ id: 'empty' }], [])).toEqual(
        []
    )
})

// Verify that program assignments are matched by unique school IDs,
// preventing schools with identical names from being incorrectly marked as ready.
test('matches school IDs rather than similar names', () => {
    const schools = getSchoolsWithInspectionAvailability(
        [
            {
                id: 'a',
                children: [
                    { id: 'one', displayName: 'Albion' },
                    { id: 'two', displayName: 'Albion' },
                ],
            },
        ],
        [{ id: 'two' }]
    )
    expect(schools.map(({ inspectionReady }) => inspectionReady)).toEqual([
        false,
        true,
    ])
})

// Verify that duplicate schools are removed and that the original
// district metadata remains unchanged.
test('deduplicates schools and leaves source metadata untouched', () => {
    const before = JSON.parse(JSON.stringify(districts))
    const schools = getSchoolsWithInspectionAvailability(
        [...districts, districts[0]],
        []
    )
    expect(schools).toHaveLength(3)
    expect(districts).toEqual(before)
    expect(schools[0]).not.toBe(districts[0].children[0])
})
