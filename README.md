<h1 align="center">BadgerPlan / CourseOptimizer</h1>

<p align="center">
  A personal DARS-style audit and four-year course planner for UW–Madison students,<br>
  plus a place to find labs, faculty, events and ways to start research.
</p>

<p align="center">
  <a href="https://github.com/Sherry1247/CourseOptimizer/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Sherry1247/CourseOptimizer/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Python 3.10+" src="https://img.shields.io/badge/python-3.10%2B-3776AB?logo=python&logoColor=white">
  <img alt="Starlette" src="https://img.shields.io/badge/API-Starlette-0b7261">
  <img alt="No build step" src="https://img.shields.io/badge/front%20end-vanilla%20ES%20modules-F7DF1E?logo=javascript&logoColor=black">
  <img alt="Data" src="https://img.shields.io/badge/data-UW%E2%80%93Madison%20Guide%202026%E2%80%9327-C5050C">
  <img alt="Live data" src="https://img.shields.io/badge/live-events%20%C2%B7%20key%20dates%20%C2%B7%20certificates-2ea44f">
  <img alt="Not official" src="https://img.shields.io/badge/UW%E2%80%93Madison-unofficial-lightgrey">
</p>

> BadgerPlan is not an official UW–Madison product and does not replace DARS or your academic advisor. Before you enroll, check DARS, Course Search & Enroll and your advisor.

![The degree plan page](docs/screenshots/plan.png)

## What you can do with it

| You want to… | BadgerPlan gives you… |
|---|---|
| **Plan four years** | A semester-by-semester plan for any undergraduate major, with prerequisites, offering seasons, credit limits and mutually exclusive courses checked. Drag a course to another term and the plan is re-validated instantly. |
| **Combine programs** | Up to **4 majors and 3 certificates** in one plan. Courses that count for more than one program are preferred, and the shared courses and saved credits are shown. |
| **Add a certificate** | Certificates are read **live from the official Guide** when you add one, so requirements are current. |
| **Check requirements** | A DARS-style audit: every requirement is completed, planned, partial or missing, and missing ones list the courses that would fill them. |
| **Import what you have taken** | Upload a transcript (PDF, TXT, CSV, JSON) or paste course records. It is read in your browser; only course numbers reach the server. |
| **Pick a second major** | A ranking of second majors by how much they overlap with your first. |
| **Know the dates that matter** | Your enrollment window and the add/drop deadlines, **read live** from the Registrar and Course Search & Enroll. |
| **Build next term's schedule** | Real sections, times, rooms and seats, with `.ics` export. |
| **Find research** | Labs by field, faculty cards for 13 programs (572 people) with themes, a Start research guide with direct links, and an outreach tracker that works like a spreadsheet. |
| **Prepare to apply** | Guides for finding a lab, what a student job means, résumés and interviews, each step linked to an official UW page. |
| **See what is on campus** | Live events from today.wisc.edu, searchable and exportable to your calendar. |

### Screenshots

| | |
|---|---|
| ![Labs by field](docs/screenshots/labs.png)<br>**Labs by field** | ![Faculty cards](docs/screenshots/faculty.png)<br>**Faculty cards with themes** |
| ![Start research](docs/screenshots/start-research.png)<br>**Start research** | ![Opportunities](docs/screenshots/opportunities.png)<br>**Opportunities, with its own section bar** |
| ![Outreach tracker](docs/screenshots/tracker.png)<br>**Outreach tracker** | ![Key dates](docs/screenshots/key-dates.png)<br>**Key dates, read live** |

The images are produced by `python scripts/capture_screenshots.py` (see the file for setup) so they can be refreshed whenever the interface changes.

## Features

