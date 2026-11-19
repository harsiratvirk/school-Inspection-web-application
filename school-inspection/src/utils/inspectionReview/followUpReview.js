import { getVisitDay } from './inspectionComparison.js'

// Store a copy in the new report. The source report is never edited.
export const validateFollowUpReview = (review) => {
    if (
        !review ||
        !/^[A-Za-z][A-Za-z0-9]{10}$/.test(review.sourceEventId ?? '') ||
        !getVisitDay(review.sourceVisitDate) ||
        getVisitDay(review.sourceVisitDate) !== review.sourceVisitDate ||
        !getVisitDay(review.visitDate) ||
        getVisitDay(review.visitDate) !== review.visitDate ||
        !Array.isArray(review.items) ||
        !review.items.length
    ) {
        throw new Error('Invalid follow-up review')
    }
    const ids = new Set()
    const items = review.items.map((item) => {
        if (
            !Number.isInteger(item.id) ||
            item.id < 1 ||
            ids.has(item.id) ||
            typeof item.description !== 'string' ||
            !item.description.trim() ||
            typeof item.confirmedDone !== 'boolean'
        ) {
            throw new Error('Invalid followed-up improvement')
        }
        ids.add(item.id)
        return {
            id: item.id,
            description: item.description,
            confirmedDone: item.confirmedDone,
        }
    })
    return {
        sourceEventId: review.sourceEventId,
        sourceVisitDate: review.sourceVisitDate,
        visitDate: review.visitDate,
        items,
    }
}
