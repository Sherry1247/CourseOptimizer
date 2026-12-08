"""Small, provenance-first discovery index for labs and campus events.

P0 keeps this data separate from the degree catalog so that an expired event or
curated course–lab relationship cannot affect planning or degree audit logic.
"""

from __future__ import annotations

from copy import deepcopy
from datetime import datetime
import json
from pathlib import Path
from zoneinfo import ZoneInfo


DEFAULT_PATH = Path(__file__).resolve().parents[1] / "data" / "discovery.json"
MADISON = ZoneInfo("America/Chicago")


class DiscoveryIndex:
    def __init__(self, path: str | Path = DEFAULT_PATH):
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        self.built_at = data.get("built_at")
        self.labs = {row["id"]: row for row in data.get("labs", [])}
        self.events = {row["id"]: row for row in data.get("events", [])}

    @staticmethod
    def _contains(row: dict, query: str) -> bool:
        values = [row.get("name"), row.get("title"), row.get("summary"), row.get("department"),
                  row.get("event_type"), row.get("organizer"), *(row.get("topics") or []),
                  *(row.get("skills") or []), *(row.get("professors") or [])]
        haystack = " ".join(str(value or "") for value in values).casefold()
        return all(term in haystack for term in query.casefold().split())

    @staticmethod
    def _event_ended(event: dict, now: datetime | None = None) -> bool:
        now = now or datetime.now(MADISON)
        end = datetime.fromisoformat(event["ends_at"])
        return end < now

    def list_labs(self, query: str = "", topic: str = "", professor: str = "") -> list[dict]:
        rows = list(self.labs.values())
        if query:
            rows = [row for row in rows if self._contains(row, query)]
        if topic:
            rows = [row for row in rows if topic.casefold() in {x.casefold() for x in row.get("topics", [])}]
        if professor:
            rows = [row for row in rows if professor.casefold() in " ".join(row.get("professors", [])).casefold()]
        return deepcopy(sorted(rows, key=lambda row: row["name"]))

    def list_events(self, query: str = "", include_past: bool = False, now: datetime | None = None) -> list[dict]:
        rows = list(self.events.values())
        if not include_past:
            rows = [row for row in rows if not self._event_ended(row, now)]
        if query:
            rows = [row for row in rows if self._contains(row, query)]
        return deepcopy(sorted(rows, key=lambda row: row["starts_at"]))

    def lab(self, lab_id: str) -> dict | None:
        row = self.labs.get(lab_id)
        return deepcopy(row) if row else None

    def event(self, event_id: str) -> dict | None:
        row = self.events.get(event_id)
        return deepcopy(row) if row else None

    def related_labs(self, course_code: str) -> list[dict]:
        code = course_code.upper().strip()
        matches = []
        for lab in self.labs.values():
            for relation in lab.get("courses", []):
                if relation["code"].upper() == code:
                    matches.append({
                        "id": lab["id"], "name": lab["name"], "department": lab.get("department"),
                        "topics": lab.get("topics", []), **relation,
                    })
        return deepcopy(sorted(matches, key=lambda row: row["name"]))

    def search_groups(self, query: str, limit: int = 6, now: datetime | None = None) -> list[dict]:
        labs = self.list_labs(query=query)[:limit]
        events = self.list_events(query=query, now=now)[:limit]
        return [
            {"type": "lab", "label": "Labs", "results": [
                {"id": row["id"], "title": row["name"],
                 "meta": f'{row.get("department", "UW–Madison")} · {", ".join(row.get("topics", [])[:2])}',
                 "href": f'/labs/{row["id"]}', "matchReasons": ["Research topic or skill match"]}
                for row in labs]},
            {"type": "event", "label": "Events", "results": [
                {"id": row["id"], "title": row["title"],
                 "meta": f'{row["starts_at"][:10]} · {row.get("location", "Location not listed")}',
                 "href": f'/events/{row["id"]}', "matchReasons": ["Title, topic or organizer match"]}
                for row in events]},
        ]