| Feature | Details |
|---|---|
| All majors | 262 programs (204 undergraduate majors + 58 named options). Requirements are parsed from the UW Guide 2026–27. |
| Majors and certificates | Up to 4 majors and 3 certificates per plan. The first major sets the school's rules, so certificates always come after the majors. |
| Live certificates | The certificate list and each certificate's requirements are read from `guide.wisc.edu` on demand and cached for 6 hours. If the Guide cannot be reached, the last copy read is used and marked as such; with no copy, the certificate is unavailable and nothing is guessed. |
| Structured requirements | Each program becomes requirement blocks: all required / choose N courses / N credits / subject-number rules (for example "15 credits of A A E 200+") / pick one emphasis. |
| College and general-education rules | L&S BA/BS/BM, Engineering, CALS, Business BBA, Education, SoHE, Nursing, Pharmacy. The new Core GenEd (from Summer 2026) and the old Gen Ed are chosen by entry date. |
| Prerequisites | AND/OR prerequisite trees for 7,830 courses: placement, class standing, same-term co-requisites, and "not open to students with credit for …" exclusions. |
| Double majors | Shared courses are preferred; shared courses and saved credits are shown; the Double major page ranks candidate second majors by overlap. |
| New and transfer students | Start and graduation terms, AP/IB/transfer credit (mapped to UW courses or credit only), and the first college term before entry (which decides the Gen Ed version). |
| Transcript import | Upload PDF/TXT/CSV/TSV/JSON or paste course records. PDFs are read in the browser from their text layer; matching against the local UW catalog is reviewed by you before it becomes prior credit. Files are never stored or sent to a third party. Scanned PDFs have no text layer and need OCR first. |
| Drag-and-drop planning | Move, pin or remove course cards between terms. After every move the server re-checks prerequisites, offering seasons, credit limits and exclusions, and refreshes the audit. |
| DARS-style audit | Completed / planned / partial / missing per requirement. Missing blocks list selectable courses. Low-confidence parses are marked "verify" and link to the Guide. |
| Madgrades | Grade distributions for 8,536 courses (cumulative plus a 10-term GPA trend). Course cards show average GPA, and a "GPA-friendly" planning preference is available. |
| Rate My Professors | Rating, difficulty, would-take-again and review count for 2,195 instructors (summaries only, no reviews), with a link. |
| Offering seasons | Fall / Spring / Summer and frequency, inferred from five years of offering records. |
| Key dates, live | Enrollment appointment windows come from the Registrar's page; term dates and add/drop deadlines come from Course Search & Enroll. Both are cached, and the page shows when each was last read. |
| Saving | Plans are saved in local SQLite, drafts are autosaved in the browser, and you can export/import JSON or print. |

## Quick start

```bash
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/init_db.py         # builds data/badgerplan.db from data/snapshot/*.json.gz (about 2 s, no network)
python -m uvicorn web_app:app --app-dir src --host 127.0.0.1 --port 8501
```

Open <http://127.0.0.1:8501>.

For next term's real sections (times, rooms, seats): on a computer that can reach public.enroll.wisc.edu, BadgerPlan fetches each course live and caches it in `data/enroll/cache/`. You can also save a whole term once:

```bash
python scripts/fetch_enroll.py --term 1274     # every Spring 2027 section (about 6,000 requests, ten-plus minutes)
python scripts/fetch_enroll.py --offered-only  # only the offered-course list and add/drop dates (seconds)
```

To work offline, set `BADGERPLAN_OFFLINE=1`; only saved snapshots are used.

Tests:

```bash
python -m unittest discover -s tests -v
node --test tests/js/*.mjs
for f in web/static/*.js; do node --check "$f"; done      # PowerShell: Get-ChildItem web/static/*.js | % { node --check $_ }
python scripts/validate_discovery.py                      # checks lab data: sources, dates, course codes
```

`requirements.txt` includes `httpx` (the API tests need it; without it they fail instead of being skipped). GitHub Actions (`.github/workflows/ci.yml`) runs the same Python and JS tests on every push and pull request.

## Deploying as a public website

The repository ships a `Dockerfile` and a Render `render.yaml`:

