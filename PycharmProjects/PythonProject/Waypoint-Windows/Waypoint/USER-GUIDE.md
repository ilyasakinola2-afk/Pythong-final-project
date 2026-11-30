# Waypoint user guide

## Overview

Use **Today’s priorities** to see your plan, **Revision due** to check your review queue, and **Upcoming deadlines** for admissions dates. **Search** or Ctrl+K searches across tasks, topics, projects, admissions and notes. The app reads time and dates from the browser and uses a Monday-start week.

## Academics

Choose your school’s 9709 route in **Settings & data**. Mechanics uses papers 1, 3, 4 and 5. Statistics uses papers 1, 3, 5 and 6. **Browse all papers** also includes the AS-only Paper 2 and both A Level options. Further Mathematics includes all four A Level papers. Physics includes AS and A Level theory and practical skills.

- **Topics** tracks first-pass completion separately from mastery. Select **Edit** to change either and record evidence. Use the syllabus code and group to distinguish similarly named topics.
- **Mastery** moves from Unseen through Learning, Guided practice and Independent to Retained. Use Independent when you can solve an unfamiliar item and explain the method. Use Retained after you repeat that performance later.
- **Review** starts at a one-day interval. At a due review you can increase it to 3, 7, 14, 30 or 60 days. A difficult review can reset the interval to one day. Revisions update the review date. Use the mastery field to record a change in ability.
- **Study log** defaults to 45 minutes. If you add question counts, enter attempts and correct answers together. Record timed papers in **Assessments** with the session or variant in the title, component in the paper field and raw marks.
- **Mistakes** tracks the topic, cause, number of occurrences, corrective action, retest date and evidence. Use Retesting while checking the correction and Resolved after a successful retest.
- **Needs attention** lists due reviews, open or retesting weaknesses, and topics with fewer than 70% correct across at least five questions in the past 30 days.

## Engineering

Use a project for a brief, success criteria, date and repository or project URL. Add engineering records for Python, C++, Arduino, Robotics or general Engineering. Each work record has a type, including Objective, Exercise, Milestone, Dev log, Documentation, Experiment, Bug and Test result. Link records to a project and filter by type, track or project.

Choose prerequisites on a work record. A record displays outstanding prerequisites and can be marked Done once those are Done. On completion, the date defaults to today and can be edited. If a closed item depends on a prerequisite, reopen the dependent item first before reopening its prerequisite. Keep experimental results, test criteria and repository links on the record or in a linked note by naming the project in the note.

## Admissions

- Add **University** records to shortlist programs. Use **Scholarship** for funding with eligibility, source URL, documents, cost and currency. **Document** entries can track independent requirements.
- For a teacher recommendation, use **Recommendation**, fill in the teacher or contact and a follow-up date, and change status to **Requested** once you have sent the request yourself.
- Use **Portfolio**, **SAT** and **IELTS** entries for targets and progress. Record a prep target in **Eligibility or test target**, a score or band in **Latest result or award**, and next practice steps in **Notes**. Add practice blocks in the planner.
- Use **Confirmed** when the relevant institution or provider has published the date. The import default is **Estimated**. The **Deadlines** view includes active dated records and sorts them by date.
- Choose **Export confirmed dates** to download an iCalendar file. **Export including estimates** adds estimated dates with an [Estimated] title prefix and tentative calendar status. Admissions dates export as all-day events.
- To add the file to Google Calendar, open Calendar on a computer, use **Settings → Import & export**, select the .ics file and choose your target calendar. This is a one-time import. Use the [Google Calendar import instructions](https://support.google.com/calendar/answer/37118?hl=en) for details.

## Planner

- Use **Day** for flexible tasks and timed blocks. Set a task to High to highlight it under **Daily priorities**. Leave its scheduled date blank to keep it in **Task inbox**. A task can have a separate deadline.
- Open a task to change its date, time or duration. **Week** shows the weekly timetable and can export the displayed week as an .ics file. Timed items use wall-clock time in the importing calendar. Check timed imports if the calendar uses a different time zone.
- Use **Recurring** to set weekdays, duration and an optional end date. In **Day**, an occurrence has its own completion toggle. **Options** can skip a date, move a single occurrence, or edit the series. A moved occurrence becomes a one-off task.
- Choose **Academic study** for academic study sessions. Plans cannot exceed 135 minutes of that category on either Saturday or Sunday. Completed planned blocks still count toward the day's scheduled allocation. Record past activity accurately in the study log.
- Use **Goals & review** for goals and weekly reviews. Schedule recovery, rest, hobbies and personal commitments using the relevant activities.

## Knowledge

Search the note title, folder, tags and content. Select a folder to narrow the results. Folder labels may contain slashes, such as **Engineering/Research**. Enter a new folder name while editing a note to create it. The note preview supports headings, simple lists, bold and code. Markdown source is saved in full.

Use **Insert template** in a note to add a concept, derivation, worked example, snippet, mistake, experiment or scholarship layout. Download individual notes as Markdown. Import several Markdown files together, or import one notes CSV or JSON file at a time. Waypoint’s Markdown export stores note metadata in an HTML comment so round-tripping preserves the title, folder, tags and ID.

## Analytics

Compare current mastery across subjects and review question accuracy, weakness resolution, milestone completion and upcoming deadlines. Accuracy is total correct divided by total attempted. A dash means there is no recorded question denominator. Minutes show learning activity. Use the 12-, 26- or 52-week history to see learning activity and dated changes in mastery for your active syllabus.

## Imports and exports

For existing data in a spreadsheet, copy it into the relevant template or export that tab as UTF-8 comma-separated CSV. Waypoint also accepts a JSON array of records or a matching collection export. **Settings & data** lists each collection and provides its template. See **templates/README.md** for the schema, common admissions fields and reference order.

Always review the preview before choosing **Apply import**. Matching IDs update rows. Rows without IDs are added as new records. Worksheet files such as .xlsx must be exported to CSV first. Use JSON for exact interchange if you have blank fields to preserve or clear. See **BACKUP.md** for a full workspace copy.

If you have a verified syllabus file and want it to take the place of the included catalog, choose **Replace the entire topic catalog** in the academic topics import. Preserve any IDs already referenced by study sessions or mistakes. The preview validates those links before you can apply the replacement.
