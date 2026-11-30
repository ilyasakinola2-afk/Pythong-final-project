import test from "node:test";
import assert from "node:assert/strict";
import {fictionalState, initialState} from "../public/data.mjs";
import {accuracy, activeTopics, attention, changeOccurrence, dayTasks, plannedMinutes, putRecord, recentWeeks,
  removeRecord, reviewTopic, shift, validateWorkspace, weekStart} from "../public/model.mjs";
import {admissionsICS, backup, decodeCSV, decodeMarkdown, importRecords, makeICS, parseCSV, readBackup, toCSV, toMarkdown} from "../public/formats.mjs";
import {previewMarkdown} from "../public/ui.mjs";
import {views} from "../public/views.mjs";

const MON = "2026-11-30";
const SAT = "2026-12-05";
const topic = "9709-1.1";
const criteria = {id: "a", title: "Academic task", date: SAT, category: "Academic study", minutes: 45};
const rule = {id: "r", title: "Focus block", category: "Academic study", start: SAT, weekdays: [6], minutes: 90};
const record = (id, deps = [], status = "Planned") => ({id, title: id, deps, status, kind: "Milestone"});

test("Cambridge catalog covers all papers and both full A Level Mathematics routes", () => {
  const data = validateWorkspace(initialState());
  assert.deepEqual(["9709", "9231", "9702"].map(code => data.topics.filter(t => t.subject === code).length), [38, 24, 30]);
  for (const [route, expected] of [["mechanics", ["1","3","4","5"]], ["statistics", ["1","3","5","6"]]]) {
    data.settings.route = route;
    assert.deepEqual([...new Set(activeTopics(data).filter(t => t.subject === "9709").map(t => t.paper))], expected);
  }
});

test("study marks, impossible dates and unresolved references are rejected", () => {
  const s = initialState();
  assert.throws(() => putRecord(s, "sessions", {topic, date: MON, correct: 3, attempted: 2}), /correct answers/i);
  assert.throws(() => putRecord(s, "sessions", {topic, date: MON, correct: 1}), /both question counts/i);
  assert.throws(() => putRecord(s, "sessions", {topic, date: "2027-02-29"}), /real date/i);
  assert.throws(() => putRecord(s, "sessions", {topic: "missing", date: MON}), /Topic is missing/i);
  assert.throws(() => putRecord(s, "assessments", {title: "Mock", subject: "9709", date: MON, score: 80, max: 75}), /cannot exceed/i);
  const logged = putRecord(s, "sessions", {topic, date: MON, correct: 0, attempted: 0});
  assert.equal(logged.sessions[0].minutes, 45);
  assert.throws(() => removeRecord(logged, "topics", topic), /Topic is missing/i);
});

test("accuracy is weighted by questions, with a null result when none were attempted", () => {
  assert.deepEqual(accuracy([{correct: 1, attempted: 2}, {correct: 8, attempted: 8}]), {correct: 9, attempted: 10, percent: 90});
  assert.equal(accuracy([{correct: "", attempted: ""}]).percent, null);
});

test("future recurring academic time and an individual session share the weekend limit", () => {
  let s = putRecord(initialState(), "rules", rule);
  s = putRecord(s, "tasks", criteria);
  assert.equal(plannedMinutes(s, SAT), 135);
  assert.throws(() => putRecord(s, "tasks", {...criteria, id: "b", minutes: 1}), /136 minutes/i);
  assert.throws(() => putRecord(s, "rules", {...rule, id: "later", start: "2027-01-02", minutes: 60}), /150 minutes/i);
  assert.equal(putRecord(s, "tasks", {title: "Training", date: SAT, category: "Basketball", minutes: 120}).tasks.length, 2);
});

test("a skipped first routine occurrence cannot hide a later repeat conflict", () => {
  let s = putRecord(initialState(), "rules", {...rule, exceptions: {[SAT]: "skip"}});
  assert.throws(() => putRecord(s, "rules", {...rule, id: "r2", minutes: 46}), /2026-12-12/);
});

test("moving a recurrence does not change the rest of its series", () => {
  const s = putRecord(initialState(), "rules", rule);
  const moved = changeOccurrence(s, "r", SAT, "move", MON);
  assert.equal(dayTasks(moved, SAT).length, 0);
  assert.equal(dayTasks(moved, MON).length, 1);
  assert.equal(dayTasks(moved, shift(SAT, 7)).length, 1);
  const done = changeOccurrence(s, "r", SAT, "toggle");
  assert.equal(dayTasks(done, SAT)[0].done, true);
  assert.equal(dayTasks(changeOccurrence(done, "r", SAT, "toggle"), SAT)[0].done, false);
});

test("milestone dependencies detect cycles, missing links and premature completion", () => {
  let s = putRecord(initialState(), "engineering", record("a"));
  s = putRecord(s, "engineering", record("b", ["a"]));
  assert.throws(() => putRecord(s, "engineering", record("a", ["b"])), /cycle/i);
  assert.throws(() => removeRecord(s, "engineering", "a"), /Prerequisites is missing/i);
  assert.throws(() => putRecord(s, "engineering", record("b", ["a"], "Done")), /complete the prerequisites/i);
  s = putRecord(s, "engineering", record("a", [], "Done"), MON);
  s = putRecord(s, "engineering", record("b", ["a"], "Done"), MON);
  assert.deepEqual(s.engineering.map(r => r.finished), [MON, MON]);
  assert.equal(recentWeeks(s, MON, 1)[0].milestones, 2);
});

