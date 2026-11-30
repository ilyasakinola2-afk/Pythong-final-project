import {activities, collections, mastery, subjects, tracks} from "./data.mjs";

export const WEEKEND_LIMIT = 135;
export const SESSION_MINUTES = 45;
export const INTERVALS = [1, 3, 7, 14, 30, 60];
export const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const statuses = ["Planned", "In progress", "Done"];
export const engineeringKinds = ["Objective", "Exercise", "Milestone", "Dev log", "Documentation", "Experiment", "Bug", "Test result"];
export const admissionKinds = ["University", "Scholarship", "Document", "Recommendation", "Portfolio", "SAT", "IELTS"];
export const admissionStatuses = ["Researching", "Planned", "In progress", "Requested", "Submitted", "Decision received", "Done", "Archived"];
const priorities = ["Normal", "High", "Low"];
const todayParts = new Intl.DateTimeFormat("en-CA", {year: "numeric", month: "2-digit", day: "2-digit"});

export function localDay(now = new Date()) {
  const data = Object.fromEntries(todayParts.formatToParts(now).map(p => [p.type, p.value]));
  return [data.year, data.month, data.day].join("-");
}

export function shift(day, offset) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function dayIndex(day) {
  return new Date(day + "T12:00:00Z").getUTCDay();
}

export function weekStart(day) {
  return shift(day, -((dayIndex(day) + 6) % 7));
}

export function activeTopics(data) {
  const papers = {mechanics: ["1", "3", "4", "5"], statistics: ["1", "3", "5", "6"]}[data.settings.route];
  return data.topics.filter(t => !papers || t.subject !== "9709" || !t.paper || papers.includes(t.paper));
}

const item = (key, label, input = "text", extra = {}) => ({key, label, input, ...extra});
const req = (key, label, input = "text", extra = {}) => item(key, label, input, {...extra, required: true});
const options = (key, label, values) => req(key, label, "select", {values});
const dateField = (key, label) => item(key, label, "date");
const notes = (key = "notes", label = "Notes") => item(key, label, "textarea");
const ref = (key, label, target, required = false) => item(key, label, "ref", {target, required});
const num = (key, label, min, max, required = false, step = 1) =>
  item(key, label, "number", {min, max, required, step});
const title = label => req("title", label);
const status = options("status", "Status", statuses);
const date = req("date", "Date", "date");
const subject = options("subject", "Subject", subjects.map(s => [s.id, s.name]));
const topic = ref("topic", "Topic", "topics", true);
const category = options("category", "Activity", activities);
const timing = [item("time", "Start time", "time"), num("minutes", "Minutes", 0, 720, true)];
const url = label => item("url", label, "url");

