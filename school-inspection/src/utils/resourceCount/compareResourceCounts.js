// Compare counts with our chosen percentage limits. Missing values are not zero.
import i18n from '@dhis2/d2-i18n'
import {
    LARGE_DECREASE_PERCENT,
    LARGE_INCREASE_PERCENT,
} from './resourceCountConfig'

export const COUNT_STATUS = {
    OK: 'ok',
    DECREASE: 'decrease',
    INCREASE: 'increase',
    NO_PREVIOUS: 'noPrevious',
}

const signed = (number) => {
    if (number > 0) {
        return `+${number}`
    }
    // A true minus sign is easier to read than a hyphen
    return number < 0 ? `\u2212${Math.abs(number)}` : '0'
}

// Compares the number from the previous year with the current year's number.
// Uses the same thresholds as the existing resource overview.
export const compareResourceCounts = (previous, latest) => {
    if (previous === null || previous === undefined) {
        return { status: COUNT_STATUS.NO_PREVIOUS, changeText: '\u2013' }
    }

    const difference = latest - previous
    if (difference === 0) {
        return { status: COUNT_STATUS.OK, changeText: i18n.t('No change') }
    }

    // A percentage cannot be calculated from 0, so going up from 0 is always checked
    if (previous === 0) {
        return {
            status: COUNT_STATUS.INCREASE,
            changeText: signed(difference),
        }
    }

    const percent = Math.round((difference / previous) * 100)
    let status = COUNT_STATUS.OK
    if (percent <= -LARGE_DECREASE_PERCENT) {
        status = COUNT_STATUS.DECREASE
    } else if (percent >= LARGE_INCREASE_PERCENT) {
        status = COUNT_STATUS.INCREASE
    }

    return {
        status,
        changeText: `${signed(percent)}% (${signed(difference)})`,
    }
}
