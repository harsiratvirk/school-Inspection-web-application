// Keep unsaved answers when moving between pages. Only use them for the same school.
export const getInspectionDraft = (state, schoolId) => {
    const draft = state?.inspectionDraft
    return draft &&
        schoolId &&
        draft.schoolId === schoolId &&
        draft.school?.id === schoolId
        ? draft
        : null
}

// Put unsaved answers in the same shape as saved inspection answers.
export const createDraftInspection = (draft, program, programStage) => ({
    event: null,
    orgUnit: draft.schoolId,
    program,
    programStage,
    occurredAt: draft.occurredAt,
    notes: draft.observations?.trim()
        ? [{ value: draft.observations.trim() }]
        : [],
    status: 'DRAFT', // Used for review only; not saved to DHIS2.
    dataValues: Object.entries(draft.values ?? {})
        .filter(([, value]) => value != null && value !== '')
        .map(([dataElement, value]) => ({ dataElement, value })),
})
