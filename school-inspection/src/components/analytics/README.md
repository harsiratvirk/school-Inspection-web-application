# Inspection analytics integration

Imported from `origin/feature/school-analytics`, commit `f4836a5`.

The chart component, analytics tabs, chart options and summary calculations come
from that branch. `scripts/seedExampleInspections.mjs` is also preserved unchanged.
It is a standalone script, is not called by the app, and was not run for this integration.

Integration changes:

- Review has two main tabs: Check answers and View results. Switching tabs keeps
  the existing review confirmations and navigation state.
- `ReviewAnalytics` passes the exact reviewed event or unsaved draft to the graphs.
  There is no fixed test school or substitution with the newest saved event.
- `prepareReviewAnalytics` only includes completed history before the selected visit
  day, excludes the current event, and appends the reviewed answers once.
- `loadAnalyticsHistory` loads all history pages for the selected school's district.
  Only program-assigned schools in that district enter the cluster comparison.
- A failed history request leaves the current summary visible, with an explicit
  warning. Historical charts are unavailable rather than showing a false first visit.
- Analytics uses inspection answers only. Learner ratios and the exampleLearners
  Data Store request have been removed.
- Progress charts and their change text share getVisitsForChart: one entry per
  visit date, keeping the last entry in the ordered history (the reviewed visit
  is appended last), and at most eight dates. Same-day registrations do not
  create an extra comparison in the text.
- Reference targets and the condition score are the original project assumptions;
  they are not official Ministry standards.

The integration performs GET requests only. No submission workflow was added.

Resource charts now live on the standalone Resource Count page, below its table.
The former ResourceTab is ResourceCountChart in components/resourceCount. It reuses
the original chart options with that page's census records and recorded years.
The View results tabs now contain only inspection analytics.

For a first inspection, Summary uses the current answers and condition findings.
Progress shows a short first-inspection message instead of a single-point line.
Multiple entries on just one visit date get a different, neutral date message.
Cluster comparison needs a recorded score for this school and at least one other
school. Missing peer scores are excluded; a school is never ranked against itself.
History request failures stay distinct from an empty successful history response.
