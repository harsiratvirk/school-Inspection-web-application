import { INSPECTION_CENSUS_FIELDS } from '../../api/config.js'

// Find the census value and keep its year.
const getCensusRecord = (mapping, records) => {
    if (!mapping) {
        return undefined
    }
    const record = records[mapping.dataElement]?.latest
    if (!record) {
        return null
    }
    if (mapping.type !== 'yesno') {
        return mapping.label ? { ...record, label: mapping.label } : record
    }
    // Census uses 1/0 for Yes/No. Inspection answers use true/false.
    // Do not guess the meaning of other codes.
    const value = { 0: 'false', 1: 'true' }[record.value]
    return {
        ...record,
        value,
        type: 'yesno',
        label: mapping.label,
        invalid: value === undefined,
    }
}

// undefined: no matching census field. null: a matching field has no value.
export const addCensusToReviewSections = (groups, records = {}) =>
    groups.map((group) => ({
        ...group,
        rows: group.rows.map((row) => ({
            ...row,
            census: getCensusRecord(INSPECTION_CENSUS_FIELDS[row.id], records),
        })),
    }))
