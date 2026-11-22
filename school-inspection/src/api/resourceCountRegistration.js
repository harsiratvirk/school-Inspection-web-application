import { CENSUS_DATA_SET } from './config.js'

// Dataset assignment and data-write access are separate from the inspection program.
export const resourceCountRegistrationQuery = {
    dataSet: {
        resource: 'dataSets',
        id: CENSUS_DATA_SET,
        params: {
            fields: 'id,periodType,access[data[write]],organisationUnits[id],dataSetElements[dataElement[id,categoryCombo[categoryOptionCombos[id,displayName]]]]',
        },
    },
}
