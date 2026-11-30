"""Waypoint's loopback web server and transactional SQLite store."""
from contextlib import closing
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import argparse
import json
import mimetypes
import sqlite3
import threading
import webbrowser

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "public"
LIMIT = 24 * 1024 * 1024
COLLECTIONS = {
    "topics", "sessions", "mistakes", "assessments", "projects", "engineering",
    "admissions", "tasks", "rules", "reviews", "goals", "notes",
}


def utc_now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def encode(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":"))


def validate(state):
    if (not isinstance(state, dict) or state.get("version") != 1
            or not isinstance(state.get("settings"), dict)):
        raise ValueError("This file is not a Waypoint version 1 workspace.")
    settings = state["settings"]
    if (settings.get("theme") not in {"dark", "light"}
            or settings.get("route") not in {"all", "mechanics", "statistics"}):
        raise ValueError("Invalid workspace settings.")
    for key in COLLECTIONS:
        items = state.get(key)
        if not isinstance(items, list):
            raise ValueError(f"Missing or invalid {key} collection.")
        ids = set()
        for item in items:
            if not isinstance(item, dict) or not isinstance(item.get("id"), str) or not item["id"]:
                raise ValueError(f"Invalid record in {key}.")
            if item["id"] in ids:
                raise ValueError(f"Duplicate record ID in {key}.")
            ids.add(item["id"])


class Conflict(Exception):
    pass


class Store:
    def __init__(self, directory):
        directory.mkdir(parents=True, exist_ok=True)
        self.path = directory / "waypoint.sqlite3"
        with closing(self.connect()) as db, db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS workspace (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    revision INTEGER NOT NULL, payload TEXT
                );
                INSERT OR IGNORE INTO workspace VALUES (1, 0, NULL);
                CREATE TABLE IF NOT EXISTS checkpoints (
                    id INTEGER PRIMARY KEY, created TEXT NOT NULL,
                    reason TEXT NOT NULL, payload TEXT NOT NULL
                );
            """)

    def connect(self):
        return sqlite3.connect(self.path, timeout=6)

    def read(self):
        with closing(self.connect()) as db:
            revision, payload = db.execute("SELECT revision, payload FROM workspace").fetchone()
        return {"revision": revision, "state": json.loads(payload) if payload else None}

    def save(self, expected, state, checkpoint=False):
        validate(state)
        payload = encode(state)
        if len(payload.encode("utf-8")) > LIMIT - 1024:
            raise ValueError("Workspace exceeds the 24 MB storage limit.")
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            revision, previous = db.execute("SELECT revision, payload FROM workspace").fetchone()
            if expected != revision:
                raise Conflict("This workspace changed in another tab. Reload and try again.")
            created = utc_now()
            already_today = db.execute(
                "SELECT 1 FROM checkpoints WHERE reason = 'Daily' AND substr(created, 1, 10) = ?",
                (created[:10],),
            ).fetchone()
            if previous and (checkpoint or not already_today):
                db.execute(
                    "INSERT INTO checkpoints(created, reason, payload) VALUES (?, ?, ?)",
                    (created, "Before restore" if checkpoint else "Daily", previous),
                )
                db.execute("""
                    DELETE FROM checkpoints WHERE id NOT IN
                        (SELECT id FROM checkpoints ORDER BY id DESC LIMIT 30)
                """)
            db.execute("UPDATE workspace SET revision = ?, payload = ? WHERE id = 1",
                       (revision + 1, payload))
        return {"revision": revision + 1}

    def history(self):
        with closing(self.connect()) as db:
            rows = db.execute("SELECT id, created, reason FROM checkpoints ORDER BY id DESC")
            return [{"id": row[0], "created": row[1], "reason": row[2]} for row in rows]

    def checkpoint(self, checkpoint_id):
        with closing(self.connect()) as db:
            row = db.execute("SELECT payload FROM checkpoints WHERE id = ?", (checkpoint_id,)).fetchone()
        return json.loads(row[0]) if row else None


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, port, store):
        super().__init__(("127.0.0.1", port), Handler)
        self.store = store


class Handler(BaseHTTPRequestHandler):
    server_version = "Waypoint/1.0"

    def log_message(self, _format, *_args):
        pass

    def reply(self, status, data, content_type):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "img-src 'self' data:; object-src 'none'; base-uri 'none'; "
                         "frame-ancestors 'none'; form-action 'self'")
        self.end_headers()
        self.wfile.write(data)

    def json_reply(self, status, data):
        self.reply(status, encode(data).encode("utf-8"), "application/json; charset=utf-8")

    def allowed(self):
        port = self.server.server_port
        hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
        host = self.headers.get("Host")
        origin = self.headers.get("Origin")
        if host not in hosts or (origin and origin != f"http://{host}"):
            self.json_reply(403, {"error": "Open Waypoint on its local address."})
            return False
        return True

    def do_GET(self):
        if not self.allowed():
            return
        try:
            self.get(urlsplit(self.path).path)
        except sqlite3.Error:
            self.json_reply(503, {"error": "The database is busy or unavailable. Try again."})

    def get(self, route):
        store = self.server.store
        if route == "/api/state":
            self.json_reply(200, store.read())
        elif route == "/api/history":
            self.json_reply(200, store.history())
        elif route.startswith("/api/history/") and route[13:].isdigit():
            value = store.checkpoint(int(route[13:]))
            self.json_reply(200 if value is not None else 404,
                            value if value is not None else {"error": "Checkpoint unavailable."})
        else:
            path = (ASSETS / (route.lstrip("/") or "index.html")).resolve()
            if ASSETS not in path.parents or not path.is_file():
                self.json_reply(404, {"error": "Page or file unavailable."})
                return
            content_type = "text/javascript" if path.suffix == ".mjs" else mimetypes.guess_type(path)[0]
            mime = content_type or "application/octet-stream"
            self.reply(200, path.read_bytes(), mime + ("; charset=utf-8" if mime.startswith("text/") else ""))

    def do_PUT(self):
        if not self.allowed():
            return
        if self.path != "/api/state":
            self.json_reply(404, {"error": "Operation unavailable."})
            return
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= LIMIT:
                self.json_reply(413, {"error": "The request is empty or exceeds 24 MB."})
                return
            if self.headers.get_content_type() != "application/json":
                self.json_reply(415, {"error": "Send data as JSON."})
                return
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict) or type(body.get("revision")) is not int:
                raise ValueError("A workspace revision is required.")
            result = self.server.store.save(body["revision"], body.get("state"),
                                            body.get("checkpoint") is True)
            self.json_reply(200, result)
        except Conflict as error:
            self.json_reply(409, {"error": str(error)})
        except (ValueError, UnicodeError, RecursionError) as error:
            self.json_reply(400, {"error": str(error)})
        except sqlite3.Error:
            self.json_reply(503, {"error": "The database could not save. Check disk space and retry."})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--data-dir", type=Path, default=ROOT / "waypoint-data")
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    try:
        with Server(args.port, Store(args.data_dir.resolve())) as server:
            url = f"http://127.0.0.1:{server.server_port}"
            print(f"Waypoint is running at {url}", flush=True)
            print("Keep this window open while you use Waypoint. Press Ctrl+C to stop.", flush=True)
            if not args.no_browser:
                threading.Timer(0.25, webbrowser.open, args=(url,)).start()
            server.serve_forever()
    except KeyboardInterrupt:
        return
    except (OSError, sqlite3.Error) as error:
        parser.exit(1, f"Waypoint could not start: {error}\n")


if __name__ == "__main__":
    main()
