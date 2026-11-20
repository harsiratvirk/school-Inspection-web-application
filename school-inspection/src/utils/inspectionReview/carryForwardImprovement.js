const sameDescription = (a, b) =>
    a.trim().toLowerCase() === b.trim().toLowerCase()

export const findCarriedImprovement = (improvements, review, item) =>
    improvements.find(
        (improvement) =>
            (improvement.carriedFrom?.eventId === review.sourceEventId &&
                improvement.carriedFrom?.improvementId === item.id) ||
            sameDescription(improvement.description, item.description)
    )

// Copy into the current draft. Never change the report from the earlier visit.
export const carryForwardImprovement = (plan, review, itemId) => {
    const item = review?.items?.find(({ id }) => id === itemId)
    if (
        !item ||
        item.confirmedDone !== false ||
        findCarriedImprovement(plan.improvements, review, item)
    ) {
        return plan
    }
    const emptyRow = plan.improvements.find(
        ({ description, responsible, dueDate, carriedFrom }) =>
            !description.trim() &&
            !responsible?.trim() &&
            !dueDate &&
            !carriedFrom
    )
    const copied = {
        id:
            emptyRow?.id ??
            Math.max(0, ...plan.improvements.map(({ id }) => id)) + 1,
        description: item.description,
        responsible: '',
        dueDate: '',
        // Draft-only identity prevents duplicate copies even after editing the text.
        carriedFrom: { eventId: review.sourceEventId, improvementId: item.id },
    }
    return {
        ...plan,
        improvements: emptyRow
            ? plan.improvements.map((row) =>
                  row.id === emptyRow.id ? copied : row
              )
            : [...plan.improvements, copied],
        approved: false,
        approvedAt: null,
    }
}
