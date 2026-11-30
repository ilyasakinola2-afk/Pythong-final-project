import {activities, mastery, noteFolders, subjectName, subjects, tracks} from "./data.mjs";
import {accuracy, activeTopics, admissionDeadlines, admissionKinds, attention, dayIndex, dayTasks, days,
  engineeringKinds, outstandingDeps, plannedMinutes, recentWeeks, shift, weekStart, WEEKEND_LIMIT} from "./model.mjs";
import {importTypes} from "./formats.mjs";
import {action, add, anchor, attr, bar, brief, chip, dateText, edit, empty, esc, go, icon, intro, line,
  longDate, minutesText, panel, previewMarkdown, search, select, table, tabs, tagList} from "./ui.mjs";

export const pages = [
  ["overview", "Overview", "compass"], ["planner", "Planner", "calendar"], ["academics", "Academics", "book"],
  ["engineering", "Engineering", "code"], ["admissions", "Admissions", "cap"], ["notes", "Knowledge", "note"],
  ["analytics", "Analytics", "chart"], ["data", "Settings & data", "database"]
];

const filtered = (rows, query, values = r => Object.values(r).filter(v => typeof v === "string")) => {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(r => {
    const text = values(r).join(" ").toLowerCase();
    return tokens.every(token => text.includes(token));
  });
};
const all = (label, values) => [["", label], ...values];
const byDate = (a, b) => (b.date || "").localeCompare(a.date || "");
const statusChip = s => chip(s, ["Done", "Resolved", "Confirmed"].includes(s) ? "mint" : ["In progress", "Retesting", "Estimated", "Requested"].includes(s) ? "gold" : "neutral");
const idAttrs = id => 'data-id="' + attr(id) + '"';
const taskAttrs = t => idAttrs(t.id) + ' data-date="' + attr(t.date) + '"' + (t.ruleId ? ' data-rule="1"' : "");
const recordTitle = (d, type, id) => d[type].find(r => r.id === id)?.title || "";
const pct = n => n === null ? "—" : n + "%";
const levelInfo = key => mastery.find(m => m[0] === key);
const level = key => chip(levelInfo(key)[1], {learning: "gold", guided: "lavender", independent: "blue", retained: "mint"}[key]);

function taskRow(t, compact = false) {
  const meta = tagList(esc(t.category), t.minutes ? minutesText(t.minutes) : "", t.ruleId ? "Repeats" : "",
    t.deadline ? "Due " + dateText(t.deadline) : "");
  const done = '<button type="button" class="tick' + (t.done ? " checked" : "") + '" data-action="task-toggle" ' +
    taskAttrs(t) + ' aria-label="' + attr((t.done ? "Reopen " : "Complete ") + t.title) + '" aria-pressed="' + t.done + '">' +
    (t.done ? icon("check", 15) : "") + '</button>';
  const controls = t.ruleId ? action("Options", "occurrence", taskAttrs(t), "button small") : edit("tasks", t.id);
  return '<div class="' + (t.done ? "done" : "") + '">' +
    line(esc(t.title), meta, (t.priority === "High" && !compact ? chip("High", "gold") : "") +
      (t.time ? '<time class="row-time">' + esc(t.time) + '</time>' : "") + controls, done) + '</div>';
}

function stat(label, value, detail, symbol, color) {
  return '<section class="stat"><div class="stat-top"><span class="stat-icon ' + color + '">' + icon(symbol, 19) +
    '</span><span>' + esc(label) + '</span></div><strong>' + esc(value) + '</strong><p>' + esc(detail) + '</p></section>';
}

function weeklyBars(items, metric, display, labels, fallback, max = 0) {
  const limit = max || Math.max(1, ...items.map(metric));
  return '<div class="chart-bars" style="--columns:' + items.length + '">' + items.map((item, i) => {
    const n = metric(item);
    const ratio = n === null ? 0 : Math.max(n ? 4 : 0, (100 * n) / limit);
    return '<div class="chart-col"><span class="chart-value">' + esc(n === null ? fallback : display(n)) +
      '</span><div class="chart-track" aria-hidden="true"><span style="height:' + ratio +
      '%"></span></div><span class="chart-label">' + esc(labels(item, i)) + '</span></div>';
  }).join("") + '</div>';
}

