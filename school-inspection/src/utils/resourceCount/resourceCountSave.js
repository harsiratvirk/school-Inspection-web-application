import i18n from '@dhis2/d2-i18n'
import { CENSUS_DATA_SET } from '../../api/config.js'
import { getResourceGroups } from './resourceCountConfig.js'

// Convert form values { [resourceId]: { [comboId]: value } } to DHIS2 dataValues,
// skipping empty fields.
export const valuesToDataValues = (values) =>
    getResourceGroups()
        .flatMap((group) => group.resources)
        .flatMap((resource) =>
            Object.entries(values?.[resource.id] ?? {})
                .filter(
                    ([, value]) =>
                        value !== '' && value !== null && value !== undefined
                )
                .map(([comboId, value]) => ({
                    dataElement: resource.censusUid,
                    categoryOptionCombo: comboId,
                    // DHIS2 rejects integers with leading zeros, like "05".
                    value: String(value)
                        .trim()
                        .replace(/^0+(?=\d)/, ''),
                }))
        )

// Find problems in the import summary. A successful HTTP response can still
// contain conflicts. Newer DHIS2 versions wrap the summary in "response".
// Unchanged values are ignored by DHIS2, which is fine when saving again.
export const getImportProblem = (result) => {
    const summary = result?.response ?? result
    if (summary?.conflicts?.length) {
        return summary.conflicts.map((conflict) => conflict.value).join(' ')
    }
    if (summary?.status === 'ERROR') {
        return summary.description ?? i18n.t('The import failed')
    }
    return null
}

// The resource count is saved together with the inspection, when it is sent.
export const saveResourceCount = async (
    engine,
    { orgUnit, period, dataValues }
) => {
    let problem
    try {
        const result = await engine.mutate({
            resource: 'dataValueSets',
            type: 'create',
            data: { dataSet: CENSUS_DATA_SET, period, orgUnit, dataValues },
        })
        problem = getImportProblem(result)
    } catch (error) {
        // DHIS2 answers an import with conflicts with an HTTP error that only
        // says "check the import summary". The conflicts are in the details.
        problem = getImportProblem(error?.details) ?? error?.message
    }
    if (problem) {
        throw new Error(
            i18n.t('The resource count could not be saved: {{problem}}', {
                nsSeparator: false,
                problem,
            })
        )
    }
}
