import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from live_certificates import LiveCertificates, parse_listing  # noqa: E402

FIXTURES = Path(__file__).parent / "fixtures"
LIST_HTML = (FIXTURES / "guide_undergraduate_list.html").read_text(encoding="utf-8")
PAGE_HTML = (FIXTURES / "guide_accounting_certificate.html").read_text(encoding="utf-8")


class FakeGuide:
    def __init__(self):
        self.calls, self.down = [], False

    def __call__(self, url):
        self.calls.append(url)
        if self.down:
            raise OSError("offline")
        return LIST_HTML if url.endswith("/undergraduate/") else PAGE_HTML


class Clock:
    now = 1_000_000.0

    def __call__(self):
        return self.now


class LiveCertificatesTest(unittest.TestCase):
    def make(self):
        self.guide, self.clock = FakeGuide(), Clock()
        return LiveCertificates(Path(tempfile.mkdtemp()), fetch=self.guide, clock=self.clock, ttl=3600)

    def test_listing_keeps_only_safe_certificate_links_once(self):
        rows = parse_listing(LIST_HTML)
        self.assertEqual([r["id"] for r in rows], ["accounting-certificate", "data-science-certificate"])
        self.assertTrue(all(r["url"].startswith("https://guide.wisc.edu/undergraduate/") for r in rows))

    def test_page_is_read_once_per_ttl_then_again_after_it(self):
        store = self.make()
        raw, item, status, fetched_at = store.raw("accounting-certificate")
        self.assertEqual((status, item["name"]), ("live", "Accounting, Certificate"))
        self.assertIsNotNone(fetched_at)
        self.assertEqual(raw["crumbs"][2], "School of Business")
        before = len(self.guide.calls)
        store.raw("accounting-certificate")
        self.assertEqual(len(self.guide.calls), before)
        self.clock.now += 7200
        store.raw("accounting-certificate")
        self.assertGreater(len(self.guide.calls), before)

    def test_guide_down_uses_last_copy_and_says_stale(self):
        store = self.make()
        store.raw("accounting-certificate")
        self.clock.now += 7200
        self.guide.down = True
        raw, _, status, _ = store.raw("accounting-certificate")
        self.assertEqual(status, "stale")
        self.assertTrue(raw["items"])

    def test_guide_down_and_nothing_cached_is_unavailable_not_invented(self):
        store = self.make()
        self.guide.down = True
        self.assertEqual(store.listing()["status"], "unavailable")
        self.assertEqual(store.listing()["items"], [])
        self.assertEqual(store.raw("accounting-certificate")[0], None)

    def test_ids_outside_the_listing_are_never_fetched(self):
        store = self.make()
        for bad in ("../etc/passwd", "Not Safe", "nope-certificate", ""):
            self.assertIsNone(store.find(bad))
        self.assertEqual([u for u in self.guide.calls if "passwd" in u], [])

    def test_a_layout_change_is_not_cached_as_good(self):
        store = self.make()
        store._fetch = lambda url: LIST_HTML if url.endswith("/undergraduate/") else "<html>maintenance</html>"
        self.assertIsNone(store.raw("accounting-certificate")[0])


if __name__ == "__main__":
    unittest.main()
