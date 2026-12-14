import unittest

import helpers

# httpx is in requirements.txt; a missing install must fail loudly, not skip these tests.
from starlette.testclient import TestClient


class WebAppTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import web_app
        web_app.STATE = web_app.CatalogState(helpers.database())
        cls.client = TestClient(web_app.app)

    def test_health_and_meta(self):
        self.assertEqual(self.client.get("/api/health").json()["status"], "ok")
        meta = self.client.get("/api/meta").json()
        self.assertEqual(meta["catalog_year"], "2026-2027")
        self.assertIn("comm_a", meta["tags"])

    def test_programs_and_course(self):
        programs = self.client.get("/api/programs").json()
        self.assertGreater(len(programs), 250)
        course = self.client.get("/api/courses/COMP%20SCI%20577").json()
        self.assertEqual(course["code"], "COMP SCI 577")
        self.assertEqual(self.client.get("/api/courses/NOPE%20999").status_code, 404)

    def test_generate_and_validate(self):
        body = {"programs": ["statistics-bs"], "startYear": 2026, "gradYear": 2030}
        plan = self.client.post("/api/plan/generate", json=body).json()
        self.assertEqual(len(plan["terms"]), 8)
        check = self.client.post("/api/plan/validate", json={**body, "plan": {"terms": plan["terms"]}}).json()
        self.assertIn("audit", check)

    def test_bad_request(self):
        self.assertEqual(self.client.post("/api/plan/generate", json={"programs": []}).status_code, 400)

    def test_second_majors(self):
        rows = self.client.get("/api/programs/economics-bs/second-majors").json()
        self.assertTrue(rows)
        self.assertNotIn("Economics", rows[0]["name"].split(",")[0])

    def test_discovery_and_comparison_apis(self):
        search = self.client.get("/api/search", params={"q": "machine learning"}).json()
        self.assertTrue(search["courses"])
        self.assertIn("professors", search)
        self.assertIn("majors", search)
        self.assertEqual(search["groups"][0]["type"], "course")
        self.assertIn("href", search["groups"][0]["results"][0])

        courses = self.client.get(
            "/api/courses",
            params={"department": "COMP SCI", "gpa_min": 3.0, "program": "computer-sciences-ba"},
        ).json()
        self.assertTrue(courses)
        self.assertTrue(all("COMP SCI" in row["subjects"] for row in courses))

        easiest = self.client.get("/api/discovery/easiest", params={"credits": 3, "limit": 8}).json()
        self.assertTrue(easiest)
        self.assertIn("evidence", easiest[0])

        comparison = self.client.get("/api/programs/computer-sciences-ba/compare/economics-ba").json()
        self.assertEqual(comparison["secondary"]["id"], "economics-ba")
        self.assertIn("additional_credits", comparison)
        self.assertIn("unique_requirements", comparison)

    def test_spa_deep_links(self):
        for path in ("/plan", "/discover/courses", "/discover/labs", "/discover/faculty", "/discover/research", "/opportunities", "/opportunities/guides/resume", "/opportunities/tracker", "/explore/courses", "/courses/COMP%20SCI%20400"):
            response = self.client.get(path)
            self.assertEqual(response.status_code, 200)
            self.assertIn("BadgerPlan", response.text)

    def test_faculty_api(self):
        body = self.client.get("/api/faculty").json()
        self.assertEqual({p["id"] for p in body["programs"]}, {"computer-sciences", "ece", "genetics", "chemistry", "neuroscience", "animal-dairy", "psychology", "statistics", "physics", "bme", "food-science", "biochemistry", "mathematics"})
        self.assertGreater(len(body["people"]), 500)
        filtered = self.client.get("/api/faculty?program=genetics&q=zebrafish").json()["people"]
        self.assertTrue(filtered and all(p["program"] == "genetics" for p in filtered))
        self.assertEqual(self.client.get("/api/faculty?tag=no-such-tag").json()["people"], [])
        themed = self.client.get("/api/faculty?theme=Quantum").json()
        self.assertTrue(themed["people"] and all("Quantum" in p["themes"] for p in themed["people"]))
        self.assertEqual({t["name"] for t in themed["themes"]}, {"ML and AI", "Neuroscience", "Imaging and Optics", "Computational Biology", "Quantum", "Microbes", "Health and Medicine", "Sustainability and Energy"})
        self.assertEqual(self.client.get("/api/faculty?theme=no-such-theme").json()["people"], [])

    def test_transcript_review_is_conservative(self):
        response = self.client.post("/api/transcript/parse", json={
            "text": "Fall 2025\nCOMP SCI 300 Programming II 3.00 A\nMATH 221 Calculus 5.00 W\nNOT A COURSE 999 3.00 A"
        })
        self.assertEqual(response.status_code, 200)
        body = response.json()
        by_code = {row["code"]: row for row in body["matches"]}
        self.assertTrue(by_code["COMP SCI 300"]["include"])
        self.assertFalse(by_code["MATH 221"]["include"])
        self.assertNotIn("NOT A COURSE 999", by_code)

    def test_lab_endpoints(self):
        self.assertTrue(self.client.get("/api/meta").json()["discovery"]["built_at"])
        labs = self.client.get("/api/labs", params={"q": "accessibility"}).json()
        self.assertEqual([row["id"] for row in labs], ["madability"])
        self.assertEqual(self.client.get("/api/labs/madability").json()["name"], "madAbility")
        by_field = self.client.get("/api/labs", params={"field": "health-medical"}).json()
        # qiml is primarily health; LOCI and MERI list it as a second field, so they appear too.
        self.assertEqual([row["id"] for row in by_field], ["loci", "meri", "qiml"])
        self.assertEqual({row["field_name"] for row in by_field}, {"Health and medical imaging", "Biomedical engineering"})
        self.assertEqual(self.client.get("/api/labs/nope").status_code, 404)
        routes = self.client.get("/api/opportunities").json()["routes"]
        self.assertTrue(routes and all(r["url"].startswith("https://") and r["last_verified_at"] for r in routes))
        in_college = self.client.get("/api/labs", params={"org": "smph"}).json()
        self.assertEqual([row["id"] for row in in_college], ["qiml"])
        in_area = self.client.get("/api/labs", params={"area": "Robotics", "org": "cai"}).json()
        self.assertEqual([row["id"] for row in in_area], ["collaborative-robotics-lab", "people-and-robots", "reach"])

    def test_every_lab_course_exists_in_the_catalog(self):
        for lab in self.client.get("/api/labs").json():
            for row in lab["courses"]:
                response = self.client.get(f'/api/courses/{row["code"]}')
                self.assertEqual(response.status_code, 200, f'{lab["id"]}: {row["code"]}')
                # Plans store the catalog's own code, so a cross-listed alias would never match.
                self.assertEqual(response.json()["code"], row["code"], lab["id"])

    def test_events_are_served_from_the_live_client(self):
        import web_app
        from live_events import LiveEvents
        row = {"id": 7, "title": "Robotics Seminar", "startDateUnix": 2000000000, "endDateUnix": 2000003600}
        original = web_app.STATE.events
        web_app.STATE.events = LiveEvents(fetch=lambda url: [row])
        try:
            body = self.client.get("/api/events", params={"q": "robotics"}).json()
        finally:
            web_app.STATE.events = original
        self.assertEqual(body["status"], "live")
        self.assertEqual(body["results"][0]["url"], "https://today.wisc.edu/events/view/7")

    def test_discovery_links_into_search_and_courses(self):
        search = self.client.get("/api/search", params={"q": "accessibility"}).json()
        self.assertEqual([row["id"] for row in search["labs"]], ["madability"])
        course = self.client.get("/api/courses/COMP%20SCI%20570").json()
        self.assertIn("madability", {row["id"] for row in course["related_labs"]})


if __name__ == "__main__":
    unittest.main()
