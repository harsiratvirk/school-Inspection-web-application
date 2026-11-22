import { CENSUS_DATA_SET } from './config.js'

// Only offer dataset-assigned schools within the user's existing school scope.
export const resourceCountSchoolsQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,displayName,children[id,displayName]]',
        },
    },
    dataSet: {
        resource: 'dataSets',
        id: CENSUS_DATA_SET,
        params: { fields: 'organisationUnits[id]' },
    },
}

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
