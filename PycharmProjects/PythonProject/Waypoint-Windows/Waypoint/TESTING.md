# Waypoint testing

From the application folder run the following commands.

    py -3 -m unittest discover -s tests -v
    node --test tests/model.test.mjs

The Python suite uses temporary SQLite databases and loopback HTTP. It covers persistent state, concurrent updates, stale revisions, checkpoint retention, restoration, static file serving, malformed requests and origin restrictions.

The JavaScript suite checks Cambridge catalog coverage and course routes, date and score validation, 45-minute defaults, weighted accuracy, weekend scheduling, forward recurrence conflicts, individual occurrences, milestone prerequisites, spaced review, attention criteria, mastery history, import atomicity, encoding, file round trips and page rendering. The test runtime needs Node 22 or later. Node is optional for everyday use.

## Browser smoke test

    node tests/browser-smoke.mjs

The test runs a separate Waypoint process with a temporary database and an isolated headless Microsoft Edge or Chrome profile. It exercises the interface and restarts the server to verify persistence. To override the browser executable, set **WAYPOINT_BROWSER**. Set **WAYPOINT_PYTHON** to the Python executable if the **python** command is unavailable. Optionally set **WAYPOINT_SCREENSHOTS** to a writable folder for screenshots.

A production data directory is created by the launcher when you begin using the app. The tests use fictional values and isolated storage.

## Release verification

Verified on Windows with Python 3.13, Node 24 and Microsoft Edge. The release passed 6 Python tests, 15 JavaScript tests and the Edge smoke flow. The browser checks included desktop and narrow layouts, admissions CSV import, iCalendar download, JSON restoration and persistence after restarting the local server. The iCalendar files were verified locally. Import into a live Google Calendar account was outside the test run.
