import i18n from '@dhis2/d2-i18n'
import { getImportProblem } from '../utils/resourceCount/resourceCountSave.js'
import { CENSUS_DATA_SET } from './config.js'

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
