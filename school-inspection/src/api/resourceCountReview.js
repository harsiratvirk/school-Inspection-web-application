import { CENSUS_DATA_SET } from './config.js'

// Load recorded school counts for Review.
export const resourceCountReviewQuery = {
    census: {
        resource: 'dataValueSets.json',
        params: ({ schoolId, year }) => ({
            dataSet: CENSUS_DATA_SET,
            orgUnit: schoolId,
            startDate: '1900-01-01',
            endDate: `${year}-12-31`,
        }),
    },
}
