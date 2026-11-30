import {noteFolders, noteTemplates} from "./data.mjs";
import {days, definitions, safeUrl} from "./model.mjs";

const paths = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  book: '<path d="M12 6a8 8 0 0 0-9-2v15a8 8 0 0 1 9 2m0-15a8 8 0 0 1 9-2v15a8 8 0 0 0-9 2m0-15v15"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
  cap: '<path d="M2 9.5 12 4l10 5.5L12 15 2 9.5Zm4 2.3v5.7a11 11 0 0 0 12 0v-5.7m4-2.3v7"/>',
  note: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7M8 14h8m-8 3h6"/>',
  chart: '<path d="M3 3v18h18M8 17v-5m5 5V8m5 9V5"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 2 3.6 3 8 3s8-1 8-3V5m-16 7v7c0 2 3.6 3 8 3s8-1 8-3v-7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  flag: '<path d="M5 21V4m0 1c5-5 9 4 15 0v10c-6 4-10-5-15 0"/>',
  folder: '<path d="M3 7V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/>'
};
export const icon = (name, size = 19) => '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || "") + "</svg>";
export const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
export const attr = esc;
export const action = (label, name, attrs = "", style = "button", symbol = "") =>
  '<button type="button" class="' + style + '" data-action="' + name + '" ' + attrs + '>' + (symbol ? icon(symbol, 16) : "") + esc(label) + '</button>';
export const go = (label, page, style = "button") => '<a class="' + style + '" href="#' + page + '">' + esc(label) + '</a>';
export const add = (label, type, extra = "") => action(label, "edit", 'data-type="' + type + '" ' + extra, "button primary", "plus");
export const edit = (type, id, label = "Edit", style = "button small") => action(label, "edit", 'data-type="' + type + '" data-id="' + attr(id) + '"', style);
export const empty = (title, description, controls = "") => '<div class="empty"><div class="empty-icon">' + icon("compass", 21) + '</div><strong>' + esc(title) + '</strong><p>' + esc(description) + '</p>' + controls + '</div>';
export const chip = (text, color = "neutral") => '<span class="chip ' + color + '">' + esc(text) + '</span>';
export const panel = (title, body, headerActions = "", css = "") => '<section class="panel ' + css + '"><header class="panel-head"><h2>' + esc(title) + '</h2>' + headerActions + '</header>' + body + '</section>';
export const intro = (title, detail, actions = "") => '<header class="page-head"><div><h1>' + esc(title) + '</h1>' + (detail ? '<p>' + esc(detail) + '</p>' : '') + '</div><div class="head-actions">' + actions + '</div></header>';

