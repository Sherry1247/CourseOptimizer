"""Small, provenance-first discovery index for labs and campus events.

P0 keeps this data separate from the degree catalog so that an expired event or
curated course–lab relationship cannot affect planning or degree audit logic.
"""

from __future__ import annotations

from copy import deepcopy
from datetime import datetime
import json
from pathlib import Path
import re
from zoneinfo import ZoneInfo


DEFAULT_PATH = Path(__file__).resolve().parents[1] / "data" / "discovery.json"
MADISON = ZoneInfo("America/Chicago")
RELATIONS = ("home", "joint", "affiliated")
ORG_TYPES = ("college", "department", "center", "institute")


class DiscoveryIndex:
    def __init__(self, path: str | Path = DEFAULT_PATH):
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        self.built_at = data.get("built_at")
        self.orgs = {row["id"]: row for row in data.get("orgs", [])}
        self.labs = {row["id"]: row for row in data.get("labs", [])}
        self.events = {row["id"]: row for row in data.get("events", [])}
        self._validate()

    def _validate(self) -> None:
        """Fail at startup on a dangling reference instead of showing a blank affiliation."""
        for org in self.orgs.values():
            if org["type"] not in ORG_TYPES:
                raise ValueError(f'{org["id"]}: unknown organization type {org["type"]}')
            seen, current = set(), org
            while current.get("parent_id"):
                if current["id"] in seen or current["parent_id"] not in self.orgs:
                    raise ValueError(f'{org["id"]}: broken parent organization chain')
                seen.add(current["id"])
                current = self.orgs[current["parent_id"]]
        for lab in self.labs.values():
            for link in lab.get("affiliations", []):
                if link["org_id"] not in self.orgs or link["relation"] not in RELATIONS:
                    raise ValueError(f'{lab["id"]}: invalid affiliation {link}')
            if lab.get("parent_lab_id") and lab["parent_lab_id"] not in self.labs:
                raise ValueError(f'{lab["id"]}: unknown parent lab')

    def _org_chain(self, org_id: str) -> list[dict]:
        """The organization followed by its parents, e.g. department then college."""
        chain = [self.orgs[org_id]]
        while chain[-1].get("parent_id"):
            chain.append(self.orgs[chain[-1]["parent_id"]])
        return chain

    def _resolve_lab(self, lab: dict) -> dict:
        """A copy of the lab with organization names and related labs filled in."""
        row = deepcopy(lab)
        affiliations = []
        for link in lab.get("affiliations", []):
            org, *parents = self._org_chain(link["org_id"])
            affiliations.append({
                **link, "name": org["name"], "type": org["type"], "url": org.get("url"),
                "parents": [{"id": p["id"], "name": p["name"], "type": p["type"]} for p in parents],
            })
        row["affiliations"] = affiliations
        # Short label for result rows; the full structure stays in `affiliations`.
        row["department"] = " · ".join(a["name"] for a in affiliations) or "UW–Madison"
        parent = self.labs.get(lab.get("parent_lab_id"))
        row["parent_lab"] = {"id": parent["id"], "name": parent["name"]} if parent else None
        row["member_labs"] = [{"id": x["id"], "name": x["name"]} for x in self.labs.values()
                              if x.get("parent_lab_id") == lab["id"]]
        return row

    def _search_row(self, lab: dict) -> dict:
        """Lab plus the names and aliases of every organization above it."""
        orgs = [o for link in lab.get("affiliations", []) for o in self._org_chain(link["org_id"])]
        return {**lab, "organizations": [name for o in orgs for name in (o["name"], *o.get("aliases", []))]}

    @staticmethod
    def _contains(row: dict, query: str) -> bool:
        values = [row.get("name"), row.get("title"), row.get("summary"), row.get("department"),
                  row.get("event_type"), row.get("organizer"), *(row.get("topics") or []),
                  *(row.get("skills") or []), *(row.get("professors") or []),
                  *(row.get("organizations") or [])]
        haystack = " ".join(str(value or "") for value in values).casefold()
        words = set(re.findall(r"\w+", haystack))
        # Short terms such as "CS" must be whole words, or they match "robotics".
        return all(term in words if len(term) <= 3 else term in haystack
                   for term in query.casefold().split())

    @staticmethod
    def _event_ended(event: dict, now: datetime | None = None) -> bool:
        now = now or datetime.now(MADISON)
        end = datetime.fromisoformat(event["ends_at"])
        return end < now

    def list_labs(self, query: str = "", topic: str = "", professor: str = "") -> list[dict]:
        rows = list(self.labs.values())
        if query:
            rows = [row for row in rows if self._contains(self._search_row(row), query)]
        if topic:
            rows = [row for row in rows if topic.casefold() in {x.casefold() for x in row.get("topics", [])}]
        if professor:
            rows = [row for row in rows if professor.casefold() in " ".join(row.get("professors", [])).casefold()]
        return [self._resolve_lab(row) for row in sorted(rows, key=lambda row: row["name"])]

    def list_events(self, query: str = "", include_past: bool = False, now: datetime | None = None) -> list[dict]:
        rows = list(self.events.values())
        if not include_past:
            rows = [row for row in rows if not self._event_ended(row, now)]
        if query:
            rows = [row for row in rows if self._contains(row, query)]
        return deepcopy(sorted(rows, key=lambda row: row["starts_at"]))

    def lab(self, lab_id: str) -> dict | None:
        row = self.labs.get(lab_id)
        return self._resolve_lab(row) if row else None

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
                        "id": lab["id"], "name": lab["name"],
                        "department": self._resolve_lab(lab)["department"],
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
                 "href": f'/labs/{row["id"]}', "matchReasons": ["Name, topic, skill or affiliation match"]}
                for row in labs]},
            {"type": "event", "label": "Events", "results": [
                {"id": row["id"], "title": row["title"],
                 "meta": f'{row["starts_at"][:10]} · {row.get("location", "Location not listed")}',
                 "href": f'/events/{row["id"]}', "matchReasons": ["Title, topic or organizer match"]}
                for row in events]},
        ]
