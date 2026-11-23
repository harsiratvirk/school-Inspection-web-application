// Load resource counts and category IDs for the inspection step.
import { getResourceGroups } from '../utils/resourceCount/resourceCountConfig.js'
import { CENSUS_DATA_SET } from './config.js'

// Read the visit year and up to five earlier years. There may be gaps.
const YEARS_BACK = 5

// Use the configured resources for both counts and category details.
const getResources = () =>
    getResourceGroups().flatMap((group) => group.resources)

// Each category needs its own ID, such as a subject and grade combination.
export const resourceCountStepQuery = {
    dataValues: {
        resource: 'dataValueSets',
        params: ({ orgUnit, year }) => ({
            dataSet: CENSUS_DATA_SET,
            orgUnit,
            startDate: `${year - YEARS_BACK}-01-01`,
            endDate: `${year}-12-31`,
        }),
    },
    dataElements: {
        resource: 'dataElements',
        params: () => ({
            filter: `id:in:[${getResources()
                .map((resource) => resource.censusUid)
                .join(',')}]`,
            fields: 'id,categoryCombo[categoryOptionCombos[id,displayName]]',
            paging: false,
        }),
    },
}
