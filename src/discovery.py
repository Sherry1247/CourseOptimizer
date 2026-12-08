"""Small, provenance-first discovery index for labs.

P0 keeps this data separate from the degree catalog so that a
curated course–lab relationship cannot affect planning or degree audit logic.
"""

from __future__ import annotations

from copy import deepcopy
import json
from pathlib import Path
import re


DEFAULT_PATH = Path(__file__).resolve().parents[1] / "data" / "discovery.json"
RELATIONS = ("home", "joint", "affiliated")
ORG_TYPES = ("college", "department", "center", "institute")


class DiscoveryIndex:
    def __init__(self, path: str | Path = DEFAULT_PATH):
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        self.built_at = data.get("built_at")
        self.orgs = {row["id"]: row for row in data.get("orgs", [])}
        self.labs = {row["id"]: row for row in data.get("labs", [])}
        self.routes = data.get("routes", [])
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
            if not lab.get("areas"):
                raise ValueError(f'{lab["id"]}: no research area')
            if lab.get("parent_lab_id") and lab["parent_lab_id"] not in self.labs:
                raise ValueError(f'{lab["id"]}: unknown parent lab')

        # A way to apply is only shown with an official link and the date it was checked.
        entries = self.routes + [lab["join"] for lab in self.labs.values() if lab.get("join")]
        for entry in entries:
            if not str(entry.get("url", "")).startswith("https://") or not entry.get("last_verified_at"):
                raise ValueError(f"opportunity link needs an https URL and a checked date: {entry}")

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
                  *(row.get("topics") or []), *(row.get("areas") or []),
                  *(row.get("skills") or []), *(row.get("professors") or []),
                  *(row.get("organizations") or [])]
        haystack = " ".join(str(value or "") for value in values).casefold()
        words = set(re.findall(r"\w+", haystack))
        # Short terms such as "CS" must be whole words, or they match "robotics".
        return all(term in words if len(term) <= 3 else term in haystack
                   for term in query.casefold().split())

    def list_labs(self, query: str = "", topic: str = "", professor: str = "",
                  org: str = "", area: str = "") -> list[dict]:
        rows = list(self.labs.values())
        if query:
            rows = [row for row in rows if self._contains(self._search_row(row), query)]
        if topic:
            rows = [row for row in rows if topic.casefold() in {x.casefold() for x in row.get("topics", [])}]
        if professor:
            rows = [row for row in rows if professor.casefold() in " ".join(row.get("professors", [])).casefold()]
        if org:
            # A college filter also finds labs that belong to one of its departments.
            rows = [row for row in rows if any(
                o["id"] == org for link in row.get("affiliations", []) for o in self._org_chain(link["org_id"]))]
        if area:
            rows = [row for row in rows if area in row["areas"]]
        return [self._resolve_lab(row) for row in sorted(rows, key=lambda row: row["name"])]

    def lab(self, lab_id: str) -> dict | None:
        row = self.labs.get(lab_id)
        return self._resolve_lab(row) if row else None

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

    def search_groups(self, query: str, limit: int = 6) -> list[dict]:
        labs = self.list_labs(query=query)[:limit]
        return [
            {"type": "lab", "label": "Labs", "results": [
                {"id": row["id"], "title": row["name"],
                 "meta": f'{row.get("department", "UW–Madison")} · {", ".join(row.get("topics", [])[:2])}',
                 "href": f'/labs/{row["id"]}', "matchReasons": ["Name, topic, skill or affiliation match"]}
                for row in labs]},
        ]
