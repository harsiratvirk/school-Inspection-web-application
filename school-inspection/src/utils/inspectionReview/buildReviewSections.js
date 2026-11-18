import {
    mapInspectionValues,
    needsCountCheck,
    normalizeAnswer,
} from './inspectionComparison.js'

const CONDITION_LABELS = {
    IVFiIObhvFO: 'Toilet condition',
    SGbTS4E9ou3: 'Clean water condition',
    ie3bFiVatHT: 'Handwashing condition',
    MH2eDd7qWxR: 'Electricity condition',
    gzhjCMe7OyS: 'Computer lab condition',
    IAomDvMcUDr: 'Library condition',
    JzZfwXtdL6G: 'Playground condition',
}

// Match answers by data element ID and group them like the form.
export const buildReviewSections = (sections, currentEvent, previousEvent) => {
    const current = mapInspectionValues(currentEvent)
    const previous = mapInspectionValues(previousEvent)
    return sections.map((section) => ({
        id: section.id,
        title: section.title,
        rows: section.fields.flatMap((field) => {
            const currentValue = normalizeAnswer(current[field.id], field.type)
            const previousValue = normalizeAnswer(
                previous[field.id],
                field.type
            )
            const rows = [
                {
                    id: field.id,
                    label: field.label,
                    type: field.type,
                    current: currentValue,
                    previous: previousValue,
                    needsCheck:
                        field.type === 'number' &&
                        needsCountCheck(currentValue, previousValue),
                },
            ]
            if (
                field.conditionId &&
                (current[field.conditionId] != null ||
                    previous[field.conditionId] != null)
            ) {
                rows.push({
                    id: field.conditionId,
                    label: CONDITION_LABELS[field.conditionId] ?? 'Condition',
                    type: 'condition',
                    current: normalizeAnswer(
                        current[field.conditionId],
                        'condition'
                    ),
                    previous: normalizeAnswer(
                        previous[field.conditionId],
                        'condition'
                    ),
                    needsCheck: false,
                })
            }
            return rows
        }),
    }))
}
