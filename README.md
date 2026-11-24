# School Inspection for Edutopia

A DHIS2 web application for school inspections. The app supports
routine and follow-up inspections, with **School resource count (requirement 2)**
and **School inspection analytics (requirement 5)** as the two chosen additional
requirements.

## What the app does

- **Inspection:** Find a school you have access to, choose the visit date, and
  fill in a routine or follow-up form. Follow-up is suggested if the last completed
  inspection was within six months of the chosen visit date. Routine can still be
  selected. If the last inspection is older than six months, or there is no earlier inspection,
  only Routine is available. A warning appears if the school was recently inspected to avoid double registration,
  but does not lock the user out of submitting a new inspection.
- **Review and report:** Check answers before sending them. Compare them with
  earlier inspections and matching annual resource data. Review marked changes,
  add comments and improvements, and record the head teacher's approval.
- **Resource count:** Enter or update yearly resource counts. Compare new numbers
  with earlier counts in tables and graphs. Large changes are shown as percentages.
  Counts can be entered during an inspection or from the Resource count page.
  The inspection skips the count step if any resource counts are already saved
  for the visit year. The step is shown only when no counts are recorded for that
  year; entering counts remains optional. Saved counts can still be updated on
  the separate Resource count page.
- **Inspection graphs in review:** See condition scores, facility ratings and key findings.
  Graphs show changes over time and comparisons with other schools in the same
  district when data is available.
- **Previous inspections and improvement tracking:** View earlier visits, answers,
  comments and reports. In a follow-up, mark improvements as done or keep unfinished
  improvements for the next visit. Links between reports let the app show how many
  times an improvement has been kept for another visit. This is what we consider our
  **Surprise feature**.

## How it works

The app is built with React. It uses DHIS2 App Runtime to read and save data with
the logged-in user's access rights. Inspection answers and comments are saved as
completed Tracker events for the selected school. The visit date is saved as
`occurredAt`. Report details, inspection type, improvements and approval are saved
in DHIS2 Data Store, using the inspection's event ID to connect them. Yearly
resource counts are saved separately through the aggregate data API.

The code is split into pages, components, hooks, API calls and helper functions.
Helper functions check values, sort data and compare answers. Resource categories
are read from DHIS2. The app uses DHIS2 components, icons and colours. Highcharts
shows the graphs, and `i18n.t()` makes interface text ready for translation.

## Libraries and tools

| Library / tool                                         | Purpose                                               |
| ------------------------------------------------------ | ----------------------------------------------------- |
| React 18 and React DOM                                 | Build and display the interface                       |
| `@dhis2/ui`                                            | Buttons, fields, icons, colours and spacing           |
| `@dhis2/app-runtime`                                   | Read and save data using the logged-in account        |
| `@dhis2/d2-i18n`                                       | Text translation; included through the DHIS2 packages |
| React Router                                           | Move between pages using `HashRouter`                 |
| Highcharts and `highcharts-react-official`             | Display graphs in React                               |
| DHIS2 App Platform / `@dhis2/cli-app-scripts` and Vite | Run, build and test the app                           |
| Jest, ESLint and Prettier                              | Test the logic, check code and format files           |

## Assumptions and limitations

- We decided how large changes are identified and how condition scores are calculated.
  We also chose the 7-day limit for warning users about recent inspections.
  These are our own design choices, not official standards. A large change does not always mean
  something is wrong, so the app simply asks users to double-check the data.
- Some schools have missing or old data. Tables show the year of each recorded
  value. Graphs need enough data to compare. A school's first inspection has no
  progress graph. Annual resource data is only shown for matching questions.
- School lists depend on the user's access and the schools assigned to the
  inspection program or resource dataset. The IDs in the code are set up for the course DHIS2 server.
- Labelled local examples on the Resource count page show resource changes.
  They are separate from real school data and cannot save anything to DHIS2.
- **The app does not support a full offline workflow or saved drafts.** Answers
  are kept while moving through the inspection, but are not saved as a draft on
  the server. Do not rely on them being available after closing the browser or
  logging out. Offline work, visit planning and resource transfers were not our
  chosen additional requirements.
- Head teacher approval saves a name, a ticked confirmation and a date. It does
  not use a separate head teacher login or digital signature. Earlier reports can
  be viewed but cannot be edited.
- Inspection answers, reports and resource counts are saved in separate requests.
  One part may be saved while another fails. The app explains this and lets the
  user retry the remaining save without creating another inspection event.

## Run locally

Download or clone this repository. Make sure Node.js and npm are installed.
Open a terminal in the repository folder, then follow the steps below.

Keep two terminals running. From the repository root, start the app in the first:

```sh
cd school-inspection
npm ci
npm start
```

In a second terminal, start the portal that connects to the course DHIS2 server:

```sh
npx dhis-portal --target=https://research.im.dhis2.org/in5320g04
```

Open [localhost:3000](http://localhost:3000). On the sign-in screen, enter:

- **Server:** `http://localhost:9999`
- **Username:** `in5320`
- **Password:** `Dhis2.org4`

The app runs on port 3000. The portal on port 9999 connects it to DHIS2.
Keep both terminals running while using the app. The account must have access to
the schools, program, dataset and Data Store records used by the app.

### Other commands

Run these from the `school-inspection` folder:

| Command          | What it does                                                                                               |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm install`    | Install packages, including any added after pulling changes or switching branches.                         |
| `npm test`       | Run the tests in `src/tests/`.                                                                             |
| `npm run lint`   | Check the code and formatting.                                                                             |
| `npm run build`  | Create the app package in `build/bundle/` for installation in DHIS2.                                       |
| `npm run deploy` | Install the built app on a DHIS2 server. Run the build first. The account needs permission to manage apps. |

## Code structure

We use Tiwana's ideas about modularity (2013, Chapter 5). Each part has a clear
job. We split code when this makes it easier to understand or change.
All paths below are inside `school-inspection/`.

- `src/pages/` connects each page to its data and components.
- `src/components/` contains the parts shown on screen, such as forms and tables.
- `src/api/` contains calls that read and save DHIS2 data.
- `src/hooks/` handles loading, saving and state. For example,
  `useInspectionSubmission` saves the inspection, report and counts, and handles retries.
- `src/utils/` contains helpers for checking, sorting and comparing data.
  Resource count helpers are grouped in `src/utils/resourceCount/`.
- `src/tests/` contains tests for the app's logic.
- The Resource count page has local examples. These cannot save data to DHIS2.

Both resource count views use the latest available earlier year for each resource.
The year is shown with the count. Missing categories stay empty; counts from
different years are not combined.

The app was created with [DHIS2 App Platform](https://github.com/dhis2/app-platform).