export const definitions = {
  topics: {label: "Topic", fields: [title("Topic"), subject, req("group", "Syllabus group"),
    item("paper", "Paper identifier"), item("code", "Section reference"),
    options("mastery", "Mastery", mastery), item("completed", "First pass complete", "checkbox"),
    dateField("due", "Next review"), notes("evidence", "Mastery evidence")]},
  sessions: {label: "Study session", fields: [topic, date, options("kind", "Session type", ["Learning", "Practice", "Revision", "Past paper"]),
    num("minutes", "Minutes", 1, 720, true), num("attempted", "Questions attempted", 0, 10000),
    num("correct", "Questions correct", 0, 10000), notes()]},
  mistakes: {label: "Mistake", fields: [title("Mistake or weakness"), topic, date,
    options("category", "Cause", ["Concept", "Method", "Reading", "Checking", "Timing", "Other"]),
    options("status", "Status", ["Open", "Retesting", "Resolved"]),
    num("count", "Occurrences", 1, 10000, true), dateField("retest", "Retest date"),
    notes("notes", "Root cause and corrective action"), notes("evidence", "Retest evidence")]},
  assessments: {label: "Assessment", fields: [title("Assessment"), subject, date, item("paper", "Paper / component"),
    options("kind", "Assessment type", ["Past paper", "Mock", "Topic test", "School assessment", "Other"]),
    num("score", "Marks earned", 0, 10000, true, "any"), num("max", "Marks available", 1, 10000, true, "any"),
    item("grade", "Grade or threshold reference"), notes()]},
  projects: {label: "Project", fields: [title("Project"), options("track", "Track", tracks), status,
    dateField("date", "Target date"), url("Repository or project URL"), notes("notes", "Brief and success criteria")]},
  engineering: {label: "Engineering record", fields: [title("Record"), options("kind", "Record type", engineeringKinds),
    options("track", "Track", tracks), ref("project", "Project", "projects"), status, dateField("date", "Target or entry date"),
    dateField("finished", "Date completed"), item("deps", "Prerequisites", "multiref", {target: "engineering"}),
    url("GitHub or reference URL"), notes("notes", "Details, evidence or next action")]},
  admissions: {label: "Admissions record", fields: [title("Name"), item("institution", "Institution"),
    options("kind", "Record type", admissionKinds), options("status", "Progress", admissionStatuses),
    dateField("deadline", "Deadline or target"), options("certainty", "Date certainty", ["Estimated", "Confirmed"]),
    num("cost", "Estimated cost", 0, 1e12, false, "any"), item("currency", "Currency code"),
    item("contact", "Contact / teacher"), url("Source URL"),
    item("result", "Latest result or award"), notes("eligibility", "Eligibility or test target"),
    notes("documents", "Documents / checklist"), notes()]},
  tasks: {label: "Task", fields: [title("Task"), category, dateField("date", "Scheduled date"), ...timing,
    dateField("deadline", "Deadline"), options("priority", "Priority", priorities),
    item("done", "Completed", "checkbox"), notes()]},
  rules: {label: "Recurring activity", fields: [title("Activity"), category, req("start", "Starts", "date"),
    dateField("end", "Ends (optional)"), req("weekdays", "Repeat on", "weekdays"), ...timing,
    options("priority", "Priority", priorities), notes()]},
  reviews: {label: "Weekly review", fields: [req("date", "Review date", "date"),
    notes("wins", "What went well?"), notes("friction", "Where did the plan run into difficulty?"),
    notes("next", "What will you change next week?")]},
  goals: {label: "Goal", fields: [title("Goal"), category, dateField("date", "Target date"), status,
    notes("notes", "Success criteria and next step")]},
  notes: {label: "Note", fields: [title("Note title"), req("folder", "Folder"), item("tags", "Tags"),
    item("body", "Markdown content", "textarea", {large: true})]}
};

export const defaults = {
  topics: {mastery: "unseen", stage: 0, changedAt: "", history: []},
  sessions: {kind: "Practice", minutes: SESSION_MINUTES},
  mistakes: {category: "Concept", status: "Open", count: 1},
  assessments: {kind: "Past paper"},
  projects: {track: "Engineering", status: "Planned"},
  engineering: {track: "Python", kind: "Objective", status: "Planned", deps: []},
  admissions: {kind: "Scholarship", certainty: "Estimated", status: "Researching"},
  tasks: {category: "Academic study", minutes: SESSION_MINUTES, priority: "Normal"},
  rules: {category: "Personal", minutes: 30, priority: "Normal", weekdays: [], exceptions: {}},
  goals: {category: "Personal", status: "Planned"},
  notes: {folder: "Academics/Concepts"}
};

const valueOf = v => Array.isArray(v) ? v[0] : v;
const fail = message => {throw new Error(message);};
const string = (value, label, limit) => {
  if (typeof value !== "string") fail(label + " must be text.");
  if (value.length > limit) fail(label + " is too long.");
  return value;
};
const validDate = value => /^\d{4}-\d\d-\d\d$/.test(value) && value >= "1900-01-01" && value <= "9998-12-31" &&
  !Number.isNaN(Date.parse(value + "T12:00:00Z")) && shift(value, 0) === value;
export function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch {return "";}
}