function deadlineRow(r, day) {
  return line(esc(r.title), tagList(esc(r.institution || r.kind), dateText(r.deadline, true),
    r.deadline < day ? '<span class="warning">Past due</span>' : ""), statusChip(r.certainty) + edit("admissions", r.id));
}

function subjectProgress(data) {
  return subjects.map(subject => {
    const topics = activeTopics(data).filter(t => t.subject === subject.id);
    const retained = topics.filter(t => ["independent", "retained"].includes(t.mastery)).length;
    return '<div class="progress-item"><div><strong><span class="subject-dot ' + subject.color +
      '" aria-hidden="true"></span>' + esc(subject.name) + '</strong><span>' + retained + " / " + topics.length +
      '</span></div>' + bar(topics.length ? retained * 100 / topics.length : 0, subject.color) + '</div>';
  }).join("");
}

function overview(d, ctx) {
  const {today} = ctx;
  const tasks = dayTasks(d, today);
  const priorities = [...tasks].sort((a, b) => Number(a.done) - Number(b.done) ||
    Number(b.priority === "High") - Number(a.priority === "High"));
  const due = activeTopics(d).filter(t => t.due && t.due <= today).length;
  const deadlines = admissionDeadlines(d);
  const next = deadlines.filter(r => r.deadline >= today);
  const start = weekStart(today);
  const week = Array.from({length: 7}, (_, i) => {
    const date = shift(start, i);
    return {date, minutes: d.sessions.filter(s => s.date === date && date <= today).reduce((sum, s) => sum + s.minutes, 0)};
  });
  const firstRun = !d.tasks.length && !d.sessions.length && !d.projects.length && !d.notes.length && !ctx.demo;
  return '<header class="page-head overview-head"><div><div class="date-line">' + icon("calendar", 16) + esc(longDate(today)) +
    '</div><h1>Your workspace</h1></div><div class="head-actions">' +
    action("Log study", "edit", 'data-type="sessions"', "button", "book") + add("Add task", "tasks") + '</div></header>' +
    (firstRun ? '<section class="start-strip"><div><strong>Set up your workspace</strong><p>Choose your Mathematics papers, then add your first task or study session.</p></div><div class="controls">' +
      action("Explore fictional demo", "demo", "", "button") + go("Workspace settings", "data", "button quiet") + '</div></section>' : "") +
    '<div class="stats">' +
    stat("Today’s plan", tasks.filter(t => !t.done).length, tasks.length ? tasks.filter(t => t.done).length + " completed today" : "Tasks and scheduled activities", "calendar", "mint") +
    stat("Revision due", due, due ? "Topics ready for retrieval practice" : "No reviews due today", "target", "lavender") +
    stat("Next admissions deadline", next.length ? dateText(next[0].deadline) : "—", next.length ? next[0].certainty + " · " + next[0].title : "No upcoming dates recorded", "flag", "gold") +
    '</div><div class="dashboard-grid">' +
    panel("Today’s priorities", priorities.length ? '<div class="rows">' + priorities.slice(0, 5).map(t => taskRow(t, true)).join("") + '</div>' :
      empty("Your day is open", "Add a priority or a scheduled activity.", add("Add a task", "tasks")), go("Open planner", "planner", "button small quiet")) +
    panel("Academic mastery", '<div class="progress">' + subjectProgress(d) +
      '<p class="caption">Topics at Independent or Retained. ' + (d.settings.route === "all" ? "Includes all 9709 papers." : "Based on your selected papers.") + '</p></div>', go("View academics", "academics", "button small quiet")) +
    panel("Study this week", '<div class="chart-body">' + weeklyBars(week, x => x.minutes, n => n ? minutesText(n) : "0",
      x => brief(x.date), "—") + '<p class="caption">Minutes from study sessions you logged.</p></div>', go("View analytics", "analytics", "button small quiet")) +
    panel("Upcoming deadlines", next.length ? '<div class="rows">' + next.slice(0, 4).map(r => deadlineRow(r, today)).join("") +
      '</div>' : empty("No upcoming deadlines", "Add applications and scholarships as you research them."), go("View admissions", "admissions", "button small quiet")) +
    '</div>';
}

