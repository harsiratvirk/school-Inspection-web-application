import i18n from '@dhis2/d2-i18n'
import { SECTIONS } from '@/api/fields'
import { toNumber } from '@/utils/toNumber'

//this is the validation for classroom counts and conditions
//as required in the compulsary app requirments
const CLASSROOMS = 'ya5SyA5hej4'
const CLEAN_CLASSROOMS = 'XIgpDhDC4Ol'

const isEmpty = (value) => value === undefined || value === ''

// Returns a list of problems: { fieldId, label, message }
export const validate = (values) => {
    const problems = []

    SECTIONS.forEach((section) =>
        section.fields.forEach((field) => {
            const value = values[field.id]
            const number = toNumber(value)

            if (field.required && isEmpty(value)) {
                problems.push({
                    fieldId: field.id,
                    label: field.label,
                    message: i18n.t('Required'),
                })
            }
            // Counts must be whole numbers, 0 or more
            if (
                field.type === 'number' &&
                !isEmpty(value) &&
                (number === null || number < 0 || !Number.isInteger(number))
            ) {
                problems.push({
                    fieldId: field.id,
                    label: field.label,
                    message: i18n.t('Enter a whole number, 0 or more'),
                })
            }
            // A condition is needed when the thing exists (Yes, or more than 0)
            const exists = value === 'true' || number > 0
            if (
                field.conditionId &&
                exists &&
                isEmpty(values[field.conditionId])
            ) {
                problems.push({
                    fieldId: field.conditionId,
                    label: `${field.label}: condition`,
                    message: i18n.t('Choose a condition'),
                })
            }
        })
    )

    const total = toNumber(values[CLASSROOMS])
    const clean = toNumber(values[CLEAN_CLASSROOMS])
    if (total !== null && clean !== null && clean > total) {
        problems.push({
            fieldId: CLEAN_CLASSROOMS,
            label: 'Clean and secure classrooms',
            message: i18n.t(
                'Cannot be more than the number of classrooms ({{total}})',
                { total }
            ),
        })
    }
    return problems
}
