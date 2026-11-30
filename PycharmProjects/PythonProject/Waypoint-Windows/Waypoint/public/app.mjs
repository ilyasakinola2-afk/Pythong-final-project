import {fictionalState, initialState, mastery, noteTemplates} from "./data.mjs";
import {admissionDeadlines, changeOccurrence, dayTasks, defaults, definitions, INTERVALS, localDay, putRecord,
  removeRecord, reviewTopic, shift, validateWorkspace, weekStart} from "./model.mjs";
import {admissionsICS, backup, decodeCSV, decodeMarkdown, importRecords, importTypes,
  jsonText, makeICS, readBackup, toCSV, toMarkdown} from "./formats.mjs";
import {action, attr, dateText, esc, formFields, icon, line, longDate, optionList, readFields} from "./ui.mjs";
import {pages, views} from "./views.mjs";

const root = document.querySelector("#app");
const dialog = document.querySelector("#dialog");
const notice = document.querySelector("#notice");
const pageName = () => pages.some(([key]) => key === location.hash.slice(1)) ? location.hash.slice(1) : "overview";
let saved, demoData, revision, busy = false, toastTimer, dialogSubmit, returnFocus, savedView;
const ctx = {page: pageName(), today: localDay(), tab: "", date: localDay(), filters: {}, query: "", note: "", demo: false, menu: false};
const active = () => ctx.demo ? demoData : saved;

async function request(path, options) {
  const r = await fetch(path, options);
  const body = await r.json();
  if (!r.ok) throw new Error(body.error || "The local server returned an error.");
  return body;
}

async function persist(data, checkpoint = false) {
  const state = validateWorkspace(data);
  if (ctx.demo) {demoData = state; return;}
  const result = await request("/api/state", {method: "PUT", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({revision, state, checkpoint})});
  saved = state;
  revision = result.revision;
}

function tell(message, error = false) {
  clearTimeout(toastTimer);
  notice.textContent = message;
  notice.className = "notice visible" + (error ? " error-notice" : "");
  toastTimer = setTimeout(() => {notice.className = "notice";}, error ? 8000 : 3500);
}

function render(keep = false) {
  if (!active()) return;
  ctx.today = localDay();
  const data = active();
  document.documentElement.dataset.theme = data.settings.theme;
  const focused = keep ? document.activeElement : null;
  const field = focused?.dataset.filter;
  const query = focused?.hasAttribute("data-query");
  const actionName = focused?.dataset.action;
  const actionId = focused?.dataset.id;
  const actionValue = focused?.dataset.value;
  const actionDate = focused?.dataset.date;
  const position = query ? focused.selectionStart : null;
  const pageTitle = pages.find(([key]) => key === ctx.page)[1];
  const nav = pages.map(([key, label, symbol]) => '<a href="#' + key + '" class="nav-item' + (ctx.page === key ? " selected" : "") +
    '"' + (ctx.page === key ? ' aria-current="page"' : "") + '>' + icon(symbol) + '<span>' + esc(label) + '</span></a>').join("");
  root.innerHTML = '<div class="shell' + (ctx.menu ? " menu-open" : "") + '"><aside class="sidebar" id="sidebar"><a href="#overview" class="brand">' +
    '<img src="/favicon.svg" alt="" width="35" height="35"><div><strong>Waypoint</strong><span>Personal workspace</span></div></a>' +
    '<nav aria-label="Workspace">' + nav + '</nav><div class="sidebar-bottom"><span class="connection"><i></i>' +
    (ctx.demo ? "Fictional demo" : "Local workspace") + '</span><span>v1.0</span></div></aside><div class="workspace">' +
    '<header class="topbar"><div class="crumb">' +
    action("Menu", "menu", 'aria-controls="sidebar" aria-expanded="' + ctx.menu + '"', "button small menu-toggle", "menu") +
    '<span>Workspace</span><span aria-hidden="true">/</span><strong>' + esc(pageTitle) + '</strong></div><div class="controls">' +
    action("Search", "global-search", 'aria-keyshortcuts="Control+k Meta+k"', "button small top-search", "search") +
    action(data.settings.theme === "dark" ? "Light mode" : "Dark mode", "theme", "", "button small quiet theme-toggle",
      data.settings.theme === "dark" ? "sun" : "moon") + '</div></header>' +
    '<main id="main" class="main" tabindex="-1">' + (ctx.demo ? '<div class="demo-banner"><strong>Fictional demo</strong>' +
      '<span>Changes here are temporary and separate from your workspace.</span>' +
      action("Leave demo", "demo", "", "button small") + '</div>' : "") +
    views[ctx.page](data, ctx) + '</main></div></div>';
  if (field) document.querySelector('[data-filter="' + CSS.escape(field) + '"]')?.focus({preventScroll: true});
  else if (query) {
    const input = document.querySelector("[data-query]");
    input?.focus({preventScroll: true});
    if (position !== null) input?.setSelectionRange(position, position);
  } else if (actionName) {
    const selector = '[data-action="' + CSS.escape(actionName) + '"]' +
      (actionId ? '[data-id="' + CSS.escape(actionId) + '"]' : "") +
      (actionValue ? '[data-value="' + CSS.escape(actionValue) + '"]' : "") +
      (actionDate ? '[data-date="' + CSS.escape(actionDate) + '"]' : "");
    document.querySelector(selector)?.focus({preventScroll: true});
  } else if (focused?.hasAttribute("data-planner-date")) {
    document.querySelector("[data-planner-date]")?.focus({preventScroll: true});
  }
  document.title = pageTitle + " · Waypoint";
}