function planner(d, ctx) {
  const view = ctx.tab || "day";
  const day = ctx.date;
  const start = weekStart(day);
  const nav = '<div class="controls date-controls">' +
    action(view === "week" ? "Previous week" : "Previous day", "date-step", 'data-value="-1"', "button small") +
    '<input type="date" data-planner-date aria-label="Planner date" value="' + attr(day) + '">' +
    action("Today", "date-today", "", "button small") +
    action(view === "week" ? "Next week" : "Next day", "date-step", 'data-value="1"', "button small") + '</div>';
  const items = dayTasks(d, day);
  const focus = items.filter(t => t.priority === "High" && !t.done);
  const pending = d.tasks.filter(t => !t.done && t.date !== day && t.deadline && t.deadline <= day)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  let content;
  if (view === "week") {
    const week = Array.from({length: 7}, (_, i) => shift(start, i));
    content = panel(dateText(start) + " – " + dateText(week[6], true), '<div class="week-grid">' + week.map(date => {
      const items = dayTasks(d, date);
      const scheduled = plannedMinutes(d, date);
      return '<section class="week-day' + (date === ctx.today ? " is-today" : "") + '"><h3>' +
        action(dateText(date) + " · " + brief(date), "day-open", 'data-date="' + date + '"', "button quiet") +
        '</h3>' + ([0, 6].includes(dayIndex(date)) ? '<p class="caption">' + scheduled + " / " + WEEKEND_LIMIT + ' academic minutes</p>' : "") +
        (items.length ? items.map(t => '<div class="week-entry' + (t.done ? " completed" : "") + '"><span>' +
          esc(t.time || "Flexible") + '</span>' + (t.ruleId ? action(t.title, "occurrence", taskAttrs(t), "linklike") :
          edit("tasks", t.id, t.title, "linklike")) + '</div>').join("") : '<p class="caption">Open</p>') + '</section>';
    }).join("") + '</div>', action("Export week .ics", "planner-ics", "", "button small"));
  } else if (view === "routines") {
    content = panel("Recurring activities", d.rules.length ? '<div class="rows">' + d.rules.map(r => line(esc(r.title),
      tagList(esc(r.category), r.weekdays.map(n => days[n]).join(", "), r.time || "", minutesText(r.minutes),
        dateText(r.start) + (r.end ? " – " + dateText(r.end, true) : "")), edit("rules", r.id))).join("") + '</div>' :
      empty("No recurring activities", "Set a weekly timetable for study, training, hobbies or rest."), add("Add routine", "rules"));
  } else if (view === "review") {
    content = '<div class="grid-two">' + panel("Long-term goals", d.goals.length ? '<div class="rows">' + d.goals.map(g =>
      line(esc(g.title), tagList(esc(g.category), g.date ? dateText(g.date, true) : ""), statusChip(g.status) + edit("goals", g.id))).join("") +
      '</div>' : empty("No goals yet", "Give your next milestone a clear outcome."), add("Add goal", "goals")) +
      panel("Weekly reviews", d.reviews.length ? '<div class="rows">' + [...d.reviews].sort(byDate).map(r =>
        line(esc(longDate(r.date)), esc(r.next || r.wins || "Review"), edit("reviews", r.id))).join("") + '</div>' :
        empty("No reviews yet", "Record what worked, what got in the way and one adjustment."), add("Write review", "reviews")) + '</div>';
  } else {
    const budget = [0, 6].includes(dayIndex(day)) ? '<div class="budget"><strong>Weekend academic plan</strong><span>' +
      plannedMinutes(d, day) + ' / 135 min</span>' + bar(plannedMinutes(d, day) / 1.35) + '</div>' : "";
    const backlog = d.tasks.filter(t => !t.date && !t.done);
    content = '<div class="dashboard-grid">' +
      panel(longDate(day), budget + (items.length ? '<div class="rows">' + items.map(t => taskRow(t)).join("") +
        '</div>' : empty("No activities scheduled", "Add a timed block or a flexible task for this day.")),
      add("Schedule activity", "tasks", 'data-date="' + day + '"')) +
      '<div class="stack">' + panel("Daily priorities", focus.length ? '<div class="rows">' + focus.map(t => taskRow(t, true)).join("") +
        '</div>' : empty("No high-priority tasks", "Set priority to High to highlight an activity here.")) +
      panel("Due or overdue", pending.length ? '<div class="rows">' + pending.map(t => taskRow(t, true)).join("") +
        '</div>' : '<p class="inline-empty">No outstanding deadlines outside this day’s plan.</p>') + '</div></div>' +
      panel("Task inbox", backlog.length ? '<div class="rows">' + backlog.map(t => taskRow(t)).join("") + '</div>' :
        '<p class="inline-empty">Unscheduled tasks appear here.</p>', add("Add to inbox", "tasks", 'data-inbox="1"'));
  }
  return intro("Planner", "Schedule study, activities and commitments.", add("Add task", "tasks", 'data-date="' + day + '"')) +
    '<div class="toolbar">' + tabs([["day", "Day"], ["week", "Week"], ["routines", "Recurring"], ["review", "Goals & review"]], view) +
    (["day", "week"].includes(view) ? nav : "") + '</div>' + content;
}

