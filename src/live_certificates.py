"""Undergraduate certificates, read from the official UW–Madison Guide while the app runs.

The yearly catalog build covers majors only. Certificates are read on demand from
https://guide.wisc.edu/undergraduate/ (the list) and from each certificate's own page, and
cached for a few hours, so a change the Guide publishes shows up without a rebuild.

The cache is also the fallback: when the Guide cannot be reached, the last copy read is used and
reported as "stale" with the time it was read. With no copy at all, the status is "unavailable"
and nothing is guessed.
"""

from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
import re
import threading
import time
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup

from ingest.guide_page import clean, extract_program

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://guide.wisc.edu"
LIST_PATH = "/undergraduate/"
CERTIFICATE_NAME = re.compile(r",\s*Certificate\b")
SAFE_ID = re.compile(r"[a-z0-9][a-z0-9-]{0,120}")
TTL_SECONDS = 6 * 3600


def fetch_text(url: str) -> str:
    if not url.startswith(BASE + "/"):
        raise ValueError("Only guide.wisc.edu pages are read")
    request = Request(url, headers={"User-Agent": "BadgerPlan (UW-Madison student project)"})
    with urlopen(request, timeout=8) as response:
        return response.read().decode("utf-8", "replace")


def parse_listing(html: str) -> list[dict]:
    """Certificate links on the undergraduate Guide page, one row per certificate."""
    soup = BeautifulSoup(html, "html.parser")
    found: dict[str, dict] = {}
    for link in soup.find_all("a", href=True):
        href = link["href"]
        name = clean(link.get_text("\n").strip().split("\n")[0])
        if not href.startswith("/undergraduate/") or not CERTIFICATE_NAME.search(name):
            continue
        cert_id = href.strip("/").split("/")[-1]
        if SAFE_ID.fullmatch(cert_id) and cert_id not in found:
            found[cert_id] = {"id": cert_id, "name": name, "href": href, "url": BASE + href}
    return sorted(found.values(), key=lambda row: row["name"])


def _now_iso(moment: float) -> str:
    return datetime.fromtimestamp(moment, timezone.utc).isoformat(timespec="seconds")


class LiveCertificates:
    def __init__(self, cache_dir: Path | None = None, fetch=fetch_text, clock=time.time, ttl: float = TTL_SECONDS):
        self.cache_dir = Path(cache_dir) if cache_dir else ROOT / "data" / "certificates" / "cache"
        self._fetch, self._clock, self._ttl = fetch, clock, ttl
        self._lock = threading.Lock()

    # -- cache -----------------------------------------------------------------------------
    def _path(self, name: str) -> Path:
        return self.cache_dir / f"{name}.json"

    def _read(self, name: str) -> dict | None:
        try:
            return json.loads(self._path(name).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None

    def _write(self, name: str, value: dict) -> None:
        try:
            self.cache_dir.mkdir(parents=True, exist_ok=True)
            self._path(name).write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")
        except OSError:
            pass  # a read-only disk only costs the offline fallback

    def _get(self, name: str, url: str, build) -> tuple[object, str, str | None]:
        """(data, status, fetched_at). status: live | stale | unavailable."""
        with self._lock:
            cached = self._read(name)
            now = self._clock()
            if cached and now - cached["fetched"] < self._ttl:
                return cached["data"], "live", _now_iso(cached["fetched"])
            try:
                data = build(self._fetch(url))
                if not data:
                    raise ValueError("The page had no usable content")
            except Exception:  # network, HTTP or layout trouble: fall back to the last good copy
                if cached:
                    return cached["data"], "stale", _now_iso(cached["fetched"])
                return None, "unavailable", None
            self._write(name, {"fetched": now, "data": data})
            return data, "live", _now_iso(now)

    # -- public ----------------------------------------------------------------------------
    def listing(self) -> dict:
        data, status, fetched_at = self._get("listing", BASE + LIST_PATH, parse_listing)
        return {"status": status, "fetched_at": fetched_at, "source": BASE + LIST_PATH, "items": data or []}

    def find(self, cert_id: str) -> dict | None:
        if not SAFE_ID.fullmatch(cert_id or ""):
            return None
        return next((row for row in self.listing()["items"] if row["id"] == cert_id), None)

    def raw(self, cert_id: str) -> tuple[dict | None, dict | None, str, str | None]:
        """(extracted page, listing row, status, fetched_at) for one certificate."""
        item = self.find(cert_id)
        if not item:
            return None, None, "unavailable", None
        data, status, fetched_at = self._get(
            f"page-{cert_id}", item["url"], lambda html: extract_program(html, item["href"]) if "requirementstextcontainer" in html else None)
        return data, item, status, fetched_at