1. Push the code to GitHub.
2. In [Render](https://render.com), sign in with GitHub → **New → Blueprint** → choose this repository → **Apply** (free tier, no credit card).
3. A few minutes later you get `https://badgerplan-xxxx.onrender.com`. Every push to `main` redeploys it.

In public mode (`BADGERPLAN_PUBLIC=1`), saved plans live only in each visitor's browser; the server stores nobody's plan or transcript, and next term's sections are queried live from Course Search & Enroll. The free tier sleeps after 15 idle minutes, so the first visit afterwards waits about half a minute. Other Docker hosts (Fly.io, Railway) can use the same Dockerfile; the platform sets the port through the `PORT` environment variable.

## Architecture

```text
data/
  snapshot/badgerplan-2026-27.json.gz   # committed, normalized catalog snapshot (4 MB, diffable)
  enroll/<term>.json.gz                 # Course Search & Enroll snapshot: term dates, per-session add/drop deadlines, offered courses, sections (fallback for the live reads)
  academic_dates.json                   # names the date sources and holds the class-standing credit lines; the dates themselves are read live
  discovery.json                        # hand-verified labs, departments, lab-course links and ways to join (each with a source and check date)
  badgerplan.db                         # generated SQLite (git-ignored)
  raw/                                  # raw scraped data (git-ignored, rebuildable)
  certificates/cache/, live_dates/cache/  # last good copy of each live read (git-ignored)
scripts/
  scrape_uw_guide.py     # scrape the UW Guide: all courses, all undergraduate requirements, named options
  fetch_uwcourses.py     # download uw-coursemap-data (Madgrades history + RMP summaries)
  build_snapshot.py      # raw data → normalized snapshot (requirements, prerequisites, offering seasons, grades, instructors)
  init_db.py             # snapshot → SQLite
  fetch_enroll.py        # Course Search & Enroll → data/enroll/<term>.json.gz
  build_campus_map.py    # data for the home-page campus map
  fill_descriptions.py   # restore course descriptions truncated in an old snapshot
  validate_discovery.py  # check discovery.json: sources, dates, course codes in the catalog; reports entries not verified for 90+ days
  capture_screenshots.py # regenerate docs/screenshots/ from a running copy of the app
src/
  ingest/
    codes.py             # course-code normalization; cross-listed aliases (COMP SCI/MATH 240)
    guide_parser.py      # Guide requirement tables → requirement blocks (all / choose / credits / pattern / variants)
    guide_page.py        # one Guide program page → raw dict; shared by the scraper and the live certificate reader
    designations.py      # course designation → tags (comm_a, ethnic, hum, ge_ha …)
    uwcm.py              # Madgrades distributions, offering history, RMP summaries
  requisites.py          # prerequisite text parser + three-valued evaluation + shortest prerequisite chain
  degree_rules.py        # university- and college-level degree rules (hand-coded, with Guide links)
  audit.py               # DARS-style audit (one course per block within a program; sharing allowed across programs)
  planner.py             # course selection + prerequisite expansion + gen-ed fill + term scheduling + validation (up to 4 majors and 3 certificates)
  analysis.py            # second-major overlap ranking
  catalog_db.py          # SQLite schema and queries
  transcript.py          # conservative transcript-text → local catalog matching (reviewed before import)
  web_app.py             # Starlette API + extensible grouped discovery search
  discovery.py           # lab index: organization tree, course links, search; validates sources and dates at startup
  live_events.py         # on-demand today.wisc.edu events with a 5-minute cache (stale / unavailable on failure)
  live_certificates.py   # certificate list and requirements read live from guide.wisc.edu; 6-hour cache, stale / unavailable states
  live_dates.py          # appointment windows from the Registrar page and term dates from Enroll; same cache rules
  enroll.py              # Enroll term data: snapshot reads, three-valued offering check, section parsing, live lookups + cache
  timeline.py            # appointment windows + add/drop deadlines → a personal timeline
web/static/              # no-build front end (index.html / styles.css / app.js / campus-map.json)
  transcript.js          # reads a transcript in the browser (PDFs through vendor/pdfjs); only course numbers go to the server
  schedule.js            # next-term schedule solver + .ics export
  labs.js                # pure template functions for lab lists / detail / "related labs" on course pages (testable in Node)
  saved.js               # saved labs / events in localStorage: toggle, undo, merge, expiry, and lab contact status (pure functions)
  opportunities.js       # Opportunities page: ways to join a lab, other routes, labs related to your plan, events
  guides.js              # four preparation guides (find a lab / what student jobs mean / résumé / interview): image left, text right, each step with an official UW source; the art is inline SVG
tests/                   # 110+ Python unit and integration tests and 80+ JS tests (CI runs both on every push)
legacy/                  # hackathon prototypes (Java optimizer, Streamlit, old static pages)
```

### Database tables

`courses` · `course_aliases` · `course_tags` · `course_prereqs` · `grade_distributions` · `instructors` · `course_instructors` · `programs` · `requirement_blocks` · `requirement_slots` · `requirement_options` · `saved_plans` · `sources` · `meta`

Example: which programs require COMP SCI 400?

```sql
SELECT DISTINCT p.name FROM requirement_options o
JOIN requirement_slots s ON s.id = o.slot_id
JOIN requirement_blocks b ON b.id = s.block_id
JOIN programs p ON p.id = b.program_id
WHERE o.course_code = 'COMP SCI 400' AND b.section = 'major';
```

### API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/meta` | Catalog year, statistics, data sources, tag names |
| GET | `/api/search?q=` | Unified home-page search; returns entity groups with `type/label/results`, so labs and events were added without changing the page |
| GET | `/api/labs` · `/api/labs/{id}` | Lab list (filter by q / topic / professor / org / area) and detail (with related courses and the reason for each) |
| GET | `/api/faculty` | Faculty cards (filter by q / program / tag / theme); returns `programs` (source and check date for each roster) and `people` |
| GET | `/api/opportunities` | Campus-wide research entry points (for example URS, with a check date); each lab's join links come with `/api/labs` |
| GET | `/api/events?q=` | Live search of today.wisc.edu events; `status` is live / stale / unavailable; `ends_at` is set only when the calendar publishes an end time |
| GET | `/api/programs` · `/api/programs/{id}` | Program list / requirement tree (a certificate id is read live from the Guide) |
| GET | `/api/certificates` | The certificate list read live from the Guide, with `status` and `fetched_at` |
| GET | `/api/programs/{id}/second-majors` | Second-major overlap ranking |
| GET | `/api/courses?q=&tag=` · `/api/courses/{code}` | Search / course detail (grades, instructors, prerequisite tree, courses it unlocks, programs it counts toward) |
| POST | `/api/plan/generate` | Build a plan (at most 4 majors and 3 certificates, majors first) |
| POST | `/api/plan/validate` | Validate an edited plan and return the full audit; `offerings` marks courses confirmed on the published schedule |
| POST | `/api/catalog/resolve` | After the browser reads a transcript, send only course-number guesses (for example `["COMP SCI 400","SCI 400"]`); returns catalog courses. Grades never leave the browser |
| POST | `/api/transcript/parse` | Older server-side parser (kept for compatibility) |
| GET | `/api/terms` | Enroll terms: class start and end, and the regular session's add / drop-without-DR / drop / edit deadlines |
| GET | `/api/terms/{term}/sections?codes=` | Sections, times, rooms and seats per course (snapshot → cache → live) |
| GET | `/api/timeline?standing=` | Personal key dates: your class's enrollment window and the add/drop deadlines, with sources, plus a `live` block saying when each source was last read |
| GET/POST/DELETE | `/api/plans` · `/api/plans/{id}` | Saved plans |

## Refreshing data (once a year)

```bash
python scripts/scrape_uw_guide.py      # → data/raw/guide/
python scripts/fetch_uwcourses.py      # → data/raw/uwcm/ (about 215 MB, resumable)
python scripts/build_snapshot.py       # → data/snapshot/badgerplan-2026-27.json.gz
python scripts/init_db.py --force
python scripts/build_campus_map.py     # → web/static/campus-map.json (home-page campus map, one Spring 2026 week)
```

Descriptions in an older snapshot were cut at 600 characters; `python scripts/fill_descriptions.py` restores them from uw-coursemap-data (only when the beginning matches). Run `init_db.py --force` afterwards.

## Sources and trust

| Data | Source | Use |
|---|---|---|
| Program requirements, courses, credits, designations, prerequisite text | [UW–Madison Guide](https://guide.wisc.edu/) 2026–27 (official) | Hard constraints |
| Certificates | The same Guide, read live while the app runs | Hard constraints |
| Enrollment appointment windows | [Office of the Registrar](https://registrar.wisc.edu/enrollment-appointment-times/), read live | Key dates |
| Term dates, add/drop deadlines, sections | [Course Search & Enroll](https://public.enroll.wisc.edu/), read live with snapshots as the fallback | Key dates, schedule |
| Events | [today.wisc.edu](https://today.wisc.edu/api-docs/), read live | Events list |
| Grade distributions, term history, instructors | [Madgrades](https://madgrades.com/) via [uw-coursemap-data](https://github.com/twangodev/uw-coursemap-data) (MIT; the data behind uwcourses.com) | Soft reference / ranking preference |
| Instructor ratings | Rate My Professors summaries (same source) | Summary and link only, no reviews |
| Offering seasons | Inferred from the last five years of grade records | Scheduling constraint (when there is no record, Fall and Spring are allowed with a notice) |

**Madgrades API:** no separate token is needed, because the open-source repository above already contains all Madgrades history. `src/integrations/madgrades.py` remains as an optional client for the official API.

### What is live and what is not

- **Live (read while the app runs, cached briefly):** events (5 minutes), enrollment appointment windows and term dates and deadlines (6 hours), certificates (6 hours), and individual course sections when public.enroll.wisc.edu is reachable.
- **Fallbacks:** when a source cannot be reached, the last good copy is shown with its read time and a "stale" mark; with no copy at all the item is shown as unavailable. Dates are never filled in by guessing.
- **Not live:** the yearly catalog snapshot (programs, courses, prerequisites, grades), the campus map (built from one representative week of Spring 2026 class meetings), and the lab and faculty rosters (hand-verified, each with a check date).

### Known limitations

- Requirement parsing is heuristic: 137 programs parse with high confidence, 92 medium, 24 low (complex structures such as music performance or the per-language Asian-language tracks), and 9 have no fixed requirements (Individual Major and similar) or keep them on a named-option page. Low-confidence blocks are marked "verify" in the interface.
- Regression test: a four-year plan is generated automatically for each of the 253 parseable programs. 169 reach at least 90% of requirements and 147 reach 100%.
- Rules such as language units (high-school language), GPA / residence, honors, and "at most N credits may be double-counted" must be ticked manually in the audit or checked against DARS.
- The cap on credits shared between two majors varies by college. Only the amount shared is shown; it is not capped automatically.
- Certificates are read from the Guide with the same parser as majors, so unusual layouts (variants, complex tables) may show lower confidence; check the linked Guide page.
- A transcript PDF must contain selectable text; scanned copies need OCR first. Course matching and credit values are planning aids only; the final transfer result is whatever DARS and the official credit evaluation say.

### Labs and events

The home-page search returns unified `groups[]`: courses, professors, programs, labs (`src/discovery.py`) and live events (`src/live_events.py`). A course page shows its related labs, and a lab page lists related courses with the reason for each. These links mean "related topic", never "prerequisite".

Lab data lives in `data/discovery.json`. Every lab must have a description, an official source link, a check date and one field (`field`, from the `fields` list at the top of the file; the Labs page groups and filters by field), and every course link must have a reason. New labs come from departments' official research-group pages (so far CS and Physics); recruiting status is always unknown unless an official page says otherwise. After editing, run:

```bash
python scripts/validate_discovery.py                              # structure, sources, dates, course codes
python scripts/validate_discovery.py --strict --max-age-days 60   # treat stale entries as errors too
```

You can save labs and events from the Lab page and the events list (the Saved area of the Opportunities page shows them, with undo) and export events to `.ics`. Saved items live only in this browser's localStorage and travel with the exported plan JSON. Saved events are snapshots and are removed the day after they end.

### Lab contact log

A saved lab has a status in the Saved area of the Opportunities page (Interested → Emailed → Followed up → Meeting set → Joined / Declined) and a note. Changing the status records today's date in Madison time. A lab that stays at Emailed for seven days gets a "Follow up" prompt and moves to the top. Notes are saved when you finish typing, so typing is never interrupted. Status and notes live in this browser's localStorage and travel with the plan JSON (on import, an existing status wins and only labs without one are filled in). The data is a plain `{id, status, updated, note}`, so a future AI assistant (looking up professors' papers, networking) can read it directly.

### Outreach tracker

`/opportunities/tracker` turns all saved labs into one table (lab, field, status, date of last change, days since, note, website). Status and notes are edited in place and saved immediately, and other tabs of the same browser stay in sync. Saved labs appear automatically, so nothing needs importing; labs on a professor's own website can be added by hand below the table (https links only). "Download CSV" produces a file for Excel or Google Sheets; cells starting with `=`, `+`, `-` or `@` get a leading apostrophe so they are never run as formulas. Data lives only in this browser, and the table does not sync to Google Sheets; export again when you need a fresh CSV.

### Lab fields

Each lab has one main field. When fields overlap, add `also_fields` (a list of other field ids): filtering by any of them finds the lab, but the list shows it only under its main field. CS is not split into several large groups; directions inside CS are shown as area tags. Current fields: computer science, physics and astronomy, health and medical imaging, electrical and computer engineering, biomedical engineering, statistics and data science, mathematics, food science and biochemistry. Chemistry, genetics, neuroscience, animal and dairy sciences and psychology publish only "how to find a lab" guidance, not a readable lab list, so the Opportunities page links to their official entry points instead. Psychology publishes only a table of which labs are recruiting undergraduates, so only the official entry link is provided and labs are not entered one by one.

### Faculty cards

`/discover/faculty` lists faculty from thirteen rosters: CS, ECE, genetics, chemistry, neuroscience, animal and dairy sciences, psychology, statistics, physics, biomedical engineering, food and nutritional sciences, biochemistry and mathematics (572 people). Each card has an initials avatar, the department, research directions, tags, and a link to the department's own profile page. At the top is a two-row filter bar that is always visible (no hover menus, so it works on phones and with a keyboard): the first row is the department, and choosing one opens its research areas in the second row (with More beyond eight); click again to clear, and clicking a tag on a card does the same. Search and filters combine, and below them you see the result count and removable filter chips. With no filter each department shows 12 cards first, with Show all. The name on a card links to the department profile, and a card shows at most three tags. Colors follow the university brand (Badger Red #C5050C, Dark Red #9B0000, Light Gray #E1E5E7, Black #121212, from brand.wisc.edu); red is used only for selected filters and links.

All rosters come from official department pages, read in the built-in browser. How each roster is read:

- **CS**: the research-groups page (names and group). **ECE**: the faculty advisors on eight research-area pages. **Genetics**: the PhD mentors page (name, department, one line of research).
- **Chemistry**: eight division pages (the group is the tag; a person can be in several). **Neuroscience**: the five research-area pages of the Neuroscience Training Program, which is a graduate-training roster; mentors not on any area page are left out.
- **Animal and dairy sciences**: the department's people page; the tag is the area written in the title, and people whose title names no area are left out. **Psychology**: the department's faculty page, with each person's own lab name and website; the tag is one of five research areas, and people with no area are left out.
- **Statistics**: the Research Interests page (only current faculty with a research-interest line; tags are the phrases in that line), plus nine people whose profile pages have research-interest text. **Physics**: the research page's 17 areas (a person is included only if also on the faculty page).
- **Biomedical engineering**: core faculty on seven research-area pages. **Food and nutritional sciences**: the research-faculty page and the one-line research direction on each profile (recruiting status on those profiles changes every term, so it is not copied; see the profile). The first tag distinguishes Food Science from Nutritional Sciences.
- **Biochemistry**: the faculty page and its 13 research-area filters. A person can belong to many areas, so the tag cap is raised to 14.
- **Mathematics**: the department's faculty list. Each profile shows one department-assigned specialization, which is the tag (new faculty and affiliated professors without one are left out; each person has one tag).

Tags come only from these pages. CS and ECE use the group or area name; genetics uses keyword rules over the one-line research direction (for example "plant" gives Plants) and falls back to the department name when nothing matches. Research descriptions are not written by us: if a page does not say it, we do not write it.

**Professors' photos are not stored or linked.** Cards use initials; photos, papers and contact details are on the department profile, one click away. Data validation rejects `photo`, `image` and similar fields. A personal or lab website is added only if it is https and listed on an official page (none yet). A person who is on two rosters (for example Kassem Fawaz) appears as two cards.

### Theme tags and the Start research page

Faculty cards have two levels of classification: the department's own research areas, and eight cross-department themes (ML and AI, Neuroscience, Imaging and Optics, Computational Biology, Quantum, Microbes, Health and Medicine, Sustainability and Energy). Themes are not stored in `discovery.json` and are not a human judgment. `FACULTY_THEMES` in `src/discovery.py` is a set of keywords, and a theme applies only when a keyword appears in that person's own tags or research text (the same idea as the genetics keyword rule), so every theme traces back to wording on a department page. `/api/faculty` accepts a `theme` parameter, every person carries `themes`, and the response includes the head-count per theme. The faculty page has a theme row under the department and research-area rows, and it combines with them and with search.

`/discover/research` (Start research in the navigation) is an introduction for undergraduates new to research: why do research (6 points), how to start (6 steps, image left and text right), directions by department (one icon card per department with the head-count and its three most common research areas), and directions by theme. The reasons and steps are paraphrased from the [WISCIENCE Guide to Undergraduate Research](https://wiscience.wisc.edu/resources/undergrad-resources/guide-to-undergraduate-research/) (CC BY-NC 4.0) and the existing "Find a research lab" guide. The page has no deadlines, pay or positions, and no photos of people; all icons and illustrations are original line art.

The page also has two sections with direct links. **Meet people** covers professors, students doing research, LinkedIn, Badger Bridge, email, talks and events, and advisors, plus an email skeleton you can reword. **Programs and funding** covers undergraduate research programs, Hilldale, Holstrom and the undergraduate symposium. Every link comes from an official university page that was read (UW Academic and Career Advising, SuccessWorks, WISCIENCE, research.wisc.edu, the Wisconsin Alumni Association, the UW events calendar), and each department card links to that department's own roster. The page gives links only: no dates, amounts or openings, so eligibility and timing are whatever the official pages say.

### Preparation guides (student jobs and research)

BadgerPlan does not list lab openings or student jobs. "Get ready to apply" at the top of the Opportunities page links to the official UW Student Jobs list and to four guides (`/opportunities/guides/<slug>`: `find-a-lab`, `student-jobs`, `resume`, `interview`). The content is in `web/static/guides.js` and is a paraphrase of official UW pages (not quotation); every step links its source and the page footer states when it was last checked. When you change content, update `GUIDES_CHECKED`; `tests/js/guides.test.mjs` checks that every step has an https source, that its illustration exists, and that internal links resolve. The findings of the source review are in `docs/P1_SOURCE_AUDIT.md`.

### Navigation

The top bar has the main areas (Plan, Discover, Opportunities). Each area shows its own section bar under it: Plan has Degree plan, Requirements, Next term, Key dates and Double major; Discover has Start research, Courses, Professors, Majors, Labs and Faculty; Opportunities has Overview, Tracker, Find a lab, Student jobs, Resume and Interviews. The current page is highlighted in the bar.

What is still missing (Student Jobs, and application deadlines for research opportunities) is listed in the implementation progress of [docs/UNIVERSAL_DISCOVERY_PLAN.md](docs/UNIVERSAL_DISCOVERY_PLAN.md). The current version does not show empty entry points that have no real data behind them.

For the longer audit and roadmap see [docs/ANALYSIS.md](docs/ANALYSIS.md).

## Suggested GitHub topics

`uw-madison` · `university-of-wisconsin` · `course-planner` · `degree-audit` · `dars` · `academic-planning` · `starlette` · `python` · `vanilla-js` · `education` · `student-tools` · `undergraduate-research`

To set them from a terminal that is signed in to your GitHub account:

```bash
gh repo edit Sherry1247/CourseOptimizer --add-topic uw-madison --add-topic course-planner --add-topic degree-audit --add-topic dars --add-topic academic-planning --add-topic starlette --add-topic python --add-topic vanilla-js --add-topic student-tools --add-topic undergraduate-research
```