function academics(d, ctx) {
  const view = ctx.tab || "topics";
  const subject = ctx.filters.subject || "";
  const topics = activeTopics(d);
  const scope = topics.filter(t => !subject || t.subject === subject);
  const scopeIds = new Set(scope.map(t => t.id));
  const topicLabel = id => esc(recordTitle(d, "topics", id));
  const rows = data => filtered(data, ctx.query);
  let body;
  if (view === "topics") {
    const group = ctx.filters.group || "";
    const groups = [...new Set(scope.map(t => t.group))];
    const matching = rows(scope.filter(t => !group || t.group === group)).filter(t => !ctx.filters.level || t.mastery === ctx.filters.level);
    body = '<div class="filter-group">' + select("Syllabus group", "group", all("All groups", groups), group) +
      select("Mastery", "level", all("All levels", mastery), ctx.filters.level || "") + '</div>' +
      '<div class="subject-sources">' + subjects.filter(s => !subject || s.id === subject).map(s => anchor(s.source, s.name + " " + s.id + " syllabus")).join("") +
      '</div>' + (matching.length ? table(["Topic", "Mastery", "First pass", "Review due", ""], matching.map(t => [
        esc(t.title) + '<small>' + tagList(esc(t.subject + " · " + t.code), esc(t.group)) + '</small>', level(t.mastery), t.completed ? "Complete" : "Open",
        t.due ? '<span class="' + (t.due <= ctx.today ? "warning" : "") + '">' + dateText(t.due, true) + '</span>' : "—",
        '<div class="controls nowrap">' + action("Review", "topic-review", idAttrs(t.id), "button small") + edit("topics", t.id) + '</div>'
      ])) : empty("No matching topics", "Clear the filters or add a topic."));
    body += '<details class="legend"><summary>Mastery criteria</summary><dl>' + mastery.map(([, label, detail]) => '<dt>' +
      esc(label) + '</dt><dd>' + esc(detail) + '</dd>').join("") + '</dl></details>';
  } else if (view === "attention") {
    const items = attention(d, ctx.today, subject).filter(({topic}) => rows([topic]).length);
    body = items.length ? '<div class="rows">' + items.map(({topic, reasons}) => line(esc(topic.title),
      tagList(esc(subjectName(topic.subject)), esc(reasons.join(" · "))), action("Review", "topic-review", idAttrs(topic.id), "button small") +
      edit("topics", topic.id))).join("") + '</div>' : empty("No matching topics need attention",
      "Due reviews, unresolved weaknesses or low recent question accuracy appear here.");
  } else if (view === "sessions") {
    const items = filtered(d.sessions.filter(s => scopeIds.has(s.topic)).sort(byDate), ctx.query,
      r => [recordTitle(d, "topics", r.topic), r.kind, r.date, r.notes]);
    body = items.length ? table(["Study session", "Date", "Duration", "Questions", ""], items.map(r => [
      topicLabel(r.topic) + '<small>' + esc(r.kind) + '</small>', dateText(r.date, true), minutesText(r.minutes),
      r.attempted === "" ? "—" : r.correct + " / " + r.attempted + (r.attempted ? " · " + pct(accuracy([r]).percent) : ""), edit("sessions", r.id)
    ])) : empty("No matching study sessions", "Log what you studied and add question counts when available.");
  } else if (view === "mistakes") {
    const items = filtered(d.mistakes.filter(m => scopeIds.has(m.topic)).sort(byDate), ctx.query,
      r => [r.title, r.status, r.category, recordTitle(d, "topics", r.topic), r.notes, r.evidence]);
    body = items.length ? table(["Weakness", "Status", "Occurrences", "Retest", ""], items.map(r => [
      esc(r.title) + '<small>' + tagList(topicLabel(r.topic), esc(r.category)) + '</small>', statusChip(r.status), r.count,
      dateText(r.retest, true), edit("mistakes", r.id)
    ])) : empty("No matching weaknesses", "Record a mistake, its cause and the evidence you want to see on a retest.");
  } else {
    const items = rows(d.assessments.filter(a => !subject || a.subject === subject).sort(byDate));
    body = items.length ? table(["Assessment", "Date", "Marks", "Grade", ""], items.map(r => [
      esc(r.title) + '<small>' + tagList(esc(subjectName(r.subject)), esc(r.paper), esc(r.kind)) + '</small>',
      dateText(r.date, true), r.score + " / " + r.max + " · " + Math.round(r.score * 100 / r.max) + "%", esc(r.grade || "—"), edit("assessments", r.id)
    ])) : empty("No matching assessments", "Record raw marks, available marks and the paper or component.");
  }
  const primary = {topics: ["Add topic", "topics"], attention: ["Log revision", "sessions"], sessions: ["Log study", "sessions"],
    mistakes: ["Log a mistake", "mistakes"], assessments: ["Add assessment", "assessments"]}[view];
  return intro("Academics", "Cambridge International AS & A Level · 2027 syllabus", add(...primary)) +
    '<div class="toolbar">' + tabs([["topics", "Topics"], ["attention", "Needs attention"], ["sessions", "Study log"],
      ["mistakes", "Mistakes"], ["assessments", "Assessments"]], view) + '</div><section class="panel">' +
    '<div class="panel-filters">' + search(ctx.query, "Search " + (view === "attention" ? "topics" : view)) +
    select("Subject", "subject", all("All subjects", subjects.map(s => [s.id, s.name])), subject) + '</div>' + body + '</section>';
}

