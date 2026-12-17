"""Appointment windows and term dates are read live; failures fall back to the last copy, never a guess."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import enroll  # noqa: E402
import live_dates  # noqa: E402
import timeline  # noqa: E402

REGISTRAR = (ROOT / "tests" / "fixtures" / "registrar_appointments.html").read_text(encoding="utf-8")


def ms(day: str) -> int:
    y, m, d = map(int, day.split("-"))
    return int(datetime(y, m, d, 12, tzinfo=ZoneInfo("America/Chicago")).timestamp() * 1000)


def aggregate(classes_begin="2027-01-19", add="2027-01-29") -> str:
    """Shape of Enroll's /aggregate response (field names as the API sends them)."""
    return json.dumps({
        "terms": [{"termCode": "1274", "beginDate": ms("2026-12-21"), "endDate": ms("2027-05-09"),
                   "instructionBeginDate": ms(classes_begin), "instructionEndDate": ms("2027-04-30")}],
        "sessions": [{"sessions": [{"termCode": "1274", "sessionCode": "A1", "sessionDescription": "Regular",
                                    "beginDate": ms(classes_begin), "endDate": ms("2027-04-30"), "addDate": ms(add),
                                    "drwDate": ms("2027-01-27"), "dropDate": ms("2027-04-19"),
                                    "editCourseDeadlineDate": ms("2027-02-12")}]}]})


class Clock:
    def __init__(self):
        self.now = 1_000_000.0

    def __call__(self):
        return self.now


class ParseTests(unittest.TestCase):
    def test_appointment_windows_per_student_group(self):
        result = live_dates.parse_appointments(REGISTRAR)
        spring = result["1274"]
        self.assertTrue(spring["published"])
        self.assertEqual([(w["group"], w["start"], w["end"]) for w in spring["windows"]], [
            ("Senior", "2026-11-10", "2026-11-12"), ("Junior", "2026-11-12", "2026-11-16"),
            ("Sophomore", "2026-11-17", "2026-11-20"), ("Freshman", "2026-11-20", "2026-11-24")])

    def test_unpublished_terms_carry_only_the_registrars_expected_publication_day(self):
        result = live_dates.parse_appointments(REGISTRAR)
        self.assertEqual(result["1276"], {"published": False, "expected": {"date": "2027-01-06"}, "note": result["1276"]["note"]})
        self.assertEqual(result["1282"]["expected"]["date"], "2027-03-10")
        self.assertNotIn("windows", result["1282"])

    def test_page_without_a_term_or_table_is_not_guessed(self):
        self.assertIsNone(live_dates.parse_appointments("<main><p>Nothing here</p></main>"))

    def test_terms_from_enroll(self):
        parsed = live_dates.parse_terms(aggregate())
        self.assertEqual(parsed["1274"]["term"]["classes_begin"], "2027-01-19")
        self.assertEqual(parsed["1274"]["sessions"]["A1"]["add"], "2027-01-29")


class CacheTests(unittest.TestCase):
    def make(self, pages):
        clock = Clock()
        calls = []

        def fetch(url):
            calls.append(url)
            page = pages[url]
            if isinstance(page, Exception):
                raise page
            return page
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        return live_dates.LiveDates(Path(folder.name), fetch=fetch, clock=clock, ttl=3600), clock, calls

    def test_live_then_cached_then_refreshed_after_ttl(self):
        pages = {live_dates.APPOINTMENTS_URL: REGISTRAR}
        dates, clock, calls = self.make(pages)
        self.assertEqual(dates.appointments()["status"], "live")
        dates.appointments()
        self.assertEqual(len(calls), 1)
        clock.now += 3601
        dates.appointments()
        self.assertEqual(len(calls), 2)

    def test_stale_copy_when_the_registrar_is_down_and_unavailable_without_one(self):
        pages = {live_dates.APPOINTMENTS_URL: REGISTRAR}
        dates, clock, _ = self.make(pages)
        dates.appointments()
        pages[live_dates.APPOINTMENTS_URL] = OSError("down")
        clock.now += 7200
        result = dates.appointments()
        self.assertEqual(result["status"], "stale")
        self.assertIn("1274", result["terms"])
        fresh, _, _ = self.make({live_dates.APPOINTMENTS_URL: OSError("down")})
        self.assertEqual(fresh.appointments()["terms"], {})
        self.assertEqual(fresh.appointments()["status"], "unavailable")

    def test_only_official_hosts_are_read(self):
        with self.assertRaises(ValueError):
            live_dates.fetch_text("https://example.com/")


class TimelineTests(unittest.TestCase):
    def test_live_terms_replace_snapshot_dates(self):
        store = enroll.EnrollStore(Path(tempfile.mkdtemp()), live=False)
        live = live_dates.parse_terms(aggregate(classes_begin="2027-01-20", add="2027-01-30"))
        appointments = live_dates.parse_appointments(REGISTRAR)
        result = timeline.build_timeline(store, {"appointments": appointments, "sources": {}}, standing="Senior",
                                         today=date(2026, 12, 17), live_terms=live)
        titles = {e["title"]: e for e in result["events"]}
        self.assertEqual(titles["Spring 2027 classes begin"]["date"], "2027-01-20")
        self.assertEqual(titles["Spring 2027: Last day to add a course"]["date"], "2027-01-30")
        expected = titles["Fall 2027 schedule of classes expected in Course Search & Enroll"]
        self.assertTrue(expected["estimate"])
        self.assertEqual(expected["date"], "2027-03-10")


if __name__ == "__main__":
    unittest.main()
