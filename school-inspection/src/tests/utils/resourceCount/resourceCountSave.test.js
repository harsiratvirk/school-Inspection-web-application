// Check the values sent to DHIS2 and how import errors are handled.
import { valuesToDataValues } from '../../../utils/resourceCount/resourceCountSave.js'

test('skips empty fields and removes leading zeros, which DHIS2 rejects', () => {
    const dataValues = valuesToDataValues({
        learnerDesks: { good: '05', fair: '0', poor: '' },
        classrooms: { perm: '007', temp: '12' },
    })
    expect(
        dataValues.map(({ categoryOptionCombo, value }) => [
            categoryOptionCombo,
            value,
        ])
    ).toEqual([
        ['good', '5'],
        ['fair', '0'],
        ['perm', '7'],
        ['temp', '12'],
    ])
    expect(dataValues[0].dataElement).toBe('KJrMNhHKpFj')
})