function engineering(d, ctx) {
  const tab = ctx.tab || "work";
  const {track = "", kind = "", project = ""} = ctx.filters;
  const projects = filtered(d.projects.filter(r => !track || r.track === track), ctx.query);
  const records = filtered(d.engineering.filter(r => (!track || r.track === track) && (!kind || r.kind === kind) &&
    (!project || r.project === project)), ctx.query);
  const pRows = projects.map(p => [esc(p.title) + '<small>' + esc(p.track) + '</small>', statusChip(p.status),
    dateText(p.date, true), anchor(p.url, "Repository"), edit("projects", p.id)]);
  const rRows = records.map(r => {
    const missing = outstandingDeps(d, r);
    return [esc(r.title) + '<small>' + tagList(esc(r.track), esc(r.kind), esc(recordTitle(d, "projects", r.project))) + '</small>',
      statusChip(r.status), missing.length ? '<span class="warning">' + esc(missing.map(x => x.title).join(", ")) + '</span>' :
      r.deps.length ? "Ready" : "—", dateText(r.finished || r.date, true), anchor(r.url, "Reference"), edit("engineering", r.id)];
  });
  return intro("Engineering", "Programming practice, project work and evidence.", add("Add project", "projects") +
    add("Add record", "engineering")) + '<div class="toolbar">' + tabs([["work", "Work log"], ["projects", "Projects"]], tab) +
    '</div><section class="panel"><div class="panel-filters">' + search(ctx.query, "Search engineering") +
    select("Track", "track", all("All tracks", tracks), track) + (tab === "work" ?
      select("Type", "kind", all("All record types", engineeringKinds), kind) +
      select("Project", "project", all("All projects", d.projects.map(p => [p.id, p.title])), project) : "") +
    '</div>' + (tab === "work" ? (rRows.length ? table(["Work item", "Status", "Waiting for", "Date", "Link", ""], rRows) :
      empty("No matching records", "Add an objective, exercise, milestone, log, experiment, bug or test result.")) :
      (pRows.length ? table(["Project", "Status", "Target date", "Link", ""], pRows) :
        empty("No matching projects", "Give a project a brief, target date and repository link."))) + '</section>';
}

