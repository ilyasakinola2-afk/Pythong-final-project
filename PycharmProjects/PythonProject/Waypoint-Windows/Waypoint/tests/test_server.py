"""Automated persistence and HTTP contract tests for Waypoint."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
import http.client
import json
import threading
import unittest

from server import COLLECTIONS, Conflict, Server, Store


def state():
    return {
        "version": 1, "settings": {"theme": "dark", "route": "all"},
        **{key: [] for key in COLLECTIONS},
    }


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.store = Store(self.root)

    def test_persists_across_store_reopens_and_restores(self):
        content = state()
        content["notes"] = [{"id": "note", "title": "ทดสอบ"}]
        self.assertEqual(self.store.save(0, content), {"revision": 1})
        reopened = Store(self.root)
        self.assertEqual(reopened.read()["state"], content)
        self.assertEqual(reopened.save(1, state()), {"revision": 2})
        daily = reopened.history()[0]
        self.assertEqual(daily["reason"], "Daily")
        self.assertEqual(reopened.checkpoint(daily["id"]), content)
        reopened.save(2, reopened.checkpoint(daily["id"]), checkpoint=True)
        self.assertEqual(reopened.read()["state"], content)
        self.assertEqual(reopened.history()[0]["reason"], "Before restore")
        self.assertEqual(reopened.checkpoint(reopened.history()[0]["id"]), state())

    def test_invalid_and_stale_writes_are_atomic(self):
        content = state()
        self.store.save(0, content)
        with self.assertRaises(ValueError):
            self.store.save(1, {"version": 2})
        with self.assertRaises(Conflict):
            self.store.save(0, content)
        self.assertEqual(self.store.read(), {"revision": 1, "state": content})
        self.assertEqual(self.store.history(), [])

    def test_concurrent_compare_and_swap(self):
        def write(_):
            try:
                self.store.save(0, state())
                return True
            except Conflict:
                return False
        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sum(pool.map(write, [0, 1])), 1)

    def test_checkpoint_history_is_bounded(self):
        for revision in range(35):
            self.store.save(revision, state(), checkpoint=True)
        self.assertEqual(len(self.store.history()), 30)
        self.assertEqual(self.store.read()["revision"], 35)


class HTTPTests(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.server = Server(0, Store(Path(self.temp.name)))
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(thread.join)
        self.addCleanup(self.server.shutdown)

    def request(self, method, path, payload=None, headers=None):
        with closing(http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=4)) as client:
            client.request(method, path, payload, headers or {})
            response = client.getresponse()
            return response.status, response.read(), response.getheaders()

    def test_files_and_api(self):
        status, page, headers = self.request("GET", "/")
        self.assertEqual(status, 200)
        self.assertIn(b"Waypoint", page)
        self.assertIn("Content-Security-Policy", dict(headers))
        self.assertEqual(self.request("GET", "/app.mjs")[0], 200)
        self.assertEqual(self.request("GET", "/../server.py")[0], 404)
        self.assertEqual(self.request("GET", "/api/history/999")[0], 404)
        self.assertEqual(json.loads(self.request("GET", "/api/state")[1]), {"state": None, "revision": 0})

    def test_validations_and_host_restrictions(self):
        headers = {"Content-Type": "application/json"}
        body = json.dumps({"revision": 0, "state": state()})
        self.assertEqual(self.request("PUT", "/api/state", body, headers)[0], 200)
        self.assertEqual(self.request("PUT", "/api/state", body, headers)[0], 409)
        self.assertEqual(self.request("PUT", "/api/state", "abc", headers)[0], 400)
        self.assertEqual(self.request("PUT", "/api/state", "abc")[0], 415)
        self.assertEqual(self.request("GET", "/api/state", headers={"Host": "rebound.test"})[0], 403)
        self.assertEqual(self.request("GET", "/api/state", headers={"Origin": "https://other.test"})[0], 403)


if __name__ == "__main__":
    unittest.main()
