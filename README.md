## How to run

The app is in the `school-inspection` folder. It uses **npm** (there is a `package-lock.json`), so please do not mix in `yarn`.

1. Go to the app folder:
   ```
   cd school-inspection
   ```
2. Install the packages. **Run this every time after `git pull` or after switching branch**, since new packages (for example `highcharts`) may have been added:
   ```
   npm install
   ```
3. Start the app:
   ```
   npm start
   ```
4. Open [http://localhost:3000](http://localhost:3000) and log in to the DHIS2 instance.

Run the tests with `npm test`.

**Error "Failed to resolve import ..."?** A package is missing in your `node_modules`. Run `npm install` in `school-inspection`, then stop the app (Ctrl+C) and run `npm start` again.

## UI Development Resources

Useful resources for developing a consistent UI that follows DHIS2 design guidelines:

- [DHIS2 UI Components](https://developers.dhis2.org/docs/ui/webcomponents) – Documentation and examples of available UI components.
- [DHIS2 Design System](https://developers.dhis2.org/design-system/) – Design principles, patterns, colors, typography, and guidelines.
- [Roboto Typeface](https://fonts.google.com/specimen/Roboto) – All DHIS2 applications should use the open-source Roboto typeface, according to the DHIS2 Design System.

## Your group must set up its own git repository. The final app should be deployable to run as an internal app in DHIS2, but you do not need to actually deploy it (and do not submit it to the DHIS2 App Hub).

In your git repository, you should include a short readme file outlining:
Your app's functionality
How this is implemented (just a brief explanation)
Any missing functionality (as per the minimum requirements), and things that do not work as you intended
Submit a link to your git repository in Devilry before the **25th of November 23.59.** This is a compulsory group submission in the course. Don't miss the deadline!
**The submission must be made as a 'group delivery' in Devilry. Make sure to include all group members!**