function admissions(d, ctx) {
  const view = ctx.tab || "records";
  const {kind = "", certainty = ""} = ctx.filters;
  const rows = view === "deadlines" ? admissionDeadlines(d) : d.admissions;
  const matches = filtered(rows.filter(r => (!kind || r.kind === kind) && (!certainty || r.certainty === certainty)), ctx.query);
  const actions = '<div class="controls wrap">' + action("Export confirmed dates", "admissions-ics", "", "button small") +
    action("Export including estimates", "admissions-ics", 'data-estimated="1"', "button small") + '</div>';
  return intro("Admissions", "University applications, scholarships, portfolio and test preparation.",
    action("Import scholarship data", "collect-import", 'data-type="admissions"', "button") + add("Add record", "admissions")) +
    '<div class="toolbar">' + tabs([["records", "Records"], ["deadlines", "Deadlines"]], view) + '</div><section class="panel">' +
    '<div class="panel-filters">' + search(ctx.query, "Search admissions") + select("Type", "kind", all("All types", admissionKinds), kind) +
    select("Date certainty", "certainty", all("Any certainty", ["Confirmed", "Estimated"]), certainty) + '</div>' +
    (matches.length ? table(["Record", "Progress", "Deadline", "Estimated cost", "Source", ""], matches.map(r => [
      esc(r.title) + '<small>' + tagList(esc(r.kind), esc(r.institution), esc(r.result)) + '</small>', statusChip(r.status),
      r.deadline ? '<div class="cell-date">' + dateText(r.deadline, true) + statusChip(r.certainty) + '</div>' : "—",
      r.cost === "" ? "—" : esc(r.currency) + " " + new Intl.NumberFormat().format(r.cost), anchor(r.url, "View source"), edit("admissions", r.id)
    ])) : empty("No matching admissions records", "Start a shortlist, add a date or bring in a scholarship CSV or JSON file.")) +
    '<footer class="panel-footer"><div><strong>Calendar export</strong><p class="caption">Download an .ics file for Google Calendar or another calendar app.</p></div>' +
    actions + '</footer></section>';
}

