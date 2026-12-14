"""Small, provenance-first discovery index for labs.

P0 keeps this data separate from the degree catalog so that a
curated course–lab relationship cannot affect planning or degree audit logic.
"""

from __future__ import annotations

from copy import deepcopy
from datetime import date
import json
from pathlib import Path
import re


DEFAULT_PATH = Path(__file__).resolve().parents[1] / "data" / "discovery.json"
RELATIONS = ("home", "joint", "affiliated")
ORG_TYPES = ("college", "department", "center", "institute")
LAB_TEXT_FIELDS = ("name", "summary", "website_url", "source_url")
RELATION_FIELDS = ("code", "relationship_type", "rationale", "confidence")
# Entries not re-checked within this many days are reported by stale_entries().
MAX_AGE_DAYS = 90


def _checked_date(value, where: str) -> date:
    """A real YYYY-MM-DD date that is not in the future."""
    try:
        checked = date.fromisoformat(str(value))
    except ValueError:
        raise ValueError(f"{where}: last_verified_at must be a YYYY-MM-DD date, got {value!r}") from None
    if checked > date.today():
        raise ValueError(f"{where}: last_verified_at {value} is in the future")
    return checked


# Cross-department themes for faculty cards. A theme is never stored in the data and never judged by hand:
# it is assigned only when the person's own tags or research line (as the department wrote them) contain
# one of these words, so every theme on a card can be traced to text on the department's page.
FACULTY_THEMES = (
    ("ML and AI", r"machine learning|artificial intelligence|\bAI\b|deep learning|neural network|generative|data mining|statistical learning"),
    ("Neuroscience", r"neuro|brain|cognit|synap|cortex"),
    ("Imaging and Optics", r"imaging|optic|photon|microscop|cryo-?em|x-ray|tomograph|\bMRI\b|spectroscop"),
    ("Computational Biology", r"computational biolog|bioinformatic|genomic|systems biology|phylogen|statistical genetics|gene expression"),
    ("Quantum", r"quantum"),
    ("Microbes", r"microb|bacteri|virus|viral|pathogen|phage|fung|yeast"),
    ("Health and Medicine", r"clinical|medicine|medical|disease|cancer|diabet|patholog|therapeutic|epidemiolog|public health|precision nutrition"),
    ("Sustainability and Energy", r"sustainab|renewable|energy systems|power systems|climate|environment|solar|battery"),
)
_THEME_RX = tuple((name, re.compile(rx, re.I)) for name, rx in FACULTY_THEMES)


def faculty_themes(row: dict) -> list[str]:
    text = " ".join([*row.get("tags", []), row.get("direction", "")])
    return [name for name, rx in _THEME_RX if rx.search(text)]


