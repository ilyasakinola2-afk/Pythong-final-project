import {writeFile} from "node:fs/promises";
import {fictionalState} from "../public/data.mjs";
import {backup, importTypes, toCSV, toMarkdown} from "../public/formats.mjs";
import {shift, validateWorkspace} from "../public/model.mjs";

const demo = validateWorkspace(fictionalState("2026-12-01", shift));
const workspace = backup(demo);
workspace.exportedAt = "2026-12-01T00:00:00.000Z";
const save = (name, source) => writeFile(new URL("../" + name, import.meta.url), source, "utf8");
const json = value => JSON.stringify(value, null, 2) + "\n";
await Promise.all([
  ...Object.keys(importTypes).map(key => save("templates/" + key + ".csv", toCSV(key, []))),
  save("samples/fictional-workspace.json", json(workspace)),
  save("samples/fictional-scholarships.csv", toCSV("admissions", demo.admissions.filter(r => r.kind === "Scholarship"))),
  save("samples/fictional-notes.json", json({collection: "notes", records: demo.notes})),
  save("samples/fictional-note.md", toMarkdown(demo.notes[0]))
]);
