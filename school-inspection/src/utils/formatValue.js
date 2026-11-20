import i18n from '@dhis2/d2-i18n'
import { CONDITION_OPTIONS } from '@/api/fields'

// Turns a stored DHIS2 value into the words the inspector sees
export const formatValue = (value, isCondition = false) => {
    if (value === undefined || value === '') {
        return i18n.t('Not recorded')
    }
    if (value === 'true') {
        return i18n.t('Yes')
    }
    if (value === 'false') {
        return i18n.t('No')
    }
    if (isCondition) {
        const option = CONDITION_OPTIONS.find((o) => o.code === value)
        return option ? i18n.t(option.label) : value
    }
    return value
}
