import i18n from '@dhis2/d2-i18n'
import { CONDITION_OPTIONS } from '../../api/fields.js'

// Show readable answers without changing the stored values.
export const formatInspectionAnswer = (value, type) => {
    if (value == null) {
        return i18n.t('Not recorded')
    }
    if (type === 'yesno') {
        if (value === 'true') {
            return i18n.t('Yes')
        }
        if (value === 'false') {
            return i18n.t('No')
        }
    }
    if (type === 'condition') {
        const option = CONDITION_OPTIONS.find(({ code }) => code === value)
        return option ? i18n.t(option.label) : value
    }
    return value
}