test("spaced review grows only when due and never auto-promotes mastery", () => {
  let s = reviewTopic(initialState(), topic, "advance", MON, "First retrieval");
  let review = () => s.topics.find(t => t.id === topic);
  assert.equal(review().due, shift(MON, 1));
  s = reviewTopic(s, topic, "advance", shift(MON, 1), "Solved independently");
  assert.equal(review().due, shift(MON, 4));
  assert.equal(review().stage, 1);
  assert.equal(review().mastery, "unseen");
  s = reviewTopic(s, topic, "again", shift(MON, 2));
  assert.equal(review().due, shift(MON, 3));
  assert.match(review().evidence, /Solved independently/);
});

test("attention flags due reviews, unresolved weaknesses and low recent accuracy", () => {
  let s = putRecord(initialState(), "topics", {id: topic, due: MON});
  s = putRecord(s, "sessions", {topic, date: MON, correct: 1, attempted: 5});
  s = putRecord(s, "mistakes", {title: "Distinguish roots", topic, date: MON});
  assert.deepEqual(attention(s, MON)[0].reasons, ["Review due", "1 open weakness", "20% recent accuracy (5 questions)"]);
});

test("mastery history reports the level actually recorded at each week end", () => {
  let s = putRecord(initialState(), "topics", {id: topic, mastery: "guided"}, shift(MON, -14));
  s = putRecord(s, "topics", {id: topic, mastery: "independent"}, shift(MON, -7));
  s = putRecord(s, "topics", {id: topic, mastery: "learning"}, MON);
  assert.deepEqual(recentWeeks(s, MON, 3).map(w => w.mastery), [0, 1, 0]);
  const copy = decodeCSV("topics", toCSV("topics", s.topics));
  assert.deepEqual(importRecords(initialState(), "topics", copy, MON).state.topics, s.topics);
});

test("CSV handles BOM, quoted newlines, Unicode, spreadsheet escapes and aliases", () => {
  const s = putRecord(initialState(), "notes", {title: "=cell", body: 'Text with "quotes", a comma\nand ไทย.'}, MON);
  assert.equal(parseCSV('\uFEFFa,b\r\n"new\nrow","""b"""\r\n')[1][0], "new\nrow");
  assert.throws(() => parseCSV('a,"unterminated'), /unclosed/i);
  const text = toCSV("notes", s.notes);
  assert.match(text, /'=cell/);
  const imported = importRecords(initialState(), "notes", decodeCSV("notes", text), MON);
  assert.deepEqual(imported.state.notes, s.notes);
  assert.equal(decodeCSV("admissions", "Scholarship Name,University,Application deadline\nA,B,2027-01-01")[0].institution, "B");
});

test("bad imports are atomic and repeated explicit IDs update existing records", () => {
  const s = initialState();
  const rows = [{id: "a", title: "A"}, {id: "b", title: "B", deadline: "January 2027"}];
  assert.throws(() => importRecords(s, "admissions", rows, MON), /Record 2/);
  assert.equal(s.admissions.length, 0);
  const first = importRecords(s, "admissions", rows.slice(0, 1), MON);
  const second = importRecords(first.state, "admissions", [{id: "a", title: "Updated"}], MON);
  assert.equal(second.updated, 1);
  assert.equal(second.state.admissions[0].title, "Updated");
  assert.equal(second.state.admissions[0].certainty, "Estimated");
});

test("Markdown and full backup round-trip Unicode and preserve note metadata", () => {
  const s = putRecord(initialState(), "notes", {title: "ไทย --> ###", notes: "ignored", body: "# Example\n\nΔx"}, MON);
  assert.deepEqual(decodeMarkdown(toMarkdown(s.notes[0])), s.notes[0]);
  assert.equal(decodeMarkdown("# Example\n").title, "Example");
  assert.deepEqual(readBackup(JSON.parse(JSON.stringify(backup(s)))), s);
  assert.throws(() => readBackup({format: "waypoint-backup", version: 3}), /backup/i);
  assert.match(previewMarkdown("<img src=x onerror=alert(1)>"), /&lt;img/);
});

test("calendar export separates certainty, folds Unicode by bytes and handles midnight", () => {
  const data = fictionalState(MON, shift);
  const confirmed = admissionsICS(data.admissions);
  assert.match(confirmed, /Foundations scholarship/);
  assert.doesNotMatch(confirmed, /Estimated/);
  assert.match(admissionsICS(data.admissions, true), /STATUS:TENTATIVE/);
  const text = makeICS([{id: "x", title: "ท".repeat(40), date: SAT, time: "23:30", minutes: 30, description: "first\nsecond,line"}]);
  assert.match(text, /DTEND:20261206T000000/);
  assert.match(text, /DESCRIPTION:first\\nsecond\\,line/);
  assert.ok(text.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
});

test("all main screens render with a clean and fictional workspace", () => {
  const s = initialState(), demo = validateWorkspace(fictionalState(MON, shift));
  assert.equal(weekStart(SAT), MON);
  for (const view of Object.values(views)) {
    const ctx = {today: MON, date: SAT, tab: "", query: "", filters: {}, note: "", demo: false};
    assert.match(view(s, ctx), /<h1>/);
    assert.match(view(demo, {...ctx, demo: true}), /<h1>/);
  }
});
