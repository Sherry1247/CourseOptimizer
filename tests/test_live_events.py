import unittest
from urllib.error import URLError

import helpers  # noqa: F401  (puts src on the path)
from live_events import LiveEvents, RETRY_SECONDS, TTL_SECONDS

NOW = 1796770000  # 2026-12-08, Madison


def raw(event_id, start, end, title="Seminar", **extra):
    return {"id": event_id, "title": title, "startDateUnix": start, "endDateUnix": end,
            "allDayEvent": False, "location": "Discovery Building", **extra}


class LiveEventsTests(unittest.TestCase):
    def setUp(self):
        self.now, self.urls, self.fail = NOW, [], False
        self.rows = [raw(2, NOW + 7200, NOW + 9000, "AI &amp; coffee"), raw(1, NOW - 7200, NOW - 3600),
                     raw(3, NOW - 60, None), {"title": "broken"}]
        self.events = LiveEvents(fetch=self.fetch, clock_now=lambda: self.now)

    def fetch(self, url):
        self.urls.append(url)
        if self.fail:
            raise URLError("down")
        return self.rows

    def test_drops_ended_and_broken_rows_and_links_to_the_listing(self):
        result = self.events.search("machine learning")
        self.assertEqual([r["id"] for r in result["results"]], [3, 2])
        self.assertEqual(result["results"][1]["title"], "AI & coffee")
        self.assertEqual(result["results"][1]["url"], "https://today.wisc.edu/events/view/2")
        self.assertIn("/search/machine%20learning.json", self.urls[0])

    def test_ends_at_is_only_a_published_end_time(self):
        by_id = {r["id"]: r for r in self.events.search("machine learning")["results"]}
        self.assertTrue(by_id[2]["ends_at"].startswith("2026-12-08"))
        self.assertIsNone(by_id[3]["ends_at"])  # no end published: ends_unix is padded, ends_at is not
        self.assertGreater(by_id[3]["ends_unix"], NOW)

    def test_caches_until_the_ttl_expires(self):
        self.events.search("robotics")
        self.events.search("Robotics ")
        self.assertEqual(len(self.urls), 1)
        self.now += TTL_SECONDS
        self.events.search("robotics")
        self.assertEqual(len(self.urls), 2)

    def test_reports_stale_or_unavailable_when_the_calendar_is_down(self):
        self.fail = True
        self.assertEqual(self.events.search("robotics")["status"], "unavailable")
        self.fail = False
        self.now += RETRY_SECONDS
        self.assertEqual(self.events.search("robotics")["status"], "live")
        self.fail = True
        self.now += TTL_SECONDS
        result = self.events.search("robotics")
        self.assertEqual(result["status"], "stale")
        self.assertTrue(result["results"])

    def test_short_terms_are_not_sent_upstream(self):
        self.assertEqual(self.events.search("ai")["results"], [])
        self.assertEqual(self.events.search("..")["results"], [])
        self.assertEqual(self.urls, [])


if __name__ == "__main__":
    unittest.main()
