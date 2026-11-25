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
  year, but this step in the inspection flow is optional. Saved counts can still be updated on
  the separate Resource count page.
  - **Note for testing:** Bethel LBS currently has no resource counts registered for 2026, so the optional Resource count step appears during an inspection. We kindly ask testers not to save resource counts for this school before our oral presentation. Feel free to explore Bethel LBS to see how this workflow works, but please skip the Resource count step when continuing the inspection.
- **Inspection graphs in review:** See condition scores, facility ratings and key findings.
  Graphs show changes over time and comparisons with other schools in the same
  district when data is available.
- **Previous inspections and improvement tracking:** Helps inspectors track improvements across multiple school inspections, so important actions are not forgotten between visits. Inspectors can view previous visits, answers, comments, and reports. During follow-up inspections, they can mark improvements as completed or carry unfinished ones forward to the next visit. The app also keeps track of how many times an improvement has been carried forward, making it easier to see which issues still need attention. This small extension is what we consider our
**Surprise feature**.

## How it works

The app is built with React. It uses DHIS2 App Runtime to read and save data with
the logged-in user's access rights. Inspection answers and comments are saved as
completed Tracker events for the selected school. The visit date is saved as
`occurredAt`. Report details, inspection type, improvements and approval are saved
in DHIS2 Data Store, using the inspection's event ID to connect them. Yearly resource counts
use the existing EMIS dataset in DHIS2 and are saved through the aggregate data API.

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
| `dhis-portal`                            | Connect the local app to the course DHIS2 server during development |

## AI-assisted development

We used AI coding assistants such as Codex/Claude/Copilot with the `dhis2-apps` skill
to help with implementation, refactoring and testing. The skill provides DHIS2-specific guidance
to the coding assistant. It is not part of the running application.

## Assumptions
We chose the warning limits and score calculations below. These are our
own design choices and estimates, not official standards. A large change does not always
mean something is wrong, so the app asks users to double-check their answers.

- **Recent inspections**
  - A warning appears if another inspection was recorded on the same visit
    date or within the previous 7 days.
  - The warning helps prevent duplicate registrations. It does not block
    a new inspection.

- **Changes in inspection answers**
  - Numbers are highlighted when they change by at least 50% and at least
    2 units, or drop from a positive number to 0.
  - Changes between Yes and No are highlighted in both directions.
  - Condition ratings are highlighted when they change by at least
    two levels.
  - Missing previous answers do not trigger change warnings.

- **Changes in resource counts**
  - A decrease of 20% or more, or an increase of 50% or more, is marked
    as a large change.
  - An increase from 0 is also highlighted, but no percentage is calculated.
  - Missing earlier counts are not treated as 0 or as a data error.

- **Overall condition score**
  - The score uses the condition ratings for toilets, clean water,
    handwashing facilities, electricity, computer lab, library and playground.
  - Ratings use a scale from 1 (Not good) to 4 (Very good).
    An unavailable facility, or a recorded count of 0, receives 0.
  - The average score is divided by 4, multiplied by 100 and rounded
    to a whole number.
  - Unrecorded ratings are excluded. If no scores are available,
    no overall score is shown.

- **Comparison threshold**
  - The analytics use 75 out of 100 as a comparison threshold, and checks whether
    the score is 75 or higher, or below 75. This corresponds to an average rating of **Good**.
  - This is a reference chosen by our group, not an official school standard.

## Limitations and other information

- Some schools have missing or old data. Tables show the year of each recorded
  value. Graphs need enough data to compare. A school's first inspection has no
  progress graph. Annual resource data is only shown for matching questions.
- School lists depend on the user's access and the schools assigned to the
  inspection program or resource dataset. The IDs in the code are set up for the course DHIS2 server.
- Labelled local examples on the Resource count page show resource changes.
  They are separate from real school data and cannot save anything to DHIS2.
- **The app does not support a full offline workflow or saved drafts.** Answers
  are kept while moving through the inspection, but are not saved as a draft on
  the server. 
- In our app, the head teacher enters their name and ticks a box to approve the report.
  The name is saved with the approval date, but it is not checked against a DHIS2 user account.
  Earlier reports can be viewed but cannot be edited.
- Inspection answers, agreed improvements, approval details and resource counts are saved in separate requests.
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
Keep both terminals running while using the app. 

### Other commands

Run these from the `school-inspection` folder:

| Command          | What it does                                                                                               |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm install`    | Install packages                                                                                           |
| `npm test`       | Run the tests in `src/tests/`                                                                              |
| `npm run lint`   | Check the code and formatting                                                                              |


## Code structure

Following Tiwana’s (2013, Chapter 5) ideas of modularity and app microarchitecture, we organized our code into smaller parts with clear responsibilities. This makes the application easier to understand, test, maintain and update. All paths below are inside `school-inspection/`.

- `src/pages/` connects each page to its data and components.
- `src/components/` contains the parts shown on screen, such as forms and tables.
- `src/api/` contains calls that read and save DHIS2 data.
- `src/hooks/` handles loading, saving and state. For example,
  `useInspectionSubmission` saves the inspection, report and counts, and handles retries.
- `src/utils/` contains helpers for checking, sorting and comparing data.
- `src/tests/` contains tests for date rules, school sorting, answer comparisons, resource counts,
  improvement tracking, and API handling. It also tests loading messages, scrolling, and preventing duplicate submissions.
  API responses are simulated, so the tests do not send data to DHIS2.

The app was created with [DHIS2 App Platform](https://github.com/dhis2/app-platform).
