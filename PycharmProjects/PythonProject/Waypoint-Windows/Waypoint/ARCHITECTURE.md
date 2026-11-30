# Waypoint architecture

## Stack

Waypoint uses standard-library Python for its local HTTP service and SQLite for storage. The browser app is plain HTML, CSS and JavaScript modules without a package manager or build step. Python is the only runtime to install. A modern browser supplies the UI engine. SQLite is part of Python, and there are no runtime accounts, cloud services, external fonts or API fees.

The service binds to IPv4 loopback. Requests carry a workspace revision. Writes acquire a database transaction and check that revision before committing, so a stale tab cannot overwrite a newer save. The service checks request origin, payload size and basic schema. The browser validates record fields and domain rules before writing. Checkpoints are committed in the same transaction as the updated workspace.

## Data model

The SQLite database stores a versioned JSON workspace and checkpoint history. Stable string IDs link collections and support portable data exports.

| Area | Collections and relationships |
| ---- | ----------------------------- |
| Academics | Topics belong to a Cambridge subject and syllabus group and retain dated mastery changes. Study sessions and mistakes reference topics. Assessments belong to a subject and hold earned and available marks. |
| Engineering | Projects group work records. Work records may depend on other work record IDs. The dependency graph is acyclic. |
| Admissions | Admissions records hold kind, institution, progress, date and certainty, cost and currency, eligibility, documents, contact and source. |
| Planner | Tasks can have scheduled dates and deadlines. Weekly rules have date bounds, weekdays and per-occurrence exceptions. Goals and weekly reviews have their own records. |
| Knowledge | Notes store title, folder, tags and Markdown as text. |
| Analytics | Views derive data from recorded topic mastery, practice evidence, session minutes, resolved mistakes, engineering completion and admissions dates. |

## Source tree

- **server.py** provides the HTTP API, launcher and SQLite persistence.
- **public/data.mjs** defines the Cambridge catalog, workspace defaults and fictional sample generator.
- **public/model.mjs** owns validation, recurrence, revision scheduling, dependencies and analytics calculations.
- **public/formats.mjs** owns CSV, JSON, Markdown and iCalendar formats.
- **public/ui.mjs** renders accessible UI controls, data tables and note previews.
- **public/views.mjs** renders the modules.
- **public/app.mjs** handles navigation, dialogs, persistence and user actions.
- **public/style.css** supplies responsive layouts and dark and light themes.
- **tests/** contains model, format, storage, HTTP and optional browser-level checks.

The workspace schema uses version 1. A workspace with an unsupported version is rejected before restore. For a future schema revision, keep version-specific migration at the load and backup boundaries. Keep a verified backup before updating application code.
