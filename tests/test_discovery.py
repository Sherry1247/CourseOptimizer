import unittest
from datetime import datetime

import helpers
from discovery import DiscoveryIndex, MADISON


class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.index = DiscoveryIndex()

    def test_searches_labs_by_topic_and_professor(self):
        self.assertEqual(self.index.list_labs(query="accessibility")[0]["id"], "madability")
        self.assertTrue(any(row["id"] == "people-and-robots" for row in self.index.list_labs(professor="Mutlu")))

    def test_course_relationships_are_explainable(self):
        rows = self.index.related_labs("COMP SCI 570")
        self.assertGreaterEqual(len(rows), 2)
        self.assertTrue(all(row["rationale"] and row["confidence"] == "curated" for row in rows))
        self.assertTrue(all("not a lab prerequisite" in row["rationale"] for row in rows))

    def test_events_hide_ended_items_by_default(self):
        now = datetime(2026, 12, 9, 10, 0, tzinfo=MADISON)
        active = self.index.list_events(now=now)
        self.assertNotIn("today-225212", {row["id"] for row in active})
        self.assertIn("today-228610", {row["id"] for row in active})
        self.assertEqual(len(self.index.list_events(include_past=True, now=now)), 3)

    def test_search_group_contract_matches_home_search(self):
        groups = self.index.search_groups("machine learning", now=datetime(2026, 12, 8, tzinfo=MADISON))
        self.assertEqual([group["type"] for group in groups], ["lab", "event"])
        self.assertIn("href", groups[1]["results"][0])


if __name__ == "__main__":
    unittest.main()
