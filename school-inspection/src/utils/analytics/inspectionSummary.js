import i18n from '@dhis2/d2-i18n'
import { CONDITION_OPTIONS, SECTIONS } from '../../api/fields.js'
import { toNumber } from '../toNumber.js'

// Calculations for the analytics page (requirement 5).
// "values" is one inspection: { [dataElementId]: value }, the same shape the
// inspection form uses and DHIS2 returns, so real events can be passed in later.

// Our own assumptions, not rules from the Ministry
export const STANDARDS = {
    learnersPerClassroom: 40, // at most
    learnersPerToilet: 25, // at most
    goodCondition: 3, // condition 3 = "Good"
    goodScore: 75, // every item "Good" gives 75 of 100
}

const CLASSROOMS = 'ya5SyA5hej4'
const CLEAN_CLASSROOMS = 'XIgpDhDC4Ol'
const TOILETS = 'I13NTyLrHBm'
const ANTI_BULLYING = 'nKaKsAC77ZF'

// The form asks for "Number of toilets", but here the item is rated, not counted
const getItemLabel = (field) =>
    field.id === TOILETS ? i18n.t('Toilets') : field.label

const FIELDS = SECTIONS.flatMap((section) => section.fields)
// Everything on the form that has a condition (toilets, water, electricity ...)
const CONDITION_FIELDS = FIELDS.filter((field) => field.conditionId)

const round = (number) => Math.round(number * 10) / 10

// Score per item: 0 = missing, 1-4 = the condition stored in DHIS2,
// null = not recorded
export const getConditionItems = (values) =>
    CONDITION_FIELDS.map((field) => {
        const value = values[field.id]
        const missing = value === 'false' || toNumber(value) === 0
        return {
            id: field.id,
            label: getItemLabel(field),
            score: missing ? 0 : toNumber(values[field.conditionId]),
        }
    })

// The words on the form, plus "Missing" for 0
export const getConditionLabels = () => [
    i18n.t('Missing'),
    ...CONDITION_OPTIONS.map((option) => i18n.t(option.label)),
]

// Average condition of all recorded items, as a number from 0 to 100
export const getOverallScore = (values) => {
    const scores = getConditionItems(values)
        .map((item) => item.score)
        .filter((score) => score !== null)
    if (scores.length === 0) {
        return null
    }
    const sum = scores.reduce((total, score) => total + score, 0)
    return Math.round((sum / (scores.length * 4)) * 100)
}

// Learners per classroom, toilet ... null when a number is missing or 0
const perLearner = (learners, amount) =>
    learners && amount ? round(learners / amount) : null

// Indicators shown over time and against the cluster. Add one here to show
// it in both charts, no changes to the page are needed.
export const getIndicators = () => [
    {
        id: 'score',
        label: i18n.t('Overall condition score (0-100)'),
        standard: STANDARDS.goodScore,
        higherIsBetter: true,
        getValue: ({ values }) => getOverallScore(values),
    },
    {
        id: 'learnersPerClassroom',
        label: i18n.t('Learners per classroom'),
        standard: STANDARDS.learnersPerClassroom,
        higherIsBetter: false,
        getValue: ({ values, learners }) =>
            perLearner(learners, toNumber(values[CLASSROOMS])),
    },
    {
        id: 'learnersPerToilet',
        label: i18n.t('Learners per toilet'),
        standard: STANDARDS.learnersPerToilet,
        higherIsBetter: false,
        getValue: ({ values, learners }) =>
            perLearner(learners, toNumber(values[TOILETS])),
    },
]

export const meetsStandard = (indicator, value) =>
    indicator.higherIsBetter
        ? value >= indicator.standard
        : value <= indicator.standard

export const getStandardText = (indicator) =>
    indicator.higherIsBetter
        ? i18n.t('Standard: at least {{standard}}', {
              nsSeparator: false,
              standard: indicator.standard,
          })
        : i18n.t('Standard: at most {{standard}}', {
              nsSeparator: false,
              standard: indicator.standard,
          })

