// Optional browser-level smoke test. Requires Node 22+ and Edge or Chrome.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {existsSync, promises as fs} from "node:fs";
import {once} from "node:events";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {setTimeout as delay} from "node:timers/promises";

const main = fileURLToPath(new URL("../server.py", import.meta.url));
const binary = [process.env.WAYPOINT_BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(p => p && existsSync(p));
if (!binary) throw new Error("Set WAYPOINT_BROWSER to an Edge or Chrome executable.");
const tempRoot = await fs.realpath(os.tmpdir());
const temp = await fs.mkdtemp(path.join(tempRoot, "waypoint-smoke-"));
const profile = path.join(temp, "browser");
const db = path.join(temp, "data");
const downloads = path.join(temp, "downloads");
const screenshotDir = process.env.WAYPOINT_SCREENSHOTS;
const children = [];
let ws;

function launch(command, args) {
  const child = spawn(command, args, {windowsHide: true});
  children.push(child);
  return child;
}

async function until(fn, description) {
  const stop = Date.now() + 12000;
  for (;;) {
    try {const result = await fn(); if (result) return result;}
    catch (error) {if (Date.now() > stop) throw error;}
    if (Date.now() > stop) throw new Error("Timed out: " + description);
    await delay(90);
  }
}

async function server() {
  const child = launch(process.env.WAYPOINT_PYTHON || "python", [main, "--data-dir", db, "--no-browser", "--port", "0"]);
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", c => reject(new Error("Server exited " + c)));
    child.stdout.on("data", buf => {
      const url = buf.toString().match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      if (url) resolve({url, child});
    });
  });
}

async function browser() {
  launch(binary, ["--headless=new", "--remote-debugging-port=0", "--no-first-run",
    "--disable-background-networking", "--disable-sync", "--disable-component-update",
    "--disable-default-apps", "--no-default-browser-check", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
    "--user-data-dir=" + profile, "about:blank"]);
  const port = await until(async () => (await fs.readFile(path.join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0], "browser starting");
  const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
  ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {ws.addEventListener("open", resolve, {once: true}); ws.addEventListener("error", reject, {once: true});});
}

const pending = new Map();
let next = 0;
function cdp(method, params = {}) {
  const id = ++next;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {pending.delete(id); reject(new Error("Browser command timed out: " + method));}, 12000);
    pending.set(id, response => {
      clearTimeout(timer);
      if (response.error) reject(new Error(response.error.message));
      else resolve(response.result);
    });
    ws.send(JSON.stringify({id, method, params}));
  });
}

