import {
    INSPECTION_CENSUS_FIELDS,
    INSPECTION_RESOURCE_AVAILABILITY,
} from '../../api/config.js'
import { getResourceGroups } from './resourceCountConfig.js'

// Resources that are also counted as a number in the inspection form
// (classrooms and toilets), found through the shared census data element.
export const getInspectionCounts = (inspectionValues) => {
    const counts = {}
    for (const { resources } of getResourceGroups()) {
        for (const resource of resources) {
            const [fieldId] =
                Object.entries(INSPECTION_CENSUS_FIELDS).find(
                    ([, field]) =>
                        field.type === 'number' &&
                        field.dataElement === resource.censusUid
                ) ?? []
            const raw = fieldId ? inspectionValues?.[fieldId] : null
            if (raw != null && /^\d+$/.test(String(raw).trim())) {
                counts[resource.id] = Number(raw)
            }
        }
    }
    return counts
}

// Resources the inspector answered No for (e.g. no computer lab), so they are not counted.
export const getUnavailableResources = (inspectionValues) =>
    Object.entries(INSPECTION_RESOURCE_AVAILABILITY)
        .filter(([, fieldId]) => inspectionValues?.[fieldId] === 'false')
        .map(([resourceId]) => resourceId)

// Resources the inspection form says exist (a Yes answer, or more than 0 counted).
// They must be counted in the resource count too.
export const getRequiredResources = (inspectionValues) => {
    const required = new Set(
        Object.entries(INSPECTION_RESOURCE_AVAILABILITY)
            .filter(([, fieldId]) => inspectionValues?.[fieldId] === 'true')
            .map(([resourceId]) => resourceId)
    )
    for (const [resourceId, count] of Object.entries(
        getInspectionCounts(inspectionValues)
    )) {
        if (count > 0) {
            required.add(resourceId)
        }
    }
    return [...required]
}