function route() {
  ctx.page = pageName();
  Object.assign(ctx, {tab: "", filters: {}, query: "", menu: false});
  render();
  window.scrollTo(0, 0);
  document.querySelector("#main")?.focus({preventScroll: true});
}

window.addEventListener("hashchange", () => {if (location.hash !== "#main") route();});
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  document.querySelector("#main")?.focus();
});

function modal(title, description, contents, submitText, submit, footer = "") {
  if (!dialog.open) returnFocus = document.activeElement;
  dialog.innerHTML = '<div class="dialog-head"><div><h2 id="dialog-title">' + esc(title) +
    '</h2>' + (description ? '<p>' + esc(description) + '</p>' : "") +
    '</div><button class="icon-button" type="button" aria-label="Close" data-action="close">' + icon("close", 19) +
    '</button></div><form id="modal-form"><div class="dialog-body">' + contents +
    '<p class="form-error" role="alert" hidden></p></div><footer class="dialog-foot"><div>' + footer +
    '</div><div class="controls">' + action(submit ? "Cancel" : "Close", "close") +
    (submit ? '<button type="submit" class="button primary">' + esc(submitText) + '</button>' : "") + '</div></footer></form>';
  dialogSubmit = submit;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector(".dialog-body input:not([type=checkbox]), .dialog-body select, .dialog-body textarea, .icon-button")?.focus();
}

function close() {
  if (!dialog.open) return;
  dialog.close();
  returnFocus?.focus({preventScroll: true});
}

function dialogError(error) {
  const el = dialog.querySelector(".form-error");
  if (!el) return tell(error.message, true);
  el.hidden = false;
  el.textContent = error.message;
  el.scrollIntoView({block: "nearest"});
}

async function commit(state, message, checkpoint = false) {
  await persist(state, checkpoint);
  if (dialog.open) close();
  render(true);
  tell(message);
}

