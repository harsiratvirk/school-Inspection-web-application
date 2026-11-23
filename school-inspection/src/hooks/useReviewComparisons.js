import { SECTIONS } from '../api/fields.js'
import { addCensusToReviewSections } from '../utils/inspectionReview/addCensusToReviewSections.js'
import { buildReviewSections } from '../utils/inspectionReview/buildReviewSections.js'
import { getVisitDay } from '../utils/inspectionReview/inspectionComparison.js'
import {
    getResourceCountHistory,
    hasEnteredResourceCounts,
} from '../utils/resourceCount/resourceCountHistory.js'
import { useResourceCountReview } from './useResourceCountReview.js'

// Load census once and prepare the two review tables.
export const useReviewComparisons = ({
    current,
    previous,
    historyState,
    draft,
}) => {
    const year = Number(getVisitDay(current.occurredAt)?.slice(0, 4))
    const resourceValues =
        draft?.resourceScenario === 'empty' ? draft.resourceValues : undefined
    // Load school census data once for both review sections.
    // New resource counts compare with years before this visit year.
    const census = useResourceCountReview(current.orgUnit, year, false)
    const resourceHistory =
        census.state === 'ready'
            ? {
                  ...census,
                  records: getResourceCountHistory(census.response, {
                      schoolId: current.orgUnit,
                      year,
                      hasDraftCounts: hasEnteredResourceCounts(resourceValues),
                  }),
              }
            : census
    const groups = addCensusToReviewSections(
        buildReviewSections(SECTIONS, current, previous),
        census.records
    )
    // Hide the previous column only when history was loaded and no earlier visit exists.
    const showPreviousInspection = historyState !== 'ready' || Boolean(previous)
    const hasWarnings = groups.some(({ rows }) =>
        rows.some(({ needsCheck }) => needsCheck)
    )

    return {
        year,
        resourceValues,
        resourceHistory,
        groups,
        showPreviousInspection,
        hasWarnings,
        censusState: census.state,
    }
}