class DiscoveryIndex:
    def __init__(self, path: str | Path = DEFAULT_PATH):
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        self.built_at = data.get("built_at")
        for kind in ("orgs", "labs"):
            ids = [row.get("id") for row in data.get(kind, [])]
            repeated = sorted({i for i in ids if ids.count(i) > 1}, key=str)
            if repeated:
                raise ValueError(f"duplicate {kind} id: {', '.join(map(str, repeated))}")
        self.orgs = {row["id"]: row for row in data.get("orgs", [])}
        self.labs = {row["id"]: row for row in data.get("labs", [])}
        self.routes = data.get("routes", [])
        self.fields = {row["id"]: row for row in data.get("fields", [])}
        self.faculty_programs = {row["id"]: row for row in data.get("faculty_programs", [])}
        ids = [row.get("id") for row in data.get("faculty", [])]
        if len(set(ids)) != len(ids):
            raise ValueError("duplicate faculty id")
        self.faculty = {row["id"]: row for row in data.get("faculty", [])}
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
            if lab.get("field") not in self.fields:
                raise ValueError(f'{lab["id"]}: field {lab.get("field")!r} is not in the fields list')
            also = lab.get("also_fields", [])
            if any(f not in self.fields or f == lab["field"] for f in also) or len(set(also)) != len(also):
                raise ValueError(f'{lab["id"]}: also_fields must be other, known, distinct fields')
            if lab.get("parent_lab_id") and lab["parent_lab_id"] not in self.labs:
                raise ValueError(f'{lab["id"]}: unknown parent lab')
            self._validate_provenance(lab)

        for program in self.faculty_programs.values():
            self._validate_faculty_source(program["id"], program)
        for person in self.faculty.values():
            self._validate_person(person)

        # A way to apply is only shown with an official link and the date it was checked.
        entries = self.routes + [lab["join"] for lab in self.labs.values() if lab.get("join")]
        for entry in entries:
            if not str(entry.get("url", "")).startswith("https://") or not entry.get("last_verified_at"):
                raise ValueError(f"opportunity link needs an https URL and a checked date: {entry}")

    @staticmethod
    def _validate_faculty_source(where: str, row: dict) -> None:
        if not str(row.get("source_url", "")).startswith("https://"):
            raise ValueError(f"{where}: source_url must be an https URL")
        _checked_date(row.get("last_verified_at"), where)

    def _validate_person(self, person: dict) -> None:
        """A faculty card names a department page, a source and a check date. It never carries a photo."""
        pid = person["id"]
        for field in ("name", "department", "direction"):
            if not str(person.get(field) or "").strip():
                raise ValueError(f"{pid}: missing {field}")
        if person.get("program") not in self.faculty_programs:
            raise ValueError(f'{pid}: program {person.get("program")!r} is not in faculty_programs')
        tags = person.get("tags")
        if not isinstance(tags, list) or not 1 <= len(tags) <= 14 or not all(str(t).strip() for t in tags):
            raise ValueError(f"{pid}: needs 1 to 14 tags")
        if not str(person.get("profile_url", "")).startswith("https://"):
            raise ValueError(f"{pid}: profile_url must be an https URL")
        if person.get("website_url") and not person["website_url"].startswith("https://"):
            raise ValueError(f"{pid}: website_url must be an https URL")
        if any(key in person for key in ("photo", "photo_url", "image", "image_url")):
            raise ValueError(f"{pid}: photos are not stored; link to the department profile instead")
        self._validate_faculty_source(pid, person)

    @staticmethod
    def _validate_provenance(lab: dict) -> None:
        """Every lab names its sources, when they were checked, and why each course is related."""
        for field in LAB_TEXT_FIELDS:
            if not str(lab.get(field) or "").strip():
                raise ValueError(f'{lab["id"]}: missing {field}')
        for field in ("website_url", "source_url"):
            if not lab[field].startswith("https://"):
                raise ValueError(f'{lab["id"]}: {field} must be an https URL')
        _checked_date(lab.get("last_verified_at"), lab["id"])
        for link in lab.get("affiliations", []):
            if not str(link.get("source_url", "")).startswith("https://"):
                raise ValueError(f'{lab["id"]}: affiliation {link["org_id"]} needs an https source_url')
            _checked_date(link.get("last_verified_at"), f'{lab["id"]} affiliation {link["org_id"]}')
        for relation in lab.get("courses", []):
            missing = [f for f in RELATION_FIELDS if not str(relation.get(f) or "").strip()]
            if missing:
                raise ValueError(f'{lab["id"]}: course relation {relation.get("code")} lacks {", ".join(missing)}')

    def stale_entries(self, today: date | None = None, max_age_days: int = MAX_AGE_DAYS) -> list[dict]:
        """Labs and join pages whose check date is older than max_age_days, oldest first."""
        today = today or date.today()
        rows = []
        for lab in self.labs.values():
            checks = [("lab", lab["name"], lab["last_verified_at"])]
            if lab.get("join"):
                checks.append(("join page", lab["name"], lab["join"]["last_verified_at"]))
            for kind, name, checked in checks:
                age = (today - date.fromisoformat(checked)).days
                if age > max_age_days:
                    rows.append({"kind": kind, "name": name, "last_verified_at": checked, "age_days": age})
        return sorted(rows, key=lambda row: -row["age_days"])

    def unknown_course_codes(self, known_codes) -> list[tuple[str, str]]:
        """(lab id, code) pairs for related courses that are not in the catalog."""
        known = {code.upper() for code in known_codes}
        return [(lab["id"], rel["code"]) for lab in self.labs.values()
                for rel in lab.get("courses", []) if rel["code"].upper() not in known]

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
        row["field_name"] = self.fields[lab["field"]]["name"]
        row["also_field_names"] = [self.fields[f]["name"] for f in lab.get("also_fields", [])]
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
                  org: str = "", area: str = "", field: str = "") -> list[dict]:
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
        if field:
            # A lab shows under its own field, and also when a field it shares with is chosen.
            rows = [row for row in rows if field == row["field"] or field in row.get("also_fields", [])]
        return [self._resolve_lab(row) for row in sorted(rows, key=lambda row: row["name"])]

    def list_faculty(self, query: str = "", program: str = "", tag: str = "", theme: str = "") -> list[dict]:
        rows = list(self.faculty.values())
        if program:
            rows = [row for row in rows if row["program"] == program]
        if tag:
            rows = [row for row in rows if tag.casefold() in {t.casefold() for t in row["tags"]}]
        if theme:
            rows = [row for row in rows if theme.casefold() in {t.casefold() for t in faculty_themes(row)}]
        if query:
            rows = [row for row in rows if self._contains(
                {"name": row["name"], "department": row["department"], "summary": row["direction"], "areas": row["tags"]}, query)]
        out = []
        for row in sorted(rows, key=lambda r: (r["program"], r["name"].split()[-1].casefold(), r["name"])):
            item = deepcopy(row)
            item["program_name"] = self.faculty_programs[row["program"]]["name"]
            item["themes"] = faculty_themes(row)
            out.append(item)
        return out

    def faculty_theme_counts(self) -> list[dict]:
        counts = {name: 0 for name, _ in FACULTY_THEMES}
        for row in self.faculty.values():
            for name in faculty_themes(row):
                counts[name] += 1
        return [{"name": name, "count": counts[name]} for name, _ in FACULTY_THEMES]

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
                        "topics": lab.get("topics", []),
                        "source_url": lab["source_url"], "source_name": lab.get("source_name") or lab["name"],
                        "last_verified_at": lab["last_verified_at"], **relation,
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