function editor(type, id, prefill = {}) {
  const data = active();
  const item = id ? data[type].find(r => r.id === id) : null;
  if (id && !item) throw new Error("That record is unavailable.");
  const dated = ["sessions", "mistakes", "assessments", "reviews"];
  const record = item ?? {...defaults[type], ...(dated.includes(type) ? {date: ctx.today} : {}),
    ...(type === "tasks" ? {date: ctx.page === "planner" ? ctx.date : ctx.today} : {}),
    ...(type === "rules" ? {start: ctx.date, weekdays: []} : {}), ...prefill};
  const label = definitions[type].label;
  const hint = type === "topics" ? "Choose mastery based on the evidence you can reproduce independently." :
    type === "tasks" ? "Leave the scheduled date blank to put this task in your inbox." :
    type === "admissions" ? "Mark a date Confirmed when you have a source. Use Estimated when it may change." :
    type === "sessions" ? "The default duration is 45 minutes. Question counts are optional." :
    type === "engineering" ? "Use prerequisites to record work that must be completed first." : "";
  modal((item ? "Edit " : "Add ") + label.toLowerCase(), hint,
    '<div class="form-grid">' + formFields(type, record, data) + '</div>', "Save",
    async form => {
      await commit(putRecord(active(), type, {...(item ? {id} : {}), ...readFields(form, type)}, ctx.today), item ? "Changes saved." : label + " added.");
    },
    item ? action("Delete", "delete", 'data-type="' + type + '" data-id="' + attr(id) + '"', "button danger") : "");
}

function topicReview(id) {
  const topic = active().topics.find(t => t.id === id);
  if (!topic) throw new Error("That topic is unavailable.");
  const label = mastery.find(m => m[0] === topic.mastery)[1];
  modal("Review " + topic.title, "Mastery: " + label + " · Next review: " + (topic.due ? dateText(topic.due, true) : "Unscheduled") +
    " · Current interval: " + INTERVALS[topic.stage] + " days.",
    '<div class="form-grid"><div class="field wide"><label for="outcome">Retrieval result</label><select id="outcome" name="outcome">' +
    optionList([["steady", "Keep this interval"], ["again", "Review again tomorrow"], ["advance", "Increase the interval after a due review"]], "steady") +
    '</select></div><div class="field wide"><label for="evidence">Evidence (optional)</label><textarea id="evidence" name="evidence" rows="4" maxlength="4000"></textarea></div></div>',
    "Save review", async form => {
      const values = new FormData(form);
      await commit(reviewTopic(active(), id, values.get("outcome"), ctx.today, values.get("evidence")), "Revision schedule updated.");
    }, action("Log study separately", "edit", 'data-type="sessions" data-topic="' + attr(id) + '"', "button small"));
}

function occurrence(id, date) {
  const item = dayTasks(active(), date).find(t => t.ruleId === id);
  if (!item) throw new Error("That occurrence is unavailable.");
  modal(item.title, longDate(date) + " · Changes apply to this occurrence.", '<div class="form-grid"><div class="field wide">' +
    '<label for="move-to">Move this occurrence to</label><input id="move-to" type="date" name="move-to" required value="' + attr(date) +
    '"></div></div>', "Move occurrence", async form => {
      const newDay = new FormData(form).get("move-to");
      if (newDay === date) throw new Error("Choose a different day.");
      await commit(changeOccurrence(active(), id, date, "move", newDay), "Occurrence rescheduled.");
    }, action("Skip this day", "skip-occurrence", 'data-id="' + attr(id) + '" data-date="' + attr(date) + '"', "button danger") +
    " " + edit("rules", id, "Edit series", "button quiet small"));
}

