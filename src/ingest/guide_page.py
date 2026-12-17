"""Read one Guide page into plain data.

Shared by scripts/scrape_uw_guide.py (the yearly catalog build) and src/live_certificates.py
(certificates read from guide.wisc.edu while the app runs), so both see a page the same way.
"""

from __future__ import annotations

import re

from bs4 import BeautifulSoup, Tag


def clean(text: str | None) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("​", "").replace(" ", " ")).strip()


def _inside(el: Tag, names: set[str], stop: Tag | None = None) -> bool:
    parent = el.parent
    while parent is not None and parent is not stop:
        if parent.name in names:
            return True
        parent = parent.parent
    return False


def _has_class_ancestor(el: Tag, cls: str) -> bool:
    parent = el.parent
    while parent is not None:
        if cls in (parent.get("class") or []):
            return True
        parent = parent.parent
    return False


def _course_rows(table: Tag) -> list[list]:
    rows = []
    for tr in table.find_all("tr"):
        if tr.find_parent("thead"):
            continue
        code = tr.find("td", class_="codecol")
        comment = tr.find(class_="courselistcomment")
        codes = []
        if code:
            for a in code.find_all("a", class_=re.compile(r"bubblelink|code")):
                codes.append(clean(a.get("title") or a.get_text()))
        hours = clean(tr.find("td", class_="hourscol").get_text()) if tr.find("td", class_="hourscol") else ""
        cells = tr.find_all("td", recursive=False)
        classes = " ".join(c for c in (tr.get("class") or []) if c not in {"even", "odd", "firstrow", "lastrow"})
        title = ""
        if not comment and len(cells) > 1 and cells[1] is not code:
            title = clean(cells[1].get_text())[:90]
        rows.append([
            classes,
            clean(comment.get_text()) if comment else clean(code.get_text() if code else ""),
            codes,
            title,
            hours,
            1 if comment else 0,
            1 if comment is not None and "areaheader" in (comment.get("class") or []) else 0,
            1 if tr.find(class_="blockindent") else 0,
        ])
    return rows


def extract_program(html: str, href: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    title = clean(soup.select_one("h1.page-title").get_text()) if soup.select_one("h1.page-title") else ""
    crumbs = [clean(a.get_text()) for a in soup.select("#breadcrumb a, nav#breadcrumb a, .breadcrumb a")]
    out = {"href": href, "title": title, "crumbs": crumbs, "items": [], "plan": []}
    container = soup.select_one("#requirementstextcontainer")
    if container:
        for el in container.find_all(["h2", "h3", "h4", "h5", "p", "ul", "ol", "table"]):
            if el.name != "table" and _inside(el, {"table"}, container):
                continue
            if _has_class_ancestor(el, "onthispage"):
                continue
            if el.name in {"h2", "h3", "h4", "h5"}:
                out["items"].append(["h", int(el.name[1]), clean(el.get_text())])
            elif el.name in {"p", "ul", "ol"}:
                if _inside(el, {"ul", "ol"}, container):
                    continue
                text = clean(el.get_text())
                if text:
                    out["items"].append(["t", text[:900]])
            else:
                classes = el.get("class") or []
                if "sc_courselist" in classes:
                    out["items"].append(["c", _course_rows(el)])
                elif any(c.startswith("tbl_") for c in classes):
                    rows = [[clean(td.get_text())[:400] for td in tr.find_all(["td", "th"])] for tr in el.find_all("tr")]
                    out["items"].append(["g", " ".join(c for c in classes if c != "sc_sctable"), rows])
    plan = soup.select_one("#fouryearplantextcontainer")
    if plan:
        for table in plan.select("table.sc_plangrid"):
            out["plan"].append([[clean(td.get_text())[:120] for td in tr.find_all(["td", "th"])] for tr in table.find_all("tr")])
    return out
