// Check which inspection answers can be compared with resource counts.
import {
    getInspectionCounts,
    getRequiredResources,
    getUnavailableResources,
} from '../../../utils/resourceCount/resourceCountFromInspection.js'

jest.mock('@/api/config', () => jest.requireActual('../../../api/config.js'), {
    virtual: true,
})

// Classrooms and toilets are asked in the inspection form with their own answer IDs.
test('reads the classroom and toilet numbers from the inspection answers', () => {
    expect(
        getInspectionCounts({ ya5SyA5hej4: '6', I13NTyLrHBm: '12' })
    ).toEqual({ classrooms: 6, toilets: 12 })
})

test('ignores missing and non-numeric answers and Yes/No questions', () => {
    expect(getInspectionCounts(undefined)).toEqual({})
    expect(
        getInspectionCounts({
            ya5SyA5hej4: '',
            I13NTyLrHBm: 'many',
            StSl5ec9ROz: 'true',
        })
    ).toEqual({})
    expect(getInspectionCounts({ ya5SyA5hej4: '0' })).toEqual({ classrooms: 0 })
})

test('finds the resources the inspector answered No for', () => {
    expect(getUnavailableResources({ Nvp4hIbXrzF: 'false' })).toEqual([
        'computerLab',
    ])
    expect(getUnavailableResources({ Nvp4hIbXrzF: 'true' })).toEqual([])
    expect(getUnavailableResources(undefined)).toEqual([])
})

test('requires resources the inspection says exist: Yes answers and counts above 0', () => {
    expect(
        getRequiredResources({
            Nvp4hIbXrzF: 'true',
            ya5SyA5hej4: '6',
            I13NTyLrHBm: '0',
        }).sort()
    ).toEqual(['classrooms', 'computerLab'])
    expect(getRequiredResources({ Nvp4hIbXrzF: 'false' })).toEqual([])
    expect(getRequiredResources(undefined)).toEqual([])
})
