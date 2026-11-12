import { getSchoolsWithInspectionAvailability } from './getSchoolsWithInspectionAvailability.js'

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

test('marks new assignments as ready on the next load', () => {
    const before = getSchoolsWithInspectionAvailability(districts, [])
    const after = getSchoolsWithInspectionAvailability(districts, [
        { id: 'school1' },
    ])
    expect(before[0].inspectionReady).toBe(false)
    expect(after[0].inspectionReady).toBe(true)
})

test('retains all schools when the program has no assignments', () => {
    const schools = getSchoolsWithInspectionAvailability(districts, [])
    expect(schools).toHaveLength(3)
    expect(schools.every(({ inspectionReady }) => !inspectionReady)).toBe(true)
    expect(getSchoolsWithInspectionAvailability([], [])).toEqual([])
    expect(getSchoolsWithInspectionAvailability([{ id: 'empty' }], [])).toEqual(
        []
    )
})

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
