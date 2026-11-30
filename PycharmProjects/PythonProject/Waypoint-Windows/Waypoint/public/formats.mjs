import {collections} from "./data.mjs";
import {definitions, normalizeRecord, shift, validateWorkspace} from "./model.mjs";

export const importTypes = {admissions: "Admissions records", notes: "Notes", topics: "Academic topics",
  projects: "Projects", engineering: "Engineering records", sessions: "Study sessions", mistakes: "Mistakes",
  assessments: "Assessments", tasks: "Tasks", rules: "Recurring activities", reviews: "Weekly reviews", goals: "Goals"};

export function csvColumns(type) {
  return ["id", ...definitions[type].fields.map(f => f.key), ...({topics: ["stage", "changedAt", "history"],
    rules: ["exceptions"], notes: ["updated"]}[type] ?? [])];
}

function quote(value) {
  const primitiveList = Array.isArray(value) && value.every(x => typeof x !== "object");
  let text = primitiveList ? value.join("|") : value && typeof value === "object" ? JSON.stringify(value) : String(value ?? "");
  // A leading apostrophe keeps user-entered text inert when opened in a spreadsheet.
  if (typeof value === "string" && /^[ \t\r\n]*[=+\-@]/.test(text)) text = "'" + text;
  if (typeof value === "string" && /^'+[ \t\r\n]*[=+\-@]/.test(value)) text = "'" + value;
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function toCSV(type, records) {
  const cols = csvColumns(type);
  return [cols.join(","), ...records.map(r => cols.map(key => quote(r[key])).join(","))].join("\r\n") + "\r\n";
}

export function parseCSV(input) {
  const text = input.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], cell = "", quoted = false, closed = false;
  const finishCell = () => {row.push(cell); cell = ""; closed = false;};
  const finishRow = () => {finishCell(); if (row.some(v => v !== "")) rows.push(row); row = [];};
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {cell += '"'; i++;}
      else if (c === '"') {quoted = false; closed = true;}
      else cell += c;
    } else if (c === ",") finishCell();
    else if (c === "\n" || c === "\r") {
      finishRow();
      if (c === "\r" && text[i + 1] === "\n") i++;
    } else if (closed || (c === '"' && cell)) throw new Error("Unexpected character after a CSV field.");
    else if (c === '"') quoted = true;
    else cell += c;
  }
  if (quoted) throw new Error("The CSV has an unclosed quoted field.");
  if (cell || row.length || closed) finishRow();
  return rows;
}

const aliases = {
  admissions: {name: "title", scholarship: "title", scholarshipname: "title", university: "institution",
    school: "institution", applicationdeadline: "deadline", datecertainty: "certainty", estimatedcost: "cost",
    currencycode: "currency", website: "url", link: "url", requirements: "documents", documentrequirements: "documents",
    applicationstatus: "status"},
  notes: {name: "title", content: "body", markdown: "body", category: "folder"},
  topics: {name: "title", topic: "title", subjectcode: "subject", section: "code", component: "group"}
};

export function decodeCSV(type, text) {
  const [names, ...values] = parseCSV(text);
  if (!names?.length) throw new Error("Include a CSV header row.");
  const key = label => label.toLowerCase().replace(/[^a-z0-9]/g, "");
  const known = Object.fromEntries(csvColumns(type).map(name => [key(name), name]));
  const headers = names.map(name => known[key(name)] || aliases[type]?.[key(name)] || "");
  if (new Set(headers.filter(Boolean)).size !== headers.filter(Boolean).length) throw new Error("The CSV maps two columns to the same field.");
  if (!headers.some(h => h === "title" || h === "date" || h === "topic")) throw new Error("Required CSV column missing. Download the matching template.");
  return values.map((row, index) => {
    if (row.length !== headers.length) throw new Error("CSV data row " + (index + 1) + " has the wrong number of columns.");
    const record = {};
    for (let col = 0; col < row.length; col++) {
      const name = headers[col];
      const raw = row[col];
      if (name && raw !== "") {
        record[name] = ["exceptions", "history"].includes(name) ? JSON.parse(raw) : /^'+[ \t\r\n]*[=+\-@]/.test(raw) ? raw.slice(1) : raw;
      }
    }
    return record;
  });
}

export function jsonText(text) {
  return JSON.parse(text.replace(/^\uFEFF/, ""));
}