function normalizeField(raw, field) {
  const {input, label, min, max, values, required, step} = field;
  if (input === "checkbox") {
    if (raw === "" || raw === undefined || raw === null) return false;
    if ([true, "true", 1, "1"].includes(raw)) return true;
    if ([false, "false", 0, "0"].includes(raw)) return false;
    fail(label + " must be true or false.");
  }
  if (input === "weekdays" || input === "multiref") {
    const array = raw == null || raw === "" ? [] : (Array.isArray(raw) ? raw : string(raw, label, 4000).split("|"));
    const list = [...new Set(array.map(v => input === "weekdays" ? Number(v) : string(v, label, 150)))];
    if (required && list.length === 0) fail(label + " is required.");
    if (input === "weekdays" && list.some(d => !Number.isInteger(d) || d < 0 || d > 6)) fail("Weekdays must be 0–6 (Sunday to Saturday).");
    return list;
  }
  if (raw === "" || raw === undefined || raw === null) {
    if (required) fail(label + " is required.");
    return "";
  }
  if (input === "number") {
    if (!["number", "string"].includes(typeof raw) || String(raw).trim() === "") fail(label + " must be a number.");
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max || (step !== "any" && !Number.isInteger(n))) {
      fail(label + " must be " + (step !== "any" ? "a whole number " : "") + "between " + min + " and " + max + ".");
    }
    return n;
  }
  const value = string(raw, label, input === "textarea" ? 200000 : 1000);
  const result = input === "textarea" ? value : value.trim();
  if (required && !result) fail(label + " is required.");
  if (input === "date" && !validDate(result)) fail(label + " must be a real date in YYYY-MM-DD format.");
  if (input === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(result)) fail(label + " must use 24-hour HH:MM.");
  if (input === "select" && !values.map(valueOf).includes(result)) fail(label + " contains an unknown choice.");
  if (input === "url" && !safeUrl(result)) fail(label + " must be an http or https URL.");
  return result;
}

export function normalizeRecord(type, raw, day = localDay()) {
  if (!collections.includes(type) || !raw || Array.isArray(raw) || typeof raw !== "object") fail("Invalid record.");
  const id = string(raw.id ?? crypto.randomUUID(), "Record ID", 150);
  if (!id.trim()) fail("Record ID cannot be blank.");
  const merged = {...defaults[type], ...raw};
  const record = {id};
  for (const field of definitions[type].fields) record[field.key] = normalizeField(merged[field.key], field);
  if (type === "topics") {
    const stage = merged.stage === "" ? 0 : Number(merged.stage);
    if (!Number.isInteger(stage) || stage < 0 || stage >= INTERVALS.length) fail("Invalid revision stage.");
    record.stage = stage;
    record.changedAt = normalizeField(merged.changedAt, dateField("changedAt", "Mastery change date"));
    if (!Array.isArray(merged.history)) fail("Invalid topic mastery history.");
    const history = new Map();
    for (const entry of merged.history) {
      if (!entry || !validDate(entry.date) || !mastery.some(([key]) => key === entry.mastery)) fail("Invalid topic mastery history entry.");
      history.set(entry.date, entry.mastery);
    }
    if (record.changedAt) history.set(record.changedAt, record.mastery);
    record.history = [...history.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, mastery]) => ({date, mastery}));
  }
  if (type === "sessions" && ((record.attempted === "") !== (record.correct === "") || record.correct > record.attempted)) {
    fail("Enter both question counts and keep correct answers at or below attempts.");
  }
  if (type === "assessments" && record.score > record.max) fail("Marks earned cannot exceed marks available.");
  if (type === "engineering" && record.status !== "Done") record.finished = "";
  if (type === "engineering" && record.status === "Done" && !record.finished) record.finished = day;
  if (type === "admissions") {
    record.currency = record.currency.toUpperCase();
    if ((record.currency && !/^[A-Z]{3}$/.test(record.currency)) || (record.cost !== "" && !record.currency)) {
      fail("Add a three-letter currency code for the cost, such as THB.");
    }
  }
  if (type === "rules") {
    if (record.end && record.end < record.start) fail("The end date must be on or after the start.");
    const exceptions = merged.exceptions;
    if (!exceptions || Array.isArray(exceptions) || typeof exceptions !== "object") fail("Invalid recurring exceptions.");
    for (const [when, action] of Object.entries(exceptions)) {
      if (!validDate(when) || !["skip", "done"].includes(action)) fail("Invalid recurring exception.");
    }
    record.exceptions = {...exceptions};
  }
  if (type === "tasks" || type === "rules") {
    if (record.category === "Academic study" && record.minutes === 0) fail("An academic session needs a duration.");
    if (record.time && !(record.date || type === "rules")) fail("Add a scheduled date for a start time.");
    if (record.time && record.minutes) {
      const [h, m] = record.time.split(":").map(Number);
      if (h * 60 + m + record.minutes > 1440) fail("Split activities that run past midnight.");
    }
  }
  if (type === "notes") record.updated = normalizeField(merged.updated || day, dateField("updated", "Updated date"));
  return record;
}

export function ruleApplies(rule, day) {
  return day >= rule.start && (!rule.end || day <= rule.end) && rule.weekdays.includes(dayIndex(day));
}

