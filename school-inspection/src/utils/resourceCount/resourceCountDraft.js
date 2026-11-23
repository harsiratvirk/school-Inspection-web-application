// Numbers typed in the resource count form are kept in the browser tab for one
// school and visit date, so they survive leaving the page. They are removed when
// the count is saved and when a new inspection starts.
const PREFIX = 'resource-count-draft:'
const keyFor = (schoolId, visitDate) =>
    `${PREFIX}${schoolId}:${visitDate ?? ''}`

export const readTypedCounts = (schoolId, visitDate) => {
    try {
        return JSON.parse(
            window.sessionStorage.getItem(keyFor(schoolId, visitDate))
        )
    } catch {
        return null
    }
}

export const rememberTypedCounts = (schoolId, visitDate, typed) => {
    try {
        const hasAny = Object.values(typed).some((byCombo) =>
            Object.values(byCombo).some((value) => value !== '')
        )
        if (hasAny) {
            window.sessionStorage.setItem(
                keyFor(schoolId, visitDate),
                JSON.stringify(typed)
            )
        } else {
            window.sessionStorage.removeItem(keyFor(schoolId, visitDate))
        }
    } catch {
        // Storage can be unavailable; the Back button still keeps the numbers.
    }
}

// A new inspection must not start with numbers from an earlier one.
export const clearTypedCounts = () => {
    try {
        Object.keys(window.sessionStorage)
            .filter((key) => key.startsWith(PREFIX))
            .forEach((key) => window.sessionStorage.removeItem(key))
    } catch {
        // Nothing to clear if storage is unavailable.
    }
}
