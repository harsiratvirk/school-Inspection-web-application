import {
    mapInspectionValues,
    needsAnswerCheck,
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
                    needsCheck: needsAnswerCheck(
                        currentValue,
                        previousValue,
                        field.type
                    ),
                },
            ]
            if (
                field.conditionId &&
                (current[field.conditionId] != null ||
                    previous[field.conditionId] != null)
            ) {
                const currentCondition = normalizeAnswer(
                    current[field.conditionId],
                    'condition'
                )
                const previousCondition = normalizeAnswer(
                    previous[field.conditionId],
                    'condition'
                )
                rows.push({
                    id: field.conditionId,
                    label: CONDITION_LABELS[field.conditionId] ?? 'Condition',
                    type: 'condition',
                    current: currentCondition,
                    previous: previousCondition,
                    needsCheck: needsAnswerCheck(
                        currentCondition,
                        previousCondition,
                        'condition'
                    ),
                })
            }
            return rows
        }),
    }))
}
