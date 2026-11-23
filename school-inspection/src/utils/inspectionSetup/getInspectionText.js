// Use the same school history messages in selection and visit details.
import i18n from '@dhis2/d2-i18n'

// Format the visit day in the current language without shifting it across time zones.
export const getInspectionText = (
    inspection = { state: 'loading' },
    { latest = false } = {}
) => {
    switch (inspection.state) {
        case 'loading':
            return i18n.t('Loading inspection history...')
        case 'error':
            return i18n.t('Could not load inspection history.')
        case 'none':
            return i18n.t('No completed inspections found.')
        default: {
            if (!inspection.date) {
                return i18n.t('Previous inspection date unavailable')
            }
            const date = new Intl.DateTimeFormat(i18n.language || 'en', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                timeZone: 'UTC',
            }).format(new Date(`${inspection.date}T00:00:00Z`))
            return latest
                ? i18n.t('Latest inspection: {{date}}', {
                      nsSeparator: false,
                      date,
                  })
                : i18n.t('Previous inspection: {{date}}', {
                      nsSeparator: false,
                      date,
                  })
        }
    }
}