function knowledge(d, ctx) {
  const folders = [...new Set([...noteFolders, ...d.notes.map(n => n.folder)])].sort();
  const folder = ctx.filters.folder || "";
  const records = filtered(d.notes.filter(n => !folder || n.folder === folder), ctx.query).sort((a, b) => b.updated.localeCompare(a.updated));
  const current = records.find(n => n.id === ctx.note) || records[0];
  return intro("Knowledge", "Search notes, derivations, code and research.",
    action("Import notes", "collect-import", 'data-type="notes"', "button") + add("New note", "notes", 'data-folder="' + attr(folder) + '"')) +
    '<div class="notes-layout">' + panel("Library", '<div class="library-tools">' + search(ctx.query, "Search notes") +
      select("Folder", "folder", all("All folders", folders), folder) + '</div>' + (records.length ?
      '<div class="note-list">' + records.map(n => '<button type="button" class="note-choice' + (n.id === current.id ? " current" : "") +
        '" data-action="note-open" ' + idAttrs(n.id) + ' aria-pressed="' + (n.id === current.id) + '">' +
        '<strong>' + esc(n.title) + '</strong><small>' + esc(n.folder) + '</small></button>').join("") + '</div>' :
      '<p class="inline-empty">No notes match this view.</p>')) +
    '<section class="panel reading">' + (current ? '<header class="reading-head"><div><p class="caption">' +
      icon("folder", 15) + ' ' + esc(current.folder) + '</p><h2>' + esc(current.title) + '</h2><p class="caption">' +
      tagList(esc(current.tags), "Updated " + dateText(current.updated, true)) + '</p></div><div class="controls wrap">' +
      action("Download .md", "note-md", idAttrs(current.id), "button small") + edit("notes", current.id) +
      '</div></header><div class="markdown">' + previewMarkdown(current.body) + '</div>' :
      empty("Your notes live here", "Create a note from a template or import Markdown, CSV or JSON.")) + '</section></div>';
}

function analytics(d, ctx) {
  const horizon = Number(ctx.filters.horizon || 12);
  const weeks = recentWeeks(d, ctx.today, horizon);
  const recent = weeks.slice(-8);
  const topics = activeTopics(d);
  const active = new Set(topics.map(t => t.id));
  const known = d.sessions.filter(s => active.has(s.topic) && s.date <= ctx.today);
  const due = admissionDeadlines(d);
  const mistakes = ["Open", "Retesting", "Resolved"].map(key => [key, d.mistakes.filter(m => m.status === key && active.has(m.topic)).length]);
  const milestones = d.engineering.filter(r => r.kind === "Milestone");
  const done = milestones.filter(r => r.status === "Done").length;
  return intro("Analytics", "Review the evidence behind your progress.") +
    '<div class="grid-two">' + panel("Mastery by subject", '<div class="progress">' + subjectProgress(d) +
      '<p class="caption">Independent and Retained topics shown as a share of your active syllabus.</p></div>' +
      table(["Subject", ...mastery.map(m => m[1])], subjects.map(s => [esc(s.short), ...mastery.map(m =>
        topics.filter(t => t.subject === s.id && t.mastery === m[0]).length)]))) +
    panel("Question accuracy", '<div class="progress">' + subjects.map(s => {
      const result = accuracy(known.filter(log => topics.find(t => t.id === log.topic)?.subject === s.id));
      return '<div class="progress-item"><div><strong>' + esc(s.short) + '</strong><span>' + pct(result.percent) + " · " +
        result.correct + "/" + result.attempted + '</span></div>' + bar(result.percent, s.color) + '</div>';
    }).join("") + '<p class="caption">Total correct ÷ total attempted, across recorded questions.</p></div>') +
    panel("Weakness resolution", '<div class="progress">' + mistakes.map(([key, n]) => '<div class="progress-item"><div><strong>' +
      esc(key) + '</strong><span>' + n + '</span></div>' + bar(n * 100 / (d.mistakes.filter(m => active.has(m.topic)).length || 1),
      key === "Resolved" ? "mint" : key === "Open" ? "gold" : "lavender") + '</div>').join("") + '</div>') +
    panel("Engineering milestones", '<div class="progress"><div class="progress-item"><div><strong>Completed</strong><span>' + done +
      " / " + milestones.length + '</span></div>' + bar(milestones.length ? 100 * done / milestones.length : 0) + '</div>' +
      '<p class="caption">Milestones with prerequisites completed and status set to Done.</p></div>') +
    panel("Weekly learning activity", '<div class="chart-body">' + weeklyBars(recent, w => w.minutes, n => n + "m", w => dateText(w.start), "—") +
      '<p class="caption">Minutes logged per week. This week includes activity through today.</p></div>') +
    panel("Weekly practice accuracy", '<div class="chart-body">' + weeklyBars(recent, w => w.percent, pct, w => dateText(w.start), "—", 100) +
      '<p class="caption">100% chart scale. A dash indicates no attempted questions.</p></div>') +
    '</div><div class="stack">' +
    panel("Upcoming university deadlines", due.filter(r => r.deadline >= ctx.today).length ? '<div class="rows">' +
      due.filter(r => r.deadline >= ctx.today).slice(0, 8).map(r => deadlineRow(r, ctx.today)).join("") + '</div>' :
      '<p class="inline-empty">No upcoming dates recorded.</p>') +
    panel("Long-term activity", '<p class="inline-empty">Mastery shows the number of active topics recorded as Independent or Retained by each week’s end.</p>' +
      table(["Week of", "Study log", "Questions", "Accuracy", "Mastery", "Milestones"],
      [...weeks].reverse().map(w => [dateText(w.start, true), w.sessions + " · " + minutesText(w.minutes),
        w.correct + " / " + w.attempted, pct(w.percent), w.mastery, w.milestones])),
    select("History", "horizon", [["12", "12 weeks"], ["26", "26 weeks"], ["52", "52 weeks"]], horizon)) + '</div>';
}

