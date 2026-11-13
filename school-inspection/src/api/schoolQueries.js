import { SCHOOL_INSPECTION_PROGRAM } from './config.js'

// Query to get the districts assigned to the user and the schools assigned to the inspection program.
export const schoolSelectionQuery = {
    me: {
        resource: 'me',
        params: {
            fields: 'organisationUnits[id,displayName,level,children[id,name,displayName,level]]',
        },
    },
    inspectionProgram: {
        resource: `programs/${SCHOOL_INSPECTION_PROGRAM}`,
        params: {
            fields: 'id,organisationUnits[id]',
        },
    },
}
