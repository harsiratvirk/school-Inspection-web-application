For what the app does, how it works, the libraries it uses and its limitations, see
the [repository README](../README.md).

This project was created with [DHIS2 Application Platform](https://github.com/dhis2/app-platform).

## Commands

Run these commands from the `school-inspection` folder. Install packages after
pulling changes or switching branches:

### `npm install`

Installs all packages listed in `package.json`, for example `highcharts`.

Then you can run:

### `npm start`

Starts the app for local development.
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

Also run this in a second terminal to connect to the course DHIS2 server:

```sh
npx dhis-portal --target=https://research.im.dhis2.org/in5320g04
```

Keep both terminals running. In the app's sign-in screen, use
`http://localhost:9999` as the server, `in5320` as the username, and `Dhis2.org4`
as the password. See the [local setup instructions](../README.md#run-locally).

The page reloads when you edit the code.

### `npm test`

Runs the tests in `src/tests/`.

See the section about [running tests](https://platform.dhis2.nu/#/scripts/test) for more information.

### `npm run build`

Builds the app in the `build` folder. The `.zip` file in `build/bundle` can be
installed in DHIS2.

See the section about [building](https://platform.dhis2.nu/#/scripts/build) for more information.

### `npm run deploy`

Installs the built app on a DHIS2 server. You will be asked for the server address,
username and password. The account needs permission to manage apps.
Run `npm run build` first.

See the section about [deploying](https://platform.dhis2.nu/#/scripts/deploy) for more information.

## Learn More

You can learn more about the platform in the [DHIS2 Application Platform Documentation](https://platform.dhis2.nu/).

You can learn more about the runtime in the [DHIS2 Application Runtime Documentation](https://runtime.dhis2.nu/).

To learn React, check out the [React documentation](https://reactjs.org/).

## Code structure

We use Tiwana's ideas about modularity (2013, Chapter 5, sections 5.3, 5.4.1 and
5.7). Each part of the code has a clear job. We only split code into more parts
when this makes it easier to understand or change.

- `src/api/` reads and saves DHIS2 data through App Runtime.
- `src/utils/` contains helpers for preparing data, checking values and comparing
  results. Resource count helpers are grouped in `src/utils/resourceCount/`.
  They share comparison and category helpers instead of repeating the same code.
  Their tests are in `src/tests/utils/resourceCount/`.
- `src/hooks/` handles data loading, saving and state. For example,
  `useInspectionSubmission` saves the inspection, report and resource counts, and
  handles retries. The submit button displays the result and any errors.
- `src/pages/` connects the pages to their data and components. Resource count
  tables, graphs and input fields are in `src/components/resourceCount/`.
  Values stay in the form when the user moves between resources.
- `src/demo/inspectionSetup/` contains the local inspection demo. The resource
  count page also has labelled local examples. These cannot save data to DHIS2.

The two resource count views use earlier years differently. The inspection step
uses one shared earlier year. The separate Resource count page finds the latest
earlier year for each resource. We keep these rules separate because combining
them would change the results.