async function evaluate(fn, ...args) {
  const expression = "(" + fn.toString() + ")(..." + JSON.stringify(args) + ")";
  const reply = await cdp("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true});
  if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
  return reply.result.value;
}

const click = selector => evaluate(s => {
  const element = document.querySelector(s);
  if (!element) throw new Error("Missing " + s);
  element.click();
}, selector);
const fill = (selector, value) => evaluate((s, v) => {
  const e = document.querySelector(s);
  if (!e) throw new Error("Missing " + s);
  e.value = v;
  e.dispatchEvent(new Event("input", {bubbles: true}));
  e.dispatchEvent(new Event("change", {bubbles: true}));
}, selector, value);
const text = selector => evaluate(s => document.querySelector(s)?.textContent || "", selector);
const ready = (selector, expected) => until(async () => (await text(selector)).includes(expected), expected);
const go = async (name, heading) => {
  await evaluate(n => {location.hash = n;}, name);
  await ready("h1", heading);
};
const save = () => click("#modal-form button[type=submit]");
async function selectFile(file) {
  const {root} = await cdp("DOM.getDocument");
  const {nodeId} = await cdp("DOM.querySelector", {nodeId: root.nodeId, selector: "#file"});
  assert.ok(nodeId, "File input is open");
  await cdp("DOM.setFileInputFiles", {files: [file], nodeId});
}
async function downloaded(pattern) {
  const name = await until(async () => (await fs.readdir(downloads)).find(f => pattern.test(f)), "download of " + pattern);
  return path.join(downloads, name);
}
const screenshot = async name => {
  if (!screenshotDir) return;
  await fs.mkdir(screenshotDir, {recursive: true});
  const image = await cdp("Page.captureScreenshot", {format: "png", captureBeyondViewport: false});
  await fs.writeFile(path.join(screenshotDir, name + ".png"), Buffer.from(image.data, "base64"));
};

try {
  const first = await server();
  await browser();
  const errors = [];
  ws.addEventListener("message", event => {
    const reply = JSON.parse(event.data);
    if (reply.id) {pending.get(reply.id)?.(reply); pending.delete(reply.id);}
    if (reply.method === "Runtime.exceptionThrown") errors.push(reply.params.exceptionDetails.text);
  });
  await cdp("Runtime.enable");
  await cdp("Page.enable");
  await cdp("Browser.setDownloadBehavior", {behavior: "allow", downloadPath: downloads});
  await cdp("Emulation.setDeviceMetricsOverride", {width: 1410, height: 950, deviceScaleFactor: 1, mobile: false});
  await cdp("Page.navigate", {url: first.url});
  try {await ready("h1", "Your workspace");}
  catch (error) {
    console.error(await evaluate(() => ({url: location.href, body: document.body?.textContent.slice(0, 500)})), errors);
    throw error;
  }
  await screenshot("clean-overview");

  await click('[data-action="demo"]');
  await ready(".demo-banner", "Fictional demo");
  await ready("#main", "Check motor calibration");
  await screenshot("fictional-overview");
  await click('.demo-banner [data-action="demo"]');
  assert.equal(await text(".demo-banner"), "");

  await click('.head-actions [data-type="tasks"]');
  await fill("#field-title", "Prepare test notes");
  await fill("#field-date", "2026-12-05");
  await fill("#field-minutes", 136);
  await save();
  await ready(".form-error", "136 minutes");
  await fill("#field-minutes", 45);
  await save();
  await ready("#notice", "Task added.");
  await go("planner", "Planner");
  await fill("[data-planner-date]", "2026-12-05");
  await ready("#main", "Prepare test notes");
  await click('[data-action="task-toggle"]');
  await ready("#notice", "Task updated.");
  assert.equal(await evaluate(() => document.querySelector(".tick").getAttribute("aria-pressed")), "true");
  await click('[data-value="week"]');
  await ready("#main", "Export week .ics");
  await screenshot("weekly-planner");

  await go("academics", "Academics");
  await fill("[data-query]", "quadratic");
  await ready("table", "Quadratic equations");
  assert.equal(await evaluate(() => document.querySelectorAll("tbody tr").length), 1);
  await click('[data-action="topic-review"]');
  await fill("#evidence", "Solved a fresh question");
  await save();
  await ready("#notice", "Revision schedule updated.");

  await go("engineering", "Engineering");
  await click('.head-actions [data-type="engineering"]');
  await fill("#field-title", "Proof of concept");
  await fill("#field-kind", "Milestone");
  await fill("#field-track", "Arduino");
  await fill("#field-status", "Done");
  await save();
  await ready("table", "Proof of concept");

  await go("admissions", "Admissions");
  await click('.head-actions [data-action="edit"][data-type="admissions"]');
  await fill("#field-title", "Fictional QA scholarship");
  await fill("#field-deadline", "2027-01-15");
  await save();
  await ready("table", "Estimated");
  await click('[data-value="deadlines"]');
  await ready("table", "Fictional QA scholarship");
  await click('[data-action="collect-import"][data-type="admissions"]');
  const scholarshipFile = path.join(temp, "sample.csv");
  await fs.writeFile(scholarshipFile, "id,title,institution,deadline,certainty\nsmoke-scholarship,Imported sample award,Example Institute,2028-01-15,Confirmed\n");
  await selectFile(scholarshipFile);
  await save();
  await ready("#dialog-title", "Review import");
  await save();
  await ready("table", "Imported sample award");
  await click('[data-action="admissions-ics"]:not([data-estimated])');
  const calendar = await fs.readFile(await downloaded(/^waypoint-admissions\.ics$/), "utf8");
  assert.match(calendar, /SUMMARY:Imported sample award/);
  assert.doesNotMatch(calendar, /Fictional QA scholarship/);

  await go("notes", "Knowledge");
  await click('.head-actions [data-action="edit"][data-type="notes"]');
  await fill("#field-title", "Engineering handover");
  await fill("[data-note-template]", "Experiment");
  await click('[data-action="note-template"]');
  await save();
  await ready(".markdown", "Question and setup");

  await go("analytics", "Analytics");
  await ready("#main", "Long-term activity");
  await go("data", "Settings & data");
  await fill('[data-filter="theme"]', "light");
  await ready("#notice", "Setting saved.");
  assert.equal(await evaluate(() => document.documentElement.dataset.theme), "light");
  await click('[data-action="backup"]');
  const portable = await downloaded(/^waypoint-backup-.+\.json$/);
  await fill('[data-filter="theme"]', "dark");
  await until(async () => await evaluate(() => document.documentElement.dataset.theme) === "dark", "switch to dark theme");
  await click('[data-action="restore"]');
  await selectFile(portable);
  await save();
  await ready("#dialog-title", "Replace this workspace?");
  await save();
  await ready("#notice", "Workspace restored.");
  assert.equal(await evaluate(() => document.documentElement.dataset.theme), "light");
  await click('[data-action="history"]');
  await ready("#dialog", "Daily");
  await click('[data-action="checkpoint"]');
  await ready("#dialog-title", "Replace this workspace?");
  await click(".dialog-foot [data-action=close]");

  await cdp("Emulation.setDeviceMetricsOverride", {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  await go("overview", "Your workspace");
  assert.equal(await evaluate(() => document.documentElement.scrollWidth <= 390), true);
  await click('[data-action="menu"]');
  assert.equal(await evaluate(() => getComputedStyle(document.querySelector(".sidebar")).display !== "none"), true);
  await click('[data-action="menu"]');
  await screenshot("light-mobile");

  const exited = once(first.child, "exit");
  first.child.kill();
  await exited;
  const second = await server();
  await cdp("Page.navigate", {url: second.url + "/#notes"});
  await ready("h1", "Knowledge");
  await ready(".reading", "Engineering handover");
  assert.equal(await evaluate(() => document.documentElement.dataset.theme), "light");
  assert.deepEqual(errors, []);
  console.log("Browser smoke passed: demo, planner limit, review, engineering, admissions CSV and calendar export, notes, analytics, backup and restore, checkpoints, theme, mobile and restart.");
} finally {
  if (ws) ws.close();
  for (const child of children.reverse()) {
    if (child.exitCode !== null || !child.pid) continue;
    const exited = once(child, "exit").catch(() => {});
    child.kill();
    await Promise.race([exited, delay(1500)]);
  }
  const resolved = await fs.realpath(temp).catch(() => "");
  if (resolved && path.dirname(resolved) === tempRoot && path.basename(resolved).startsWith("waypoint-smoke-")) {
    await fs.rm(resolved, {recursive: true, force: true, maxRetries: 5, retryDelay: 200}).catch(error => {
      console.error("Could not remove the isolated smoke-test directory: " + error.message);
    });
  }
}
