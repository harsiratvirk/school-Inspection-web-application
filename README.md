# School Inspection for Edutopia

A DHIS2 web application for school inspectors and head teachers. The app supports
routine and follow-up inspections, with **School resource count (requirement 2)**
and **School inspection analytics (requirement 5)** as the two chosen additional
requirements.

## Functionality

- **Inspection:** Search for an accessible school assigned to the inspection
  program, choose the visit date, and complete a routine or follow-up form.
  Follow-up is suggested when the previous completed visit is within six calendar
  months of the selected visit date. Routine remains available. Older history or
  no previous inspection means Routine. Recent-visit warnings help prevent
  duplicate registration without blocking a separate visit.
- **Review and report:** Check answers before submission, compare with previous
  inspection answers and linked annual resource data, and review highlighted
  changes. Record comments, agreed improvements and head teacher approval.
- **Resource count:** Enter or update annual counts by resource and category,
  compare with earlier recorded values, and view comparison and trend charts.
  Large increases and decreases are highlighted with percentages. The feature is
  available separately and as a step in the inspection flow.
- **Inspection analytics:** Review the current condition score, facility ratings
  and key findings, progress over time, and comparisons with other inspected
  schools in the same district when data is available.
- **Previous inspections and improvement tracking:** Browse completed visits and
  their answers, comments and saved reports. During a follow-up, confirm completed
  improvements or carry unfinished improvements into the new plan. Explicit links
  between reports show how often an improvement has been carried forward. This
  small extension is our proposed **Surprise feature**.

## Implementation

The React app uses DHIS2 App Runtime for authenticated Web API requests. Inspection
answers and comments are saved as completed Tracker events on the selected school,
using the chosen visit date as `occurredAt`. Report details, inspection type,
agreed improvements and approval are stored in DHIS2 Data Store, linked by event
ID. Annual resource counts use the aggregate data API and the configured yearly
dataset, separately from Tracker events.

Pages connect feature components and hooks; API modules handle requests, while
utility functions handle validation, sorting and comparisons. Resource categories
come from DHIS2 metadata. The interface uses DHIS2 components, icons and design
tokens. Highcharts renders the graphs, and user-facing strings use `i18n.t()`.

## Libraries and tools

| Library / tool                                         | Purpose                                                              |
| ------------------------------------------------------ | -------------------------------------------------------------------- |
| React 18 and React DOM                                 | Components and rendering                                             |
| `@dhis2/ui`                                            | UI components, icons and design tokens                               |
| `@dhis2/app-runtime`                                   | Authenticated queries and mutations                                  |
| `@dhis2/d2-i18n`                                       | Translatable interface text, provided through the DHIS2 dependencies |
| React Router                                           | Navigation using `HashRouter`                                        |
| Highcharts and `highcharts-react-official`             | Charts and React integration                                         |
| DHIS2 App Platform / `@dhis2/cli-app-scripts` and Vite | Development server, builds and test tooling                          |
| Jest, ESLint and Prettier                              | Logic tests, code checks and formatting                              |

## Assumptions and limitations

- Comparison thresholds and the overall condition score are project assumptions,
  not official Ministry standards. Unusual changes may be correct; warnings ask
  the inspector to check them.
- Historical data is incomplete. Comparisons show recorded years and missing
  values, and graphs require sufficient comparable data. A first inspection has
  no progress graph. Only explicitly linked inspection questions can be compared
  with annual resource fields.
- School scope follows the configured user organisation units and assignments.
  Inspection and resource dataset assignments are separate. Program, dataset and
  resource IDs are configured for the supplied instance; adding resources or
  moving to another instance requires configuration changes.
- Local, labelled examples demonstrate a first inspection and resource changes.
  They are separate from real school records and cannot submit data to DHIS2.
- **No complete offline workflow or persistent Drafts feature is implemented.**
  In-progress navigation state is not a server-saved draft and should not be
  relied on after closing the browser or logging out. Offline work was not one of
  our two chosen additional requirements; neither were visit planning or resource
  transfer requests.
- Head teacher approval records a name, confirmation and date; it is not a
  separate head teacher login or digital signature. Previous reports are read-only.
- Tracker events, report details and resource counts are saved in separate
  requests. Partial saving is possible; the interface reports the problem and
  supports retrying the remaining save without creating another inspection event.

## Run locally

The app is in `school-inspection/`. Use npm and the committed lockfile:

```sh
cd school-inspection
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000) and connect to the supplied DHIS2
instance. The account needs access to the relevant schools, program, dataset and
Data Store records.

Use `npm test` for tests, `npm run lint` for code and formatting checks, and
`npm run build` to produce the deployable app bundle. See the
[app README](school-inspection/README.md) for more development details.
