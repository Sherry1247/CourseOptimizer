# CourseOptimizer audit and improvement log

Updated: 2026-09-30

## 1. Problems before the improvements (second audit)

The first round moved the architecture to `SQLite → Python API → web page`, but the data layer was nearly empty:

| Problem | Before | Impact |
|---|---|---|
| Prerequisites | Only **5** prerequisite rows for 8,958 courses | The importer's AST parsing failed, so prerequisite checks did nothing |
| Offering seasons | 27 courses had Fall/Spring | No way to tell when other courses can be taken |
| Programs | 3 (CS / Econ / Math), 16 required courses in total | A double major was just the intersection of two short lists |
| Requirement model | Read only `all_of`; `choose_n` / `min_credits` unused | Could not express "choose N courses", "N credits" or "pick one track" |
| Degree / general education | None | Could not tell whether 120 credits, breadth, Comm A/B or QR were met |
| Madgrades / RMP | 30 made-up hackathon rows | GPA figures were not trustworthy |
| Front end | No audit panel, no course detail, no transfer-credit mapping | Far from "DARS" |
| Cross-listing | `COMP SCI 240` and `MATH 240` treated as two courses | Program requirements failed to match |

## 2. What this round delivered

### Data

- **Full scrape of the UW Guide 2026–27**: 10,445 course blocks (8,982 courses after merging cross-listings), 204 undergraduate majors and 58 named options. `scripts/scrape_uw_guide.py` can be re-run every year, and its output is byte-for-byte identical to this round's browser extraction (there is a test).
- **Prerequisite parser** (`src/requisites.py`): builds an AND/OR tree from the Guide text plus linked course codes. It handles shorthand (`MATH 211, 217, or 221`), retired courses, historical notes such as `(215 prior to Fall 2024)`, in-sentence `not open to` exclusions, `concurrent enrollment in X` same-term co-requisites, placement, class standing and ESL limits. 7,830 courses have structured prerequisites.
- **Madgrades + RMP**: from the open-source data repository behind uwcourses.com (MIT). Grade distributions for 8,536 courses (cumulative plus the last 10 terms, with instructors) and RMP summaries for 2,195 instructors. Only summary numbers are kept, never reviews.
- **Offering seasons**: based mainly on five years of grade records; the published "typically offered" field is used only as a union (in the export it reflects only the latest term, and on its own it would mark SPANISH 101 as a summer-only course).

### Requirement parsing (`src/ingest/guide_parser.py`)

Recognizes `Complete one/two:`, `(three required)`, `N credits from`, `one course from four of the eight categories`, `Option A/B`, sibling `X Emphasis` tracks, named options, table total-credit rows (used to tell "all required" from a "credit pool"), and rule sentences inside paragraphs. Each block carries a confidence:

| Confidence | Programs |
|---|---|
| high | 137 |
| medium | 92 |
| low | 24 |
| no fixed requirements (Individual Major, etc.) | 9 |

### Planning engine (`src/planner.py` + `src/audit.py`)

1. Courses are chosen per requirement block, scored on: double-major overlap (highest weight), whether they also satisfy gen-ed, prerequisite-chain length, whether the course has run recently, the Guide's four-year sample, Madgrades GPA (weighted by preference), and conflicts with mutually exclusive courses.
2. Prerequisite expansion picks the cheapest path through OR branches, and excludes cycles caused by already planned courses that depend on the current one (SPANISH 226 ← 204 or 311, while 311 in turn needs 226).
3. Redundant courses displaced by shared courses are removed, and the plan is refilled.
4. College and general-education rules are filled with high-enrollment, low-barrier courses that cover several tags at once (ESL / ROTC / honors-only courses are not recommended).
5. Term scheduling: critical path first; co-requisites in the same term; class year derived from the term count; at most three 400+ courses and two courses with historical GPA < 3.0 per term; major courses spread evenly; electives fill up to 120 credits and are spread out.
6. One validation function serves both generated results and plans the user edits by dragging.

### Regression results

A four-year plan (Fall 2026 → Spring 2030, no summers, 15-credit target) was generated for all 253 programs that have requirements:

| Requirement satisfaction | Programs |
|---|---|
| 100% | 147 |
| ≥ 90% | 169 |
| ≥ 75% | 215 |
| ≥ 50% | 245 |

CS BS + Data Science BS double major: both programs, the college and Core GenEd are all satisfied, 9 courses are shared, and there are no prerequisite conflicts.

## 3. Still needs manual or follow-up work

1. **Low-confidence programs**: music-performance tracks, Asian languages (choose one route per language), Agroecology, Horticulture and others have unusual requirement structures and need a manual review or dedicated rules.
2. **Credit caps and double counting**: each college's limits on credits shared between double majors, and "counts only once" limits inside a major, are currently only noted in text.
3. **Live Course Search & Enroll section data** (time conflicts, seats) was not connected at the time of this audit; Madgrades history lags by about one term. *(Update: sections, term dates and add/drop deadlines are now read from Enroll, and enrollment appointment windows from the Registrar; see the README.)*
4. **AP/IB credit table**: students currently map credits to UW courses by hand; the official UW AP table could be scraped to map them automatically.
5. **Multi-user deployment**: needs accounts, authentication and PostgreSQL before the service is offered publicly.
