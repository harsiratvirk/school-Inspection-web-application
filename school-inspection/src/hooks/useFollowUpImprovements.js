import { useState } from 'react'
import { getVisitDay } from '../utils/inspectionReview/inspectionComparison.js'
import { useInspectionReport } from './useInspectionReport.js'

// Recommendations and form answers belong to the same reference visit.
export const useFollowUpImprovements = ({
    schoolId,
    inspection,
    visitDate,
    inspectionType,
    initial,
}) => {
    const sourceEventId = inspection.event?.event
    const enabled =
        inspectionType === 'follow-up' &&
        inspection.state === 'recorded' &&
        Boolean(sourceEventId)
    const report = useInspectionReport(
        sourceEventId,
        schoolId,
        Boolean(sourceEventId) && inspection.state === 'recorded'
    )
    const [selection, setSelection] = useState(initial ?? null)
    const matchesSource = selection?.sourceEventId === sourceEventId
    const items =
        enabled && report.state === 'ready'
            ? report.report.improvements.map(({ id, description }) => ({
                  id,
                  description,
                  confirmedDone:
                      matchesSource &&
                      Array.isArray(selection.items) &&
                      selection.items.some(
                          (item) =>
                              item.id === id &&
                              item.description === description &&
                              item.confirmedDone === true
                      ),
              }))
            : []
    const review = items.length
        ? {
              sourceEventId,
              sourceVisitDate: getVisitDay(inspection.event.occurredAt),
              visitDate,
              items,
          }
        : null
    const onChange = (id, checked) =>
        setSelection({
            ...review,
            items: items.map((item) =>
                item.id === id ? { ...item, confirmedDone: checked } : item
            ),
        })
    return { enabled, sourceEventId, report, review, onChange }
}
