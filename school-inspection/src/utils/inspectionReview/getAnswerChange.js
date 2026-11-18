// Missing history cannot establish a change; zero is a recorded value.
export const getAnswerChange = (current, previous) => {
    if (
        current == null ||
        previous == null ||
        current === '' ||
        previous === ''
    ) {
        return null
    }
    if (current === previous) {
        return null
    }
    if (typeof current === 'number' && typeof previous === 'number') {
        if (!Number.isFinite(current) || !Number.isFinite(previous)) {
            return null
        }
        return { difference: current - previous }
    }
    return { changed: true }
}