function download(filename, text, format = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], {type: format + ";charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const json = value => JSON.stringify(value, null, 2) + "\n";
const filename = value => value.replace(/[^\p{L}\p{N}._ -]/gu, "-").slice(0, 80).trim() || "note";
const fileField = (accept, multiple = false) => '<div class="field"><label for="file">Choose ' +
  (multiple ? "file(s)" : "file") + '</label><input id="file" type="file" name="file" accept="' + accept + '" required' +
  (multiple ? " multiple" : "") + '></div>';
const ensureSize = files => {
  if (files.reduce((n, f) => n + f.size, 0) > 24 * 1024 * 1024) throw new Error("Choose files under 24 MB in total.");
};

function recordImport(type) {
  const label = importTypes[type];
  const replaceControl = type === "topics" ? '<label class="checkfield"><input type="checkbox" name="replace-catalog">Replace the entire topic catalog</label>' : "";
  modal("Import " + label.toLowerCase(), type === "notes" ? "Choose Markdown files or one CSV or JSON file." :
    "Choose a CSV or JSON file. Download the template in Settings & data for the accepted fields.",
    fileField(type === "notes" ? ".csv,.json,.md,.markdown" : ".csv,.json", type === "notes") + replaceControl, "Preview import", async form => {
      const files = [...form.querySelector('input[type="file"]').files];
      ensureSize(files);
      const rows = [];
      if (files.length > 1 && !files.every(f => /\.m(?:d|arkdown)$/i.test(f.name))) throw new Error("Import one CSV or JSON file at a time.");
      for (const file of files) {
        const text = await file.text();
        if (/\.csv$/i.test(file.name)) rows.push(...decodeCSV(type, text));
        else if (/\.json$/i.test(file.name)) {
          const parsed = jsonText(text);
          const records = Array.isArray(parsed) ? parsed : parsed?.records;
          if (!Array.isArray(records) || (parsed?.collection && parsed.collection !== type)) throw new Error("Use a JSON array or the matching collection export.");
          rows.push(...records);
        } else if (type === "notes" && /\.m(?:d|arkdown)$/i.test(file.name)) rows.push(decodeMarkdown(text, file.name));
        else throw new Error("That file type cannot be imported here.");
      }
      const data = active();
      const replace = Boolean(form.elements["replace-catalog"]?.checked);
      const {state, created, updated} = importRecords(replace ? {...data, topics: []} : data, type, rows, ctx.today);
      const description = replace ? 'The incoming ' + created + ' topics will replace all ' + data.topics.length + ' existing topics.' :
        '<strong>' + created + '</strong> new and <strong>' + updated + '</strong> matching records to update. Existing fields are kept when absent from the file.';
      modal("Review import", label, '<p>' + description + '</p>', "Apply import", async () => commit(state, "Import saved.", replace));
    }, action("Download CSV template", "template-export", 'data-type="' + type + '"', "button small"));
}

function confirmRestore(state, source) {
  modal("Replace this workspace?", source, '<p>Restoring will replace the current records and settings. The local workspace saves a checkpoint before applying the restore.</p>',
    "Restore workspace", async () => commit(state, "Workspace restored.", true));
}

function globalSearch() {
  modal("Search workspace", "Find tasks, topics, work records, admissions entries and notes.",
    '<div class="field"><label for="find">Search term</label><input type="search" id="find" data-global-query autocomplete="off"></div>' +
    '<div id="find-results" class="rows" aria-live="polite"></div>');
}

function updateFind(value) {
  const result = dialog.querySelector("#find-results");
  const q = value.trim().toLowerCase();
  if (!q) {result.innerHTML = ""; return;}
  const groups = ["tasks", "topics", "projects", "engineering", "admissions", "notes"];
  const found = groups.flatMap(type => active()[type].filter(r => [r.title, r.notes, r.body, r.institution]
    .some(a => a?.toLowerCase().includes(q))).map(r => ({r, type}))).slice(0, 16);
  result.innerHTML = found.length ? found.map(({r, type}) => line(esc(r.title), esc(definitions[type].label), edit(type, r.id, "Open"))).join("") :
    '<p class="muted">No matching records.</p>';
}

const actions = {
  close,
  menu: () => {ctx.menu = !ctx.menu; render(true);},
  tab: ({value}) => {ctx.tab = value; ctx.query = ""; ctx.filters = {}; render(true);},
  "date-step": ({value}) => {ctx.date = shift(ctx.date, Number(value) * (ctx.tab === "week" ? 7 : 1)); render(true);},
  "date-today": () => {ctx.date = localDay(); render(true);},
  "day-open": ({date}) => {ctx.date = date; ctx.tab = "day"; render();},
  theme: async () => settingsChange("theme", active().settings.theme === "dark" ? "light" : "dark"),
  demo: () => {
    if (ctx.demo) {
      ctx.demo = false;
      demoData = undefined;
      Object.assign(ctx, savedView);
    } else {
      savedView = {tab: ctx.tab, date: ctx.date, filters: ctx.filters, query: ctx.query, note: ctx.note};
      ctx.demo = true;
      demoData = fictionalState(ctx.today, shift);
      demoData.settings.theme = saved.settings.theme;
      ctx.tab = ""; ctx.filters = {}; ctx.query = ""; ctx.note = "";
    }
    if (ctx.page !== "overview") location.hash = "overview";
    else {ctx.tab = ""; ctx.filters = {}; ctx.query = ""; render();}
  },
  edit: ({type, id, date, inbox, topic, folder}) => editor(type, id, {
    ...(date || inbox ? {date: inbox ? "" : date} : {}), ...(topic ? {topic} : {}), ...(folder ? {folder} : {})
  }),
  delete: ({type, id}) => {
    const r = active()[type].find(record => record.id === id);
    modal("Delete " + definitions[type].label.toLowerCase() + "?", r.title || dateText(r.date, true),
      "<p>This removes the record from the workspace.</p>", "Delete record",
      async () => commit(removeRecord(active(), type, id), "Record deleted."));
  },
  "topic-review": ({id}) => topicReview(id),
  "task-toggle": async ({id, date, rule}) => {
    const data = active();
    const task = data.tasks.find(r => r.id === id);
    const next = rule ? changeOccurrence(data, id, date, "toggle") : putRecord(data, "tasks", {id, done: !task.done}, ctx.today);
    await commit(next, "Task updated.");
  },
  occurrence: ({id, date}) => occurrence(id, date),
  "skip-occurrence": async ({id, date}) => commit(changeOccurrence(active(), id, date, "skip"), "Occurrence skipped."),
  "note-open": ({id}) => {ctx.note = id; render(true);},
  "note-template": () => {
    const template = dialog.querySelector("[data-note-template]").value;
    const field = dialog.querySelector("#field-body");
    if (!template) return;
    field.value += (field.value ? "\n\n" : "") + noteTemplates[template];
    field.focus();
  },
  "note-md": ({id}) => {
    const n = active().notes.find(r => r.id === id);
    download(filename(n.title) + ".md", toMarkdown(n), "text/markdown");
  },
  "global-search": globalSearch,
  "admissions-ics": ({estimated}) => {
    const text = admissionsICS(admissionDeadlines(active()), Boolean(estimated));
    if (!text) return tell("No matching admissions dates to export.");
    download("waypoint-admissions.ics", text, "text/calendar");
  },
  "planner-ics": () => {
    const start = weekStart(ctx.date);
    const events = Array.from({length: 7}, (_, i) => shift(start, i)).flatMap(date =>
      dayTasks(active(), date).map(t => ({id: "plan-" + (t.ruleId ? t.ruleId + "-" + date : t.id), title: t.title, date,
        time: t.time, minutes: t.minutes, description: [t.category, t.notes].filter(Boolean).join("\n")})));
    if (!events.length) return tell("There are no activities in this week.");
    download("waypoint-week-" + start + ".ics", makeICS(events), "text/calendar");
  },
  "collect-import": ({type}) => recordImport(type),
  "collect-export": ({type, format}) => download("waypoint-" + type + "." + format,
    format === "csv" ? "\uFEFF" + toCSV(type, active()[type]) : json({collection: type, records: active()[type]}),
    format === "csv" ? "text/csv" : "application/json"),
  "template-export": ({type}) => download("waypoint-" + type + "-template.csv", toCSV(type, []), "text/csv"),
  backup: () => download("waypoint-" + (ctx.demo ? "fictional-" : "") + "backup-" + ctx.today + ".json", JSON.stringify(backup(active())) + "\n", "application/json"),
  restore: () => modal("Restore a backup", "Select a Waypoint workspace backup exported as JSON.", fileField(".json"), "Check file",
    async form => {
      const file = form.querySelector('input[type="file"]').files[0];
      ensureSize([file]);
      confirmRestore(readBackup(jsonText(await file.text())), file.name);
    }),
  history: async () => {
    if (ctx.demo) return tell("Leave the demo to view your workspace checkpoints.");
    const records = await request("/api/history");
    modal("Local checkpoints", "Waypoint keeps daily snapshots when records change and a snapshot before each restore.",
      records.length ? '<div class="rows">' + records.map(r => line(esc(r.reason), esc(new Date(r.created).toLocaleString()),
        action("Inspect", "checkpoint", 'data-id="' + r.id + '"', "button small"))).join("") + '</div>' :
        '<p>No checkpoints are available yet.</p>');
  },
  checkpoint: async ({id}) => confirmRestore(validateWorkspace(await request("/api/history/" + Number(id))), "Local checkpoint #" + id)
};

async function settingsChange(key, value) {
  await persist({...active(), settings: {...active().settings, [key]: value}});
  render(true);
  tell("Setting saved.");
}

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button || busy) return;
  const handle = actions[button.dataset.action];
  if (!handle) return;
  event.preventDefault();
  busy = true;
  try {await handle(button.dataset);}
  catch (error) {if (dialog.open) dialogError(error); else tell(error.message, true);}
  finally {busy = false;}
});