const display = (date, opts) => new Intl.DateTimeFormat("en", {...opts, timeZone:"UTC"}).format(new Date(date + "T12:00:00Z"));
export const dateText = (d, year = false) => d ? display(d, {month:"short", day:"numeric", ...(year ? {year:"numeric"} : {})}) : "—";
export const longDate = d => display(d, {weekday:"long", month:"long", day:"numeric", year:"numeric"});
export const brief = d => display(d, {weekday:"short"});
export const minutesText = value => value < 60 ? value + " min" : Math.floor(value / 60) + "h" + (value % 60 ? " " + (value % 60) + "m" : "");
export const line = (title, meta = "", right = "", lead = "") => '<div class="row">' + (lead ? '<div class="row-lead">' + lead + '</div>' : '') + '<div class="row-main"><strong>' + title + '</strong>' + (meta ? '<div class="row-meta">' + meta + '</div>' : '') + '</div>' + (right ? '<div class="row-actions">' + right + '</div>' : '') + '</div>';
export const table = (headers, rows) => '<div class="table-scroll" tabindex="0" aria-label="Scrollable table"><table><thead><tr>' +
  headers.map(h => '<th scope="col">' + esc(h) + '</th>').join("") + '</tr></thead><tbody>' + rows.map(r =>
    '<tr>' + r.map((c, i) => i === 0 ? '<th scope="row">' + c + '</th>' : '<td>' + c + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>';
export const anchor = (url, text) => safeUrl(url) ?
  '<a href="' + attr(safeUrl(url)) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>' : "";
export const search = (value, label = "Search records") => '<label class="search">' + icon("search", 17) +
  '<input type="search" data-query="1" aria-label="' + attr(label) + '" placeholder="' + attr(label) + '" value="' + attr(value) + '"></label>';
export const select = (label, key, values, current) => '<label class="filter"><span>' + esc(label) +
  '</span><select data-filter="' + key + '">' + optionList(values, current) + '</select></label>';
export const tabs = (values, current) => '<div class="tabs" aria-label="Views">' + values.map(([key, label]) =>
  action(label, "tab", 'data-value="' + key + '" aria-pressed="' + (key === current) + '"', "tab" + (key === current ? " current" : ""))).join("") + '</div>';
export const tagList = (...parts) => parts.filter(Boolean).join(" <span aria-hidden=\"true\">·</span> ");
export const optionList = (values, current) => values.map(entry => {
  const [value, label] = Array.isArray(entry) ? entry : [entry, entry];
  return '<option value="' + attr(value) + '"' + (String(current) === String(value) ? " selected" : "") + '>' + esc(label) + '</option>';
}).join("");
export const bar = (value, color = "mint") => '<div class="meter ' + color + '" aria-hidden="true"><span style="width:' + Math.max(0, Math.min(100, value || 0)) + '%"></span></div>';

export function formFields(type, record, data) {
  return definitions[type].fields.map(field => fieldHTML(field, record, data, type)).join("");
}

function fieldHTML(field, record, data, type) {
  const {key, label, input, target, required, min, max, step, large} = field;
  const value = record[key] ?? "";
  const attrs = ' name="' + key + '" id="field-' + key + '"' + (required ? " required" : "");
  if (input === "checkbox") return '<label class="checkfield"><input type="checkbox"' + attrs +
    (value ? ' checked' : '') + '><span>' + esc(label) + '</span></label>';
  if (input === "weekdays" || input === "multiref") {
    const choices = input === "weekdays" ? days.map((d, i) => [i, d]) :
      data[target].filter(r => r.id !== record.id).map(r => [r.id, r.title + " · " + r.track]);
    return '<fieldset class="field wide"><legend>' + esc(label) + '</legend><div class="choices">' +
      choices.map(([id, name]) => '<label class="checkfield"><input type="checkbox" name="' + key + '" value="' + attr(id) +
        '"' + (value.includes(id) ? " checked" : "") + '><span>' + esc(name) + '</span></label>').join("") +
      (!choices.length ? '<span class="muted">Add another engineering record to choose a prerequisite.</span>' : '') + '</div></fieldset>';
  }
  let control;
  if (input === "textarea") control = '<textarea' + attrs + ' rows="' + (large ? "12" : "4") +
    '" maxlength="200000">' + esc(value) + '</textarea>';
  else if (input === "select" || input === "ref") {
    const choices = input === "select" ? field.values : data[target].map(r =>
      [r.id, target === "topics" ? r.subject + " · " + (r.code || r.group) + " · " + r.title : r.title]);
    const list = [["", required ? "Choose…" : "None"], ...choices];
    control = '<select' + attrs + '>' + optionList(list, value) + '</select>';
  } else {
    const limits = input === "number" ? ' min="' + min + '" max="' + max + '" step="' + step + '"' :
      input === "text" || input === "url" ? ' maxlength="1000"' : "";
    const suggestions = type === "notes" && key === "folder" ? ' list="folder-suggestions"' : "";
    control = '<input type="' + input + '"' + attrs + limits + suggestions + ' value="' + attr(value) + '">';
    if (suggestions) control += '<datalist id="folder-suggestions">' +
      [...new Set([...noteFolders, ...data.notes.map(n => n.folder)])].map(f => '<option value="' + attr(f) + '">').join("") + '</datalist>';
  }
  const template = type === "notes" && key === "body" ? '<div class="controls note-tools"><select data-note-template aria-label="Note template">' +
    optionList([["", "Choose template…"], ...Object.keys(noteTemplates)], "") +
    '</select>' + action("Insert template", "note-template", "", "button small") + '</div>' : "";
  return '<div class="field' + (input === "textarea" || key === "title" ? " wide" : "") + '"><label for="field-' + key +
    '">' + esc(label) + (required ? ' <span class="required" aria-hidden="true">*</span>' : '') + '</label>' + template + control + '</div>';
}

export function readFields(form, type) {
  const data = new FormData(form);
  return Object.fromEntries(definitions[type].fields.map(f => [f.key,
    f.input === "checkbox" ? data.has(f.key) : ["multiref", "weekdays"].includes(f.input) ? data.getAll(f.key) : data.get(f.key)]));
}

export function previewMarkdown(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const result = [];
  let buffer = [], fence = "";
  const inline = source => esc(source).replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  for (const line of lines) {
    const marker = line.match(/^\s*([~]{3,}|[\x60]{3,})/);
    if (marker) {
      if (fence) {result.push("<pre><code>" + esc(buffer.join("\n")) + "</code></pre>"); buffer = []; fence = "";}
      else fence = marker[1];
    } else if (fence) buffer.push(line);
    else if (/^#{1,6} /.test(line)) {
      const depth = Math.max(3, Math.min(6, line.indexOf(" ") + 1));
      result.push("<h" + depth + ">" + inline(line.replace(/^#+ /, "")) + "</h" + depth + ">");
    } else if (/^[-*] /.test(line)) result.push('<p class="md-bullet">' + inline(line.slice(2)) + '</p>');
    else if (line.trim()) result.push("<p>" + inline(line) + "</p>");
  }
  if (fence) result.push("<pre><code>" + esc(buffer.join("\n")) + "</code></pre>");
  return result.join("") || '<p class="muted">This note is empty.</p>';
}
