// Check temporary count storage for the matching school and visit date.
import {
    clearTypedCounts,
    readTypedCounts,
    rememberTypedCounts,
} from '../../utils/resourceCountDraft.js'

beforeEach(() => window.sessionStorage.clear())

test('keeps typed numbers per school and visit date', () => {
    rememberTypedCounts('school1', '2026-11-21', { classrooms: { perm: '4' } })
    expect(readTypedCounts('school1', '2026-11-21')).toEqual({
        classrooms: { perm: '4' },
    })
    expect(readTypedCounts('school1', '2026-11-22')).toBeNull()
    expect(readTypedCounts('school2', '2026-11-21')).toBeNull()
})

test('removes the numbers when everything is cleared or a new inspection starts', () => {
    rememberTypedCounts('school1', '2026-11-21', { classrooms: { perm: '4' } })
    rememberTypedCounts('school1', '2026-11-21', { classrooms: { perm: '' } })
    expect(readTypedCounts('school1', '2026-11-21')).toBeNull()
    rememberTypedCounts('school1', '2026-11-21', { classrooms: { perm: '4' } })
    rememberTypedCounts('school2', '2026-11-22', { toilets: { m: '2' } })
    window.sessionStorage.setItem('other', 'keep')
    clearTypedCounts()
    expect(readTypedCounts('school1', '2026-11-21')).toBeNull()
    expect(readTypedCounts('school2', '2026-11-22')).toBeNull()
    expect(window.sessionStorage.getItem('other')).toBe('keep')
})