export function toMarkdown(note) {
  const meta = JSON.stringify({id: note.id, title: note.title, folder: note.folder, tags: note.tags, updated: note.updated})
    .replaceAll("<", "\\u003C").replaceAll(">", "\\u003E").replaceAll("--", "\\u002D\\u002D");
  return "<!-- waypoint-note " + meta + " -->\n\n" + note.body;
}

export function decodeMarkdown(text, filename = "Imported note.md") {
  const clean = text.replace(/^\uFEFF/, "");
  const match = clean.match(/^<!-- waypoint-note (.+) -->\r?\n\r?\n/);
  if (match) return {...JSON.parse(match[1]), body: clean.slice(match[0].length)};
  return {title: clean.match(/^#\s+(.+)$/m)?.[1]?.trim() || filename.replace(/\.m(?:d|arkdown)$/i, ""),
    folder: "Imported", tags: "", body: clean};
}

export function importRecords(state, type, records, day) {
  if (!collections.includes(type) || !Array.isArray(records) || !records.length) throw new Error("The file contains no records to import.");
  const rows = new Map(state[type].map(r => [r.id, r]));
  const encountered = new Set();
  let created = 0, updated = 0;
  for (const [index, raw] of records.entries()) {
    try {
      const previous = rows.get(raw?.id);
      const changedAt = type === "topics" && previous && raw?.mastery && previous.mastery !== raw.mastery && !("changedAt" in raw) ? {changedAt: day} : {};
      const normalized = normalizeRecord(type, {...previous, ...raw, ...changedAt}, day);
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Expected an object.");
      if (encountered.has(normalized.id)) throw new Error("The file contains a duplicate ID.");
      encountered.add(normalized.id);
      if (rows.has(normalized.id)) updated++;
      else created++;
      rows.set(normalized.id, normalized);
    } catch (error) {throw new Error("Record " + (index + 1) + " · " + error.message);}
  }
  return {state: validateWorkspace({...state, [type]: [...rows.values()]}), created, updated};
}

export function backup(state) {
  return {format: "waypoint-backup", version: 1, exportedAt: new Date().toISOString(), workspace: state};
}

export function readBackup(raw) {
  if (raw?.format !== "waypoint-backup" || raw.version !== 1) throw new Error("Select a Waypoint JSON backup.");
  return validateWorkspace(raw.workspace);
}

const escICS = value => String(value ?? "").replaceAll("\\", "\\\\").replace(/\r\n|\r|\n/g, "\\n").replaceAll(",", "\\,").replaceAll(";", "\\;");
const compactDay = date => date.replaceAll("-", "");
const encoder = new TextEncoder();

function fold(line) {
  let result = "", width = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (width + size > 75) {result += "\r\n "; width = 1;}
    result += char;
    width += size;
  }
  return result;
}

export function makeICS(events, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Waypoint//Personal Workspace//EN", "CALSCALE:GREGORIAN"];
  for (const event of events) {
    const date = compactDay(event.date);
    lines.push("BEGIN:VEVENT", "UID:" + escICS(event.id) + "@waypoint.local", "DTSTAMP:" + stamp,
      "SUMMARY:" + escICS(event.title));
    if (event.time) {
      const [h, m] = event.time.split(":").map(Number);
      const end = h * 60 + m + Math.max(1, event.minutes || 1);
      const endDate = end >= 1440 ? compactDay(shift(event.date, 1)) : date;
      const clock = String(Math.floor(end / 60) % 24).padStart(2, "0") + String(end % 60).padStart(2, "0");
      lines.push("DTSTART:" + date + "T" + event.time.replace(":", "") + "00", "DTEND:" + endDate + "T" + clock + "00");
    } else lines.push("DTSTART;VALUE=DATE:" + date, "DTEND;VALUE=DATE:" + compactDay(shift(event.date, 1)));
    lines.push("DESCRIPTION:" + escICS(event.description));
    if (event.tentative) lines.push("STATUS:TENTATIVE");
    lines.push("END:VEVENT");
  }
  return [...lines.map(fold), "END:VCALENDAR", ""].join("\r\n");
}

export function admissionsICS(records, includeEstimated = false) {
  const events = records.filter(r => r.deadline && (includeEstimated || r.certainty === "Confirmed")).map(r => ({
    id: "admissions-" + r.id, date: r.deadline, title: (r.certainty === "Estimated" ? "[Estimated] " : "") + r.title,
    description: [r.institution, r.certainty + " date", r.url, r.notes].filter(Boolean).join("\n"),
    tentative: r.certainty === "Estimated"
  }));
  return events.length ? makeICS(events) : "";
}
