import json
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

import helpers
from discovery import DiscoveryIndex, MADISON


class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.index = DiscoveryIndex()

    def test_searches_labs_by_topic_and_professor(self):
        self.assertEqual(self.index.list_labs(query="accessibility")[0]["id"], "madability")
        self.assertTrue(any(row["id"] == "people-and-robots" for row in self.index.list_labs(professor="Mutlu")))

    def test_affiliations_resolve_department_and_college(self):
        link = self.index.lab("madability")["affiliations"][0]
        self.assertEqual((link["name"], link["relation"]), ("Computer Sciences", "affiliated"))
        self.assertEqual([p["id"] for p in link["parents"]], ["cai"])
        self.assertEqual(self.index.lab("people-and-robots")["parent_lab"]["id"], "hci-group")
        self.assertEqual([x["id"] for x in self.index.lab("hci-group")["member_labs"]], ["people-and-robots"])

    def test_searches_by_organization_name_and_short_alias(self):
        for query in ("CS", "CAI", "computing artificial intelligence"):
            self.assertIn("madability", {row["id"] for row in self.index.list_labs(query=query)}, query)
        # A short term is a whole word, so "tic" must not match "robotics".
        self.assertEqual(self.index.list_labs(query="tic"), [])

    def test_lab_can_belong_to_two_departments(self):
        links = self.index.lab("qiml")["affiliations"]
        self.assertEqual({(a["org_id"], a["relation"]) for a in links},
                         {("radiology", "joint"), ("medical-physics", "joint")})
        self.assertTrue(all(a["parents"][0]["id"] == "smph" for a in links))
        for query in ("radiology", "medical physics", "SMPH"):
            self.assertEqual([row["id"] for row in self.index.list_labs(query=query)], ["qiml"], query)

    def test_rejects_unknown_organization(self):
        data = {"orgs": [], "labs": [{"id": "x", "name": "X", "affiliations": [{"org_id": "nope", "relation": "home"}]}]}
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "discovery.json"
            path.write_text(json.dumps(data), encoding="utf-8")
            with self.assertRaises(ValueError):
                DiscoveryIndex(path)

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
        # Events have no page here; results link to the official listing.
        self.assertTrue(groups[1]["results"][0]["href"].startswith("https://today.wisc.edu/"))


if __name__ == "__main__":
    unittest.main()