// One word for the whole visit, shown next to the score
export const getScoreStatus = (score) => {
    if (score === null) {
        return { label: i18n.t('Not recorded'), level: 'none' }
    }
    if (score >= STANDARDS.goodScore) {
        return { label: i18n.t('Good'), level: 'good' }
    }
    if (score >= 50) {
        return { label: i18n.t('Needs improvement'), level: 'warning' }
    }
    return { label: i18n.t('Not good'), level: 'bad' }
}

// Numbers for the tiles at the top of the summary
export const getSummary = ({ values, learners }) => {
    const items = getConditionItems(values)
    const rated = items.filter((item) => item.score !== null)
    const yesNoFields = CONDITION_FIELDS.filter(
        (field) => field.type === 'yesno'
    )
    const [, classroomRatio, toiletRatio] = getIndicators()

    return {
        items,
        score: getOverallScore(values),
        goodItems: rated.filter((item) => item.score >= STANDARDS.goodCondition)
            .length,
        ratedItems: rated.length,
        facilitiesAvailable: yesNoFields.filter(
            (field) => values[field.id] === 'true'
        ).length,
        facilitiesTotal: yesNoFields.length,
        classrooms: toNumber(values[CLASSROOMS]),
        cleanClassrooms: toNumber(values[CLEAN_CLASSROOMS]),
        learnersPerClassroom: classroomRatio.getValue({ values, learners }),
        learnersPerToilet: toiletRatio.getValue({ values, learners }),
    }
}

// Key findings for the head teacher: one point per thing, so the list is easy
// to scan. { ok, title, detail }, ok = false means the point needs attention.
// Points that need attention come first.
export const getKeyFindings = ({ values, learners }) => {
    const findings = []
    const labels = getConditionLabels()
    const items = getConditionItems(values)

    // Ratios with a standard, e.g. learners per toilet
    getIndicators()
        .filter((indicator) => !indicator.higherIsBetter)
        .forEach((indicator) => {
            const value = indicator.getValue({ values, learners })
            if (value !== null) {
                findings.push({
                    ok: meetsStandard(indicator, value),
                    title: indicator.label,
                    detail: `${value} \u00b7 ${getStandardText(indicator).toLowerCase()}`,
                })
            }
        })

    // Every facility below Good gets its own point
    items
        .filter(
            (item) =>
                item.score !== null && item.score < STANDARDS.goodCondition
        )
        .forEach((item) => {
            findings.push({
                ok: false,
                title: item.label,
                detail: labels[item.score],
            })
        })

    const rated = items.filter((item) => item.score !== null)
    const good = rated.filter((item) => item.score >= STANDARDS.goodCondition)
    if (good.length > 0) {
        findings.push({
            ok: true,
            title: i18n.t('Facilities in good condition'),
            detail:
                good.length === rated.length
                    ? i18n.t('All {{count}} rated Good or better', {
                          count: rated.length,
                      })
                    : good.map((item) => item.label).join(', '),
        })
    }

    const classrooms = toNumber(values[CLASSROOMS])
    const clean = toNumber(values[CLEAN_CLASSROOMS])
    if (classrooms !== null && clean !== null) {
        findings.push({
            ok: clean >= classrooms,
            title: i18n.t('Clean and secure classrooms'),
            detail: i18n.t('{{clean}} of {{classrooms}}', {
                clean,
                classrooms,
            }),
        })
    }

    if (values[ANTI_BULLYING] !== undefined) {
        const hasPolicy = values[ANTI_BULLYING] === 'true'
        findings.push({
            ok: hasPolicy,
            title: i18n.t('Anti-bullying policy'),
            detail: hasPolicy ? i18n.t('In place') : i18n.t('Missing'),
        })
    }

    // Needs attention first, then what is OK
    return [
        ...findings.filter((finding) => !finding.ok),
        ...findings.filter((finding) => finding.ok),
    ]
}