dialog.addEventListener("submit", async event => {
  event.preventDefault();
  if (!dialogSubmit || busy) return;
  const button = event.submitter;
  if (button) button.disabled = true;
  busy = true;
  try {await dialogSubmit(event.target);}
  catch (error) {dialogError(error);}
  finally {busy = false; if (button) button.disabled = false;}
});

dialog.addEventListener("cancel", event => {
  event.preventDefault();
  if (!busy) close();
});

document.addEventListener("input", event => {
  if (event.target.hasAttribute("data-query")) {ctx.query = event.target.value; render(true);}
  else if (event.target.hasAttribute("data-global-query")) updateFind(event.target.value);
});

document.addEventListener("change", async event => {
  const key = event.target.dataset.filter;
  if (key === "route" || key === "theme") {
    if (busy) return;
    busy = true;
    try {await settingsChange(key, event.target.value);}
    catch (error) {render(); tell(error.message, true);}
    finally {busy = false;}
  } else if (key) {
    ctx.filters[key] = event.target.value;
    if (key === "subject") delete ctx.filters.group;
    render(true);
  } else if (event.target.hasAttribute("data-planner-date") && /^\d{4}-\d\d-\d\d$/.test(event.target.value)) {
    const day = event.target.value;
    if (day >= "1900-01-01" && day <= "9998-12-31") {ctx.date = day; render(true);}
  }
});

document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !dialog.open && active()) {
    event.preventDefault();
    globalSearch();
  }
});

async function start() {
  try {
    const result = await request("/api/state");
    revision = result.revision;
    if (result.state) saved = validateWorkspace(result.state);
    else {
      saved = initialState();
      try {await persist(saved);}
      catch (error) {
        const latest = await request("/api/state");
        if (!latest.state) throw error;
        saved = validateWorkspace(latest.state);
        revision = latest.revision;
      }
    }
    render();
    window.setInterval(() => {
      if (localDay() !== ctx.today && !dialog.open) render(true);
    }, 30000);
  } catch (error) {
    root.innerHTML = '<main class="boot"><h1>Waypoint could not open</h1><p>' + esc(error.message) +
      '</p><p>Check that the Waypoint launcher window is running, then reload this page.</p><a href="/">Reload Waypoint</a></main>';
  }
}

start();
