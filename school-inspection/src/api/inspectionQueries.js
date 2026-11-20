// Shared fields for exact event reads and history comparisons.
export const inspectionReviewQuery = {
    inspection: {
        resource: 'tracker/events',
        id: ({ eventId }) => eventId,
        params: {
            fields: 'event,orgUnit,program,programStage,status,occurredAt,createdAt,deleted,dataValues[dataElement,value],notes[value]',
        },
    },
}