export function dayTasks(data, day) {
  const occurrences = data.rules.filter(r => ruleApplies(r, day) && r.exceptions[day] !== "skip")
    .map(r => ({...r, date: day, deadline: "", ruleId: r.id, done: r.exceptions[day] === "done"}));
  return [...data.tasks.filter(t => t.date === day), ...occurrences].sort((a, b) =>
    (a.time || "99").localeCompare(b.time || "99") || a.title.localeCompare(b.title));
}

export function plannedMinutes(data, day) {
  return dayTasks(data, day).filter(t => t.category === "Academic study").reduce((sum, t) => sum + t.minutes, 0);
}

function validateWeekend(data) {
  const weekend = d => [0, 6].includes(dayIndex(d));
  const academicRules = data.rules.filter(r => r.category === "Academic study" && r.weekdays.some(d => d === 0 || d === 6));
  const boundaries = new Set(data.tasks.filter(t => t.category === "Academic study" && t.date && weekend(t.date)).map(t => t.date));
  const firstOfPhase = new Set();
  for (const r of academicRules) {
    firstOfPhase.add(r.start);
    if (r.end) firstOfPhase.add(shift(r.end, 1));
    for (const d of Object.keys(r.exceptions)) {
      if (r.exceptions[d] === "skip" && weekend(d)) firstOfPhase.add(shift(d, 1));
    }
  }
  for (const start of firstOfPhase) {
    for (let i = 0; i < 7; i++) {
      const d = shift(start, i);
      if (weekend(d)) boundaries.add(d);
    }
  }
  for (const d of [...boundaries].sort()) {
    const minutes = plannedMinutes(data, d);
    if (minutes > WEEKEND_LIMIT) fail("Academic plan on " + d + " totals " + minutes + " minutes. Move or shorten a session to stay within 135 minutes.");
  }
}

export function outstandingDeps(data, record) {
  return record.deps.map(id => data.engineering.find(r => r.id === id)).filter(dep => dep && dep.status !== "Done");
}

export function validateWorkspace(state) {
  if (!state || state.version !== 1 || !["dark", "light"].includes(state.settings?.theme) ||
      !["all", "mechanics", "statistics"].includes(state.settings?.route)) fail("Choose a valid Waypoint version 1 workspace.");
  const data = {version: 1, settings: {theme: state.settings.theme, route: state.settings.route}};
  for (const type of collections) {
    if (!Array.isArray(state[type])) fail("Missing " + type + " collection.");
    const ids = new Set();
    data[type] = state[type].map(record => {
      if (typeof record?.id !== "string") fail("A " + type + " record is missing its ID.");
      const checked = normalizeRecord(type, record);
      if (ids.has(checked.id)) fail("Duplicate record ID in " + type + ": " + checked.id);
      ids.add(checked.id);
      return checked;
    });
  }
  const idsByType = Object.fromEntries(collections.map(type => [type, new Set(data[type].map(r => r.id))]));
  for (const type of collections) {
    const references = definitions[type].fields.filter(f => f.target);
    for (const r of data[type]) {
      for (const f of references) {
        const values = (Array.isArray(r[f.key]) ? r[f.key] : [r[f.key]]).filter(Boolean);
        if (values.some(value => !idsByType[f.target].has(value))) fail(f.label + " is missing for " + (r.title || r.id) + ".");
      }
    }
  }
  const links = new Map(data.engineering.map(r => [r.id, r]));
  const visited = new Set();
  const visiting = new Set();
  function visit(record) {
    if (visiting.has(record.id)) fail("Prerequisites form a cycle at “" + record.title + "”.");
    if (visited.has(record.id)) return;
    visiting.add(record.id);
    for (const id of record.deps) visit(links.get(id));
    visiting.delete(record.id);
    visited.add(record.id);
  }
  for (const r of data.engineering) {
    visit(r);
    if (r.status === "Done" && r.deps.some(id => links.get(id).status !== "Done")) fail("Complete the prerequisites for “" + r.title + "” first.");
  }
  validateWeekend(data);
  return data;
}

export function putRecord(data, type, raw, day = localDay()) {
  const previous = data[type].find(r => r.id === raw.id);
  const changedAt = type === "topics" && raw.mastery && raw.mastery !== (previous?.mastery || "unseen") ? {changedAt: day} : {};
  const record = normalizeRecord(type, {...previous, ...raw, ...changedAt}, day);
  if (type === "notes") record.updated = day;
  const list = previous ? data[type].map(r => r.id === record.id ? record : r) : [...data[type], record];
  return validateWorkspace({...data, [type]: list});
}

