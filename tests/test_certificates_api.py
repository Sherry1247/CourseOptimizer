from pathlib import Path
import tempfile
import unittest

import helpers
from starlette.testclient import TestClient

from live_certificates import LiveCertificates

FIXTURES = Path(__file__).parent / "fixtures"
LIST_HTML = (FIXTURES / "guide_undergraduate_list.html").read_text(encoding="utf-8")
PAGE_HTML = (FIXTURES / "guide_accounting_certificate.html").read_text(encoding="utf-8")
MAJORS = ["statistics-bs", "economics-bs", "mathematics-bs", "computer-sciences-bs"]


class CertificateApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import web_app
        web_app.STATE = web_app.CatalogState(helpers.database())
        cls.down = False

        def guide(url):
            if cls.down:
                raise OSError("offline")
            return LIST_HTML if url.endswith("/undergraduate/") else PAGE_HTML

        web_app.STATE.certificates = LiveCertificates(tempfile.mkdtemp(), fetch=guide)
        cls.client = TestClient(web_app.app)

    @staticmethod
    def body(programs, **extra):
        return {"programs": programs, "startYear": 2026, "gradYear": 2030, **extra}

    def test_listing_comes_from_the_guide_and_says_when(self):
        data = self.client.get("/api/certificates").json()
        self.assertEqual(data["status"], "live")
        self.assertEqual([c["id"] for c in data["certificates"]], ["accounting-certificate", "data-science-certificate"])
        self.assertTrue(data["fetched_at"])

    def test_certificate_detail_has_requirement_blocks_and_a_source(self):
        detail = self.client.get("/api/programs/accounting-certificate").json()
        self.assertTrue(detail["certificate"])
        self.assertEqual(detail["degree"], "Certificate")
        self.assertTrue(detail["blocks"])
        self.assertIn("guide.wisc.edu", detail["guide_url"])
        codes = {code for block in detail["blocks"] for slot in block["slots"] for option in slot["options"] for code in option}
        self.assertIn("ACCT I S 301", codes)

    def test_unknown_certificate_is_a_404(self):
        self.assertEqual(self.client.get("/api/programs/nope-certificate").status_code, 404)

    def test_four_majors_are_planned_and_five_are_not(self):
        ok = self.client.post("/api/plan/generate", json=self.body(MAJORS))
        self.assertEqual(ok.status_code, 200, ok.text)
        self.assertEqual([p["id"] for p in ok.json()["audit"]["programs"]], MAJORS)
        five = self.client.post("/api/plan/generate", json=self.body(MAJORS + ["physics-bs"]))
        self.assertEqual(five.status_code, 400)
        self.assertIn("4 majors", five.json()["error"])

    def test_certificate_is_planned_after_the_majors_whatever_the_order_sent(self):
        r = self.client.post("/api/plan/generate", json=self.body(["accounting-certificate", "statistics-bs"]))
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual([p["id"] for p in r.json()["audit"]["programs"]], ["statistics-bs", "accounting-certificate"])

    def test_a_certificate_alone_is_not_a_plan(self):
        r = self.client.post("/api/plan/generate", json=self.body(["accounting-certificate"]))
        self.assertEqual(r.status_code, 400)

    def test_too_many_certificates(self):
        import web_app
        original, web_app.MAX_CERTIFICATES = web_app.MAX_CERTIFICATES, 1
        try:
            r = self.client.post("/api/plan/generate", json=self.body(["statistics-bs", "accounting-certificate", "data-science-certificate"]))
        finally:
            web_app.MAX_CERTIFICATES = original
        self.assertEqual(r.status_code, 400)
        self.assertIn("certificates", r.json()["error"])

    def test_guide_down_listing_is_unavailable_and_says_so(self):
        import web_app
        saved = web_app.STATE.certificates
        web_app.STATE.certificates = LiveCertificates(tempfile.mkdtemp(), fetch=lambda url: (_ for _ in ()).throw(OSError("offline")))
        try:
            data = self.client.get("/api/certificates").json()
        finally:
            web_app.STATE.certificates = saved
        self.assertEqual((data["status"], data["certificates"]), ("unavailable", []))


if __name__ == "__main__":
    unittest.main()
