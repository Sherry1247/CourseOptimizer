import copy
import json
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

import helpers
from discovery import DEFAULT_PATH, DiscoveryIndex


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
        # The course page shows why a lab is related and where that comes from.
        self.assertTrue(all(row["source_url"].startswith("https://") and row["source_name"] and row["last_verified_at"] for row in rows))

    def test_search_group_contract_matches_home_search(self):
        groups = self.index.search_groups("robotics")
        self.assertEqual([group["type"] for group in groups], ["lab"])
        self.assertIn("href", groups[0]["results"][0])


class DiscoveryDataQualityTests(unittest.TestCase):
    """The committed data and the rules that keep it honest."""

    def load(self, change=None):
        """Build an index from a modified copy of the committed data."""
        data = copy.deepcopy(json.loads(DEFAULT_PATH.read_text(encoding="utf-8")))
        if change:
            change(data)
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        path = Path(folder.name) / "discovery.json"
        path.write_text(json.dumps(data), encoding="utf-8")
        return DiscoveryIndex(path)

    def assertRejected(self, change, text):
        with self.assertRaisesRegex(ValueError, text):
            self.load(change)

    def test_committed_data_is_valid_and_courses_exist_in_the_catalog(self):
        index = self.load()
        _, courses, _ = helpers.catalog()
        self.assertEqual(index.unknown_course_codes(courses), [])
        self.assertTrue(index.unknown_course_codes([]), "an empty catalog should flag every related course")

    def test_every_lab_has_a_source_and_a_check_date(self):
        self.assertRejected(lambda d: d["labs"][0].pop("summary"), "missing summary")
        self.assertRejected(lambda d: d["labs"][0].update(source_url="http://example.org"), "source_url must be an https")
        self.assertRejected(lambda d: d["labs"][0].pop("last_verified_at"), "YYYY-MM-DD")
        self.assertRejected(lambda d: d["labs"][0].update(last_verified_at="12/08/2026"), "YYYY-MM-DD")
        future = (date.today() + timedelta(days=2)).isoformat()
        self.assertRejected(lambda d: d["labs"][0].update(last_verified_at=future), "in the future")

    def test_affiliations_and_course_relations_are_explained(self):
        self.assertRejected(lambda d: d["labs"][0]["affiliations"][0].pop("source_url"), "needs an https source_url")
        self.assertRejected(lambda d: d["labs"][0]["courses"][0].update(rationale=" "), "lacks rationale")

    def test_every_lab_belongs_to_a_known_field(self):
        self.assertRejected(lambda d: d["labs"][0].pop("field"), "not in the fields list")
        self.assertRejected(lambda d: d["labs"][0].update(field="made-up"), "not in the fields list")

    def test_labs_can_be_filtered_by_field(self):
        index = self.load()
        physics = index.list_labs(field="physics-astronomy")
        self.assertTrue(physics)
        self.assertTrue(all(row["field"] == "physics-astronomy" and row["field_name"] == "Physics and astronomy" for row in physics))
        self.assertFalse({"hci-group", "qiml"} & {row["id"] for row in physics})
        # A lab with a second field shows under both, but keeps one primary field.
        ece = {row["id"]: row for row in index.list_labs(field="ece")}
        self.assertIn("wqi", ece)
        self.assertEqual(ece["wqi"]["field"], "physics-astronomy")
        self.assertEqual(ece["wqi"]["also_field_names"], ["Electrical and computer engineering"])
        self.assertIn("wqi", {row["id"] for row in physics})
        self.assertEqual({row["field"] for row in index.list_labs()}, set(index.fields))
        self.assertEqual(index.list_labs(field="nope"), [])

    def test_also_fields_must_be_other_known_fields(self):
        self.assertRejected(lambda d: d["labs"][0].update(also_fields=["made-up"]), "also_fields")
        self.assertRejected(lambda d: d["labs"][0].update(also_fields=[d["labs"][0]["field"]]), "also_fields")

    def test_duplicate_ids_are_rejected_instead_of_overwritten(self):
        self.assertRejected(lambda d: d["labs"].append(copy.deepcopy(d["labs"][0])), "duplicate labs id")

    def test_reports_entries_not_checked_recently(self):
        index = self.load()
        self.assertEqual(index.stale_entries(today=date(2026, 12, 9)), [])
        stale = index.stale_entries(today=date(2027, 4, 1))
        self.assertEqual({row["kind"] for row in stale}, {"lab", "join page"})
        self.assertEqual(stale, sorted(stale, key=lambda row: -row["age_days"]))
        self.assertTrue(all(row["age_days"] > 90 for row in stale))


if __name__ == "__main__":
    unittest.main()
