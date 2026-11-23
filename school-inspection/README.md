For the app's functionality, implementation, libraries and known limitations, see
the [repository README](../README.md).

This project was bootstrapped with [DHIS2 Application Platform](https://github.com/dhis2/app-platform).

## Available Scripts

In the project directory, first install the packages (again after every `git pull`):

### `npm install`

Installs all packages listed in `package.json`, for example `highcharts`.

Then you can run:

### `npm start`

Runs the app in the development mode.<br />
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.<br />
You will also see any lint errors in the console.

### `npm test`

Launches the test runner and runs all available tests found in `/src`.<br />

See the section about [running tests](https://platform.dhis2.nu/#/scripts/test) for more information.

### `npm run build`

Builds the app for production to the `build` folder.<br />
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.<br />
A deployable `.zip` file can be found in `build/bundle`!

See the section about [building](https://platform.dhis2.nu/#/scripts/build) for more information.

### `npm run deploy`

Deploys the built app in the `build` folder to a running DHIS2 instance.<br />
This command will prompt you to enter a server URL as well as the username and password of a DHIS2 user with the App Management authority.<br/>
You must run `npm run build` before running `npm run deploy`.<br />

See the section about [deploying](https://platform.dhis2.nu/#/scripts/deploy) for more information.

## Learn More

You can learn more about the platform in the [DHIS2 Application Platform Documentation](https://platform.dhis2.nu/).

You can learn more about the runtime in the [DHIS2 Application Runtime Documentation](https://runtime.dhis2.nu/).

To learn React, check out the [React documentation](https://reactjs.org/).

## Code structure and module boundaries

The app follows the separation discussed by Tiwana (2013, Chapter 5, sections
5.3, 5.4.1 and 5.7): modules have clear responsibilities, but extra boundaries
are only useful when they make the code easier to understand or change.

- `src/api/` defines DHIS2 queries and persistence operations. The existing
  authenticated App Runtime remains the connection to DHIS2.
- `src/utils/` adapts data and applies rules without React state.
  `src/utils/resourceCount/` groups resource count preparation, comparisons,
  history, chart helpers and saving. Comparisons share `compareResourceCounts`;
  category metadata shares `getResourceCombosFromElements`.
  Resource count tests are grouped in `src/tests/utils/resourceCount/`.
- `src/hooks/` coordinates state and side effects. `useInspectionSubmission`
  owns event/report/resource saving and retry state; its button handles rendering
  and error focus.
- `src/pages/` connects routes, data and feature components. Resource Count's
  read-only overview and per-resource inputs live in `src/components/resourceCount/`.
  Form values and subject selection stay in the form so validation and navigation
  can still open the correct field without losing input.
- Local inspection demonstrations remain isolated in `src/demo/inspectionSetup/`.
  The active resource examples are also preserved. An unused earlier resource
  preview fixture has been removed.

The inspection resource step and standalone registration intentionally retain
separate baseline policies: the step uses a shared earlier year, while standalone
registration finds the earlier year per resource. Combining these just to reduce
file count would change behavior. Routes, API payloads, thresholds and save order
are preserved; no general-purpose controller or global state layer is added.
