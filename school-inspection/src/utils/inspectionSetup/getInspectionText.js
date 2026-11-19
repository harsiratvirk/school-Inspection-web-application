// Utility function to generate inspection text for a school, based on its inspection state and date.
import i18n from '@dhis2/d2-i18n'

// Share inspection messages and visit-date formatting between the list and setup.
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
            return i18n.t('No recorded inspection')
        default: {
            if (!inspection.date) {
                return i18n.t('Inspection recorded; date unavailable')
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
                : i18n.t('Previous Inspection: {{date}}', {
                      nsSeparator: false,
                      date,
                  })
        }
    }
}
