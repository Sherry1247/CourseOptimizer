"""Live campus events from the official today.wisc.edu read-only JSON API.

API reference: https://today.wisc.edu/api-docs/
Each search term is fetched on demand and cached briefly, so results stay current
without sending one upstream request per visitor.
"""

from __future__ import annotations

from collections import OrderedDict
from datetime import datetime, time as clock
import html
import json
import threading
import time
from urllib.parse import quote
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

BASE = "https://today.wisc.edu/events"
MADISON = ZoneInfo("America/Chicago")
TTL_SECONDS = 300
RETRY_SECONDS = 60
MAX_TERMS = 200


def fetch_json(url: str) -> list:
    request = Request(url, headers={"User-Agent": "BadgerPlan (UW-Madison student project)"})
    with urlopen(request, timeout=4) as response:
        data = json.load(response)
    if not isinstance(data, list):
        raise ValueError("Unexpected response from today.wisc.edu")
    return data


def normalize(raw: dict) -> dict | None:
    """The few fields the app shows; None when a record is unusable."""
    try:
        event_id, start = int(raw["id"]), int(raw["startDateUnix"])
        title = html.unescape(str(raw["title"])).strip()
        began = datetime.fromtimestamp(start, MADISON)
        end = raw.get("endDateUnix")
        published_end = datetime.fromtimestamp(int(end), MADISON).isoformat() if end else None
        if raw.get("allDayEvent") or not end:
            # No end time is published: keep it listed until that day is over.
            last_day = datetime.fromtimestamp(int(end), MADISON) if end else began
            end = datetime.combine(last_day.date(), clock(23, 59, 59), MADISON).timestamp()
    except (KeyError, TypeError, ValueError, OverflowError, OSError):
        return None
    return {
        "id": event_id,
        "title": title,
        "starts_at": began.isoformat(),
        # Only a real end time from the calendar; ends_unix below is padded to the end of the day.
        "ends_at": published_end,
        "ends_unix": int(end),
        "all_day": bool(raw.get("allDayEvent")),
        "location": html.unescape(str(raw.get("location") or "")).strip(),
        "url": f"{BASE}/view/{event_id}",
    }


class LiveEvents:
    def __init__(self, fetch=fetch_json, clock_now=time.time):
        self._fetch = fetch
        self._now = clock_now
        self._cache: OrderedDict[str, dict] = OrderedDict()
        self._lock = threading.Lock()

    def search(self, query: str, limit: int = 6) -> dict:
        """Upcoming events for a term. status is live, stale or unavailable."""
        term = " ".join(query.replace("/", " ").split()).casefold()[:80]
        if len(term) < 3 or not any(c.isalnum() for c in term):
            return {"status": "live", "fetched_at": None, "results": []}
        now = self._now()
        with self._lock:
            entry = self._cache.get(term)
        if entry is None or now >= entry["expires"]:
            entry = self._refresh(term, entry, now)
        rows = sorted((r for r in entry["rows"] if r["ends_unix"] >= now), key=lambda r: r["starts_at"])
        fetched = entry["fetched"]
        return {
            "status": entry["status"],
            "fetched_at": datetime.fromtimestamp(fetched, MADISON).isoformat() if fetched else None,
            "results": rows[:limit],
        }

    def _refresh(self, term: str, previous: dict | None, now: float) -> dict:
        try:
            raw = self._fetch(f"{BASE}/search/{quote(term, safe='')}.json?limit=40")
            rows = [row for row in map(normalize, raw) if row]
            entry = {"rows": rows, "fetched": now, "expires": now + TTL_SECONDS, "status": "live"}
        except (OSError, ValueError):
            had_data = bool(previous and previous["fetched"])
            entry = {
                "rows": previous["rows"] if had_data else [],
                "fetched": previous["fetched"] if had_data else None,
                "expires": now + RETRY_SECONDS,
                "status": "stale" if had_data else "unavailable",
            }
        with self._lock:
            self._cache[term] = entry
            self._cache.move_to_end(term)
            while len(self._cache) > MAX_TERMS:
                self._cache.popitem(last=False)
        return entry
