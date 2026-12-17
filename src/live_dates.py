"""Enrollment appointment times and term dates, read from the official sources while the app runs.

* Appointment windows: the Registrar's page https://registrar.wisc.edu/enrollment-appointment-times/
  (the table of earliest appointment times per student group, and the per-term notes above it).
* Term dates and add/drop deadlines: the public Course Search & Enroll API (``/aggregate``).

Both are cached for a few hours. When a source cannot be reached the last good copy is used and
reported as "stale" with the time it was read; with no copy the status is "unavailable" and no date
is guessed. Nothing here is a hand-typed calendar.
"""

from __future__ import annotations

from datetime import datetime
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup

import enroll
from live_certificates import LiveCertificates

ROOT = Path(__file__).resolve().parents[1]
APPOINTMENTS_URL = "https://registrar.wisc.edu/enrollment-appointment-times/"
TERMS_URL = enroll.API + "/aggregate"
ALLOWED = ("https://registrar.wisc.edu/", "https://public.enroll.wisc.edu/")
GROUPS = ("Senior", "Junior", "Sophomore", "Freshman")
DATE = re.compile(r"([A-Z][a-z]+) (\d{1,2}), (\d{4})")
ENROLLING = re.compile(r"begin enrolling for (Spring|Summer|Fall) Term (\d{4})", re.I)
PUBLISHING = re.compile(r"([A-Z][a-z]+ \d{1,2}, \d{4})\s*:\s*Expected publication date of the (Spring|Summer|Fall) (\d{4}) Schedule", re.I)


def fetch_text(url: str) -> str:
    if not url.startswith(ALLOWED):
        raise ValueError("Only registrar.wisc.edu and public.enroll.wisc.edu are read")
    request = Request(url, headers={"User-Agent": "BadgerPlan (UW-Madison student project)", "Accept": "*/*"})
    with urlopen(request, timeout=8) as response:
        return response.read().decode("utf-8", "replace")


def _iso(text: str) -> str | None:
    match = DATE.search(text)
    if not match:
        return None
    try:
        return datetime.strptime(" ".join(match.groups()), "%B %d %Y").date().isoformat()
    except ValueError:
        return None


def _dates(text: str) -> list[str]:
    return [d for d in (_iso(m.group(0)) for m in DATE.finditer(text)) if d]


def parse_appointments(html: str) -> dict | None:
    """{term_code: {published, windows | expected}} from the Registrar page, or None if unreadable."""
    soup = BeautifulSoup(html, "html.parser")
    main = soup.find("main") or soup
    text = " ".join(main.get_text(" ").split())
    result: dict[str, dict] = {}

    enrolling = ENROLLING.search(text)
    windows = []
    for row in main.find_all("tr"):
        cells = [" ".join(c.get_text(" ").split()) for c in row.find_all(["td"])]
        if len(cells) != 2:
            continue
        group = cells[0].split(",")[0].strip()
        days = _dates(cells[1])
        if group in GROUPS and days:
            windows.append({"group": group, "start": days[0], "end": days[-1]})
    if enrolling and windows:
        code = enroll.term_code(enrolling.group(1).title(), int(enrolling.group(2)))
        order = {g: i for i, g in enumerate(GROUPS)}
        windows.sort(key=lambda w: order[w["group"]])
        result[code] = {"published": True, "windows": windows,
                        "note": "Your exact appointment time is in Student Center. Groups with many students are spread across several days."}
    for when, season, year in PUBLISHING.findall(text):
        code = enroll.term_code(season.title(), int(year))
        day = _iso(when)
        if day and code not in result:
            result[code] = {"published": False, "expected": {"date": day},
                            "note": "The Registrar lists the day the schedule of classes is expected in Course Search & Enroll; "
                                    "appointment times follow, and are posted on the Registrar's page."}
    return result or None


def parse_terms(text: str) -> dict | None:
    """{term_code: {term, sessions}} from the Enroll /aggregate response."""
    meta = json.loads(text)
    terms = {t["termCode"]: enroll.parse_term(t) for t in meta.get("terms") or [] if t.get("termCode")}
    sessions: dict[str, dict] = {}
    for group in meta.get("sessions") or []:
        for raw in group.get("sessions") or []:
            if raw.get("medicalSession") or not raw.get("termCode"):
                continue
            sessions.setdefault(raw["termCode"], {})[raw["sessionCode"]] = enroll.parse_session(raw)
    return {code: {"term": term, "sessions": sessions.get(code, {})} for code, term in terms.items()} or None


class LiveDates(LiveCertificates):
    """Same cache/stale/unavailable rules as the certificate reader, for the two date sources."""

    def __init__(self, cache_dir: Path | None = None, **kwargs):
        kwargs.setdefault("fetch", fetch_text)
        super().__init__(cache_dir or ROOT / "data" / "live_dates" / "cache", **kwargs)

    def appointments(self) -> dict:
        data, status, fetched_at = self._get("appointments", APPOINTMENTS_URL, parse_appointments)
        return {"status": status, "fetched_at": fetched_at, "source": APPOINTMENTS_URL, "terms": data or {}}

    def terms(self) -> dict:
        data, status, fetched_at = self._get("terms", TERMS_URL, parse_terms)
        return {"status": status, "fetched_at": fetched_at, "source": "https://public.enroll.wisc.edu/", "terms": data or {}}