function settings(d, ctx) {
  const count = Object.values(importTypes).length;
  const transfer = Object.entries(importTypes).map(([type, label]) => [esc(label), d[type].length,
    '<div class="controls wrap">' + action("Import", "collect-import", 'data-type="' + type + '"', "button small") +
    action("CSV", "collect-export", 'data-type="' + type + '" data-format="csv"', "button small") +
    action("JSON", "collect-export", 'data-type="' + type + '" data-format="json"', "button small") +
    action("Template", "template-export", 'data-type="' + type + '"', "button small") + '</div>']);
  return intro("Settings & data", "Choose your syllabus route and manage your workspace files.") +
    '<div class="grid-two">' +
    panel("Workspace", '<div class="settings-body">' +
      select("Appearance", "theme", [["dark", "Dark"], ["light", "Light"]], d.settings.theme) +
      select("Mathematics 9709 route", "route", [["all", "Browse all papers · route unselected"], ["mechanics", "A Level · 1, 3, 4 and 5"],
        ["statistics", "A Level · 1, 3, 5 and 6"]], d.settings.route) +
      '<p class="caption">The selected route sets the scope for topic lists, alerts and mastery comparisons.</p>' +
      action(ctx.demo ? "Leave fictional demo" : "Explore fictional demo", "demo") + '</div>') +
    panel("Backup & restore", '<div class="settings-body"><p>Download a full workspace backup, or restore a backup or local checkpoint.</p>' +
      '<div class="controls wrap">' + action("Download backup", "backup", "", "button primary") +
      action("Restore backup", "restore") + action("View checkpoints", "history") +
      '</div><p class="caption">The local database keeps up to 30 checkpoints. Save a backup to a separate drive for recovery if this laptop is lost.</p></div>') +
    '</div>' + panel("Import & export", '<p class="inline-empty">' + count + ' record types. Imports preview changes before saving. Matching IDs update existing records.</p>' +
    table(["Collection", "Records", "Files"], transfer));
}

export const views = {overview, planner, academics, engineering, admissions, notes: knowledge, analytics, data: settings};