export function removeRecord(data, type, id) {
  return validateWorkspace({...data, [type]: data[type].filter(r => r.id !== id)});
}

export function changeOccurrence(data, id, day, action, newDay) {
  const rule = data.rules.find(r => r.id === id);
  if (!rule || !ruleApplies(rule, day)) fail("That occurrence is unavailable.");
  if (action === "move" && !validDate(newDay)) fail("Choose a new scheduled date.");
  const previous = rule.exceptions[day];
  const exceptions = {...rule.exceptions};
  if (action === "toggle" && previous === "done") delete exceptions[day];
  else exceptions[day] = action === "toggle" ? "done" : "skip";
  const rules = data.rules.map(r => r.id === id ? {...rule, exceptions} : r);
  const tasks = action === "move" ? [...data.tasks, normalizeRecord("tasks", {...rule, id: crypto.randomUUID(),
    date: newDay, done: previous === "done"})] : data.tasks;
  return validateWorkspace({...data, rules, tasks});
}

export function reviewTopic(data, id, outcome, day, evidence) {
  const topic = data.topics.find(t => t.id === id);
  if (!topic || !["again", "steady", "advance"].includes(outcome)) fail("Choose a topic and a review result.");
  const stage = outcome === "again" ? 0 : Math.min(INTERVALS.length - 1, topic.stage + (outcome === "advance" ? 1 : 0));
  const elapsed = topic.due && topic.due <= day;
  const next = outcome === "advance" && !elapsed ? topic.stage : stage;
  return putRecord(data, "topics", {id, stage: next, due: shift(day, INTERVALS[next]),
    evidence: evidence ? [topic.evidence, day + " · " + evidence].filter(Boolean).join("\n") : topic.evidence}, day);
}

export function accuracy(sessions) {
  const attempted = sessions.reduce((sum, s) => sum + (s.attempted || 0), 0);
  const correct = sessions.reduce((sum, s) => sum + (s.correct || 0), 0);
  return {attempted, correct, percent: attempted ? Math.round(100 * correct / attempted) : null};
}

export function attention(data, day, subject = "") {
  const topics = activeTopics(data).filter(t => (!subject || t.subject === subject));
  const active = new Set(topics.map(t => t.id));
  const open = data.mistakes.filter(m => m.status !== "Resolved" && active.has(m.topic));
  return topics.map(t => {
    const mistakes = open.filter(m => m.topic === t.id);
    const isDue = t.due && t.due <= day;
    const results = accuracy(data.sessions.filter(s => s.topic === t.id && s.date <= day && s.date >= shift(day, -29)));
    const low = results.attempted >= 5 && results.percent < 70;
    const reasons = [isDue ? "Review due" : "", mistakes.length ? mistakes.length + " open weakness" + (mistakes.length === 1 ? "" : "es") : "",
      low ? results.percent + "% recent accuracy (" + results.attempted + " questions)" : ""].filter(Boolean);
    return {topic: t, reasons, weight: Number(Boolean(isDue)) * 2 + mistakes.length + Number(low)};
  }).filter(x => x.weight).sort((a, b) => b.weight - a.weight || (a.topic.due || "9999").localeCompare(b.topic.due || "9999"));
}

export function admissionDeadlines(data) {
  return data.admissions.filter(a => a.deadline && !["Done", "Archived", "Submitted", "Decision received"].includes(a.status))
    .sort((a, b) => a.deadline.localeCompare(b.deadline) || a.title.localeCompare(b.title));
}

export function recentWeeks(data, day, count) {
  const endWeek = weekStart(day);
  const topics = activeTopics(data);
  return Array.from({length: count}, (_, index) => {
    const start = shift(endWeek, (index - count + 1) * 7);
    const end = [shift(start, 6), day].sort()[0];
    const sessions = data.sessions.filter(s => s.date >= start && s.date <= end);
    return {start, end, minutes: sessions.reduce((total, s) => total + s.minutes, 0),
      sessions: sessions.length, ...accuracy(sessions),
      mastery: topics.filter(t => ["independent", "retained"].includes(t.history?.findLast(h => h.date <= end)?.mastery)).length,
      milestones: data.engineering.filter(r => r.kind === "Milestone" && r.status === "Done" && r.finished >= start && r.finished <= end).length};
  });
}
