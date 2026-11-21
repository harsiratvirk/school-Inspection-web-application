// The "Confirm review" checkbox is remembered when the inspector goes back to an
// earlier step and returns. It only counts while the reviewed answers are the same,
// so changed answers have to be confirmed again.
export const getReviewFingerprint = (draft) =>
    JSON.stringify([
        draft?.occurredAt ?? null,
        draft?.values ?? null,
        draft?.observations ?? null,
        draft?.resourceFormValues ?? null,
    ])

export const isReviewConfirmed = (draft, navigationState) =>
    draft
        ? draft.reviewConfirmed === getReviewFingerprint(draft)
        : navigationState?.reviewConfirmed === true
