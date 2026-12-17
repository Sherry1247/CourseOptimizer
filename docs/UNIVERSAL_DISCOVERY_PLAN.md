# BadgerPlan unified discovery and academic opportunities plan

Status: P0 is complete and checked item by item (see "Implementation progress"); for P1 the route of "link to official sources + preparation guides" was chosen and the guides are done, while the Student Job / Research Opportunity data entities have not been started; P2 has not been started  
Updated: 2026-12-13 (P0 acceptance criteria checked one by one)

## Implementation progress (2026-12-13)

| P0 item | Status |
|---|---|
| Top-level navigation Plan / Discover / Opportunities, with Labs under Discover | Done |
| Home-page unified search returns Courses and Labs, and adds live Events (today.wisc.edu) | Done |
| "Related labs" on the course page; "Related courses" with reason, source and check date on the lab page | Done |
| Opportunities page: official ways to join a lab, other research entry points, labs related to your plan, related events | Done |
| Lab data quality checks (`scripts/validate_discovery.py` and `tests/test_discovery.py`) | Done |
| Save Lab / Event: Save on the Lab page and event rows, the Saved area of the Opportunities page, kept after refresh, Undo; exported and imported with the plan JSON | Done (stored only in this browser; an event is a snapshot and is removed automatically the day after it ends) |
| Event `.ics` export (Add to calendar on event rows and in the Saved area) | Done; export of application deadlines waits for Research Opportunity data (P1) |
| Remaining P0 acceptance criteria | Checked one by one, see the table below |

### P0 acceptance criteria, checked one by one (2026-12-13)

| Criterion | Result | Notes |
|---|---|---|
| The same query returns real Course, Lab and Event results | Passed, one item unverified | Course / Lab come from `/api/search`, Event from `/api/events`. The development environment cannot reach today.wisc.edu, so rendering and failure fallback were verified only with mock data, never against the real interface |
| Only one clear top-level navigation layer; the current area has text and an active state | Passed, one item unverified | Top-level navigation Home / Plan / Discover / Opportunities; the current item has `active` and `aria-current="page"`. The look on a real phone has not been checked |
| Old `/explore/*` redirects keep query parameters; going back restores filters and scroll position | Passed | Redirects keep the parameters; filters are in the URL; scroll position is recorded per history entry and restored on back and refresh (new this round) |
| Every Course–Lab relationship shows a reason and source | Passed (added this round) | Before, only a "related topic" badge was shown. Now the course page and the Lab page show the reason, confidence and source link |
| prerequisite / recommended / related are distinguished | Passed | The existing data has only "related topic"; the page shows the type and states that it is "not a prerequisite". Other types require verified data first |
| Save Lab / Event, kept after refresh, Undo | Passed | |
| Event `.ics` can be read by common calendar clients | Passed, one item unverified | Verified with an independent iCalendar parsing library: UTC times, escaping, folded Chinese titles, all-day multi-day events. Never actually imported into Apple / Google / Outlook |
| No results, past, cancelled, missing time and uncertain data all have an actionable explanation | Partly passed | No results, calendar unavailable, stale list, Labs and join pages not verified for 90+ days, and missing dates all have explanations. The calendar API has no "cancelled" field, so cancellation cannot be detected, and the page tells people to check the event page. **Events that arrive without a start time are dropped, and the page does not say so** |
| The keyboard can complete search, open a result, save and export to a calendar | Passed (two problems fixed this round) | Before, search results closed 180 ms after losing focus, and live events redrew the list on arrival and dropped focus. Now the arrow keys move between results and Esc returns to the input; saving and exporting are native buttons |

Conclusion: P0 can be considered complete. What remains is one gap (events without a start time are silently dropped) and three items that need a real environment to confirm (the real events API, the look on a phone, a real calendar client).

The text below is the original plan written on 2026-12-08, kept unchanged.

## 1. Decision summary

BadgerPlan's next step should not be to add two more unrelated navigation pages for `Lab` and `Event`, but to extend the product into a UW academic relationship network that uses the student's plan as context:

- **Course** tells students what they can study and how it satisfies the degree and prepares them for future opportunities.
- **Professor** connects courses, research directions, labs and events.
- **Major** connects degree requirements, course paths and related research directions.
- **Lab** explains what is researched, who leads it, what preparation is needed and which opportunities currently exist.
- **Research Opportunity** explains what students can apply for, when, and which skills and courses are needed.
- **Student Job** explains what work students can do on campus, which skills are needed, the time commitment and the application deadline.
- **Event** explains when and where to take part, and goes straight into the student's calendar.

The core product promise moves from "find an object" to:

> **Discover a direction, understand how it relates to you, and put the next step into your plan.**

The first phase should aim at one small but complete vertical slice: the home-page unified search returns Courses, Labs and Events together; a course detail page explains related Labs; a Lab detail page explains recommended preparation courses; and the user can save a Lab/Event and export an Event or application deadline to a calendar. Student Jobs join in P1 using the same Opportunity foundation, rather than becoming a separate, isolated product.

## 2. Current foundation and data boundaries

### Already available and reusable

| Capability | Current implementation | Next use |
|---|---|---|
| Unified search | `GET /api/search?q=` already returns Course, Professor and Major as `groups` | Add Lab, Research Opportunity, Student Job and Event while keeping the response structure |
| Course detail | Course, prerequisite tree, grades, instructors, offering history, programs it counts toward | Add "related labs" and "why related" |
| Professor detail | Teaching history and summarized rating information | Add relationships to Lab, Research Opportunity and Event |
| Major detail | Structured requirement blocks with confidence | Add related research directions without presenting inference as official requirements |
| Current plan context | Completed courses, planned courses, programs, terms, audit result | Judge the student's readiness for a Lab or Opportunity |
| Browser persistence | The public site already has `localStorage` drafts and saved plans | P0 saves favorites and status first, with no account system required |
| Calendar export | Course sections and key dates already generate `.ics` | Reuse for Event and Opportunity-deadline calendar export |
| Source and confidence | Courses and program requirements already express source and confidence | Every new relationship must also record its source, update time and confidence |

### Not available today, and must not be faked

The current database has none of the following structured data:

- Lab name, summary, research directions, lead, members, website and recruiting status;
- Research Opportunity position type, eligibility, skills, application link and deadline;
- Student Job employer, job category, hours, pay, work-study eligibility, location, application link and deadline;
- Event time, place, organizer, online link and cancellation/change status;
- Verified relationships between Course and Lab;
- Lab-recommended courses and their reasons;
- Formal Professor–Lab affiliation;
- A Topic / Skill taxonomy shared across objects.

Until such data enters a controlled data pipeline, the interface must not show invented recommendations, match scores or "right for you" ratings.

## 3. Product information architecture

### The navigation problem

The previous `Home / Plan / Explore` looked tidy, but `Explore` carried the course catalog, the people directory, the program directory, Labs, Research Opportunities and Events at once, which is too broad a level. It mixes "browsing objects" with "completing tasks": looking for courses is understanding an academic path, while looking for a job or an application opportunity is taking action, and the two should not be stuffed into one catch-all menu.

Meanwhile, `Saved & opportunities` inside Plan is reasonable, but without a separate Opportunities entry a student must already know something has been saved to understand where to look for it, so discoverability is weak.

### Recommended top-level navigation: organized by student task

```text
Home
Plan
  Degree plan
  Degree audit
  Double major
  Saved & applications
Discover
  All
  Courses
  People
  Majors
  Labs
Opportunities
  Research opportunities
  Student jobs
  Events
```

The suggested desktop top bar is:

```text
[BadgerPlan]   Plan   Discover   Opportunities           [Search UW…]  [Saved]
```

- The brand mark returns to Home, so a `Home` text item is not needed.
- `Plan` answers "what do I need to finish, and when".
- `Discover` answers "what courses, majors, professors and research directions does UW have".
- `Opportunities` answers "what can I apply for, attend or work at right now".
- Global Search is always reachable but does not compete with the top-level navigation for visual rank.
- Saved is a utility action with a text label; it lands on `Plan → Saved & applications`.

The top level follows student tasks, not database table names. Course, Professor, Major and Lab are the scope of objects in Discover; Research Opportunity, Student Job and Event are the scope of actions in Opportunities. All of them still take part in the home-page unified search.

### Secondary navigation and responsive rules

- Desktop: after entering `Plan`, `Discover` or `Opportunities`, use a stable secondary tab / local navigation under the page title; do not show a same-level sidebar as well.
- Mobile: keep only the four top-level entries `Home / Plan / Discover / Opportunities` at the bottom; secondary scopes switch inside the page.
- Both the current top-level and secondary positions must have text and a visible active state, and must not rely on an icon or UW red alone.
- Detail pages for Course, Lab, Job and so on use a breadcrumb; returning to search results restores the original query, filters and scroll position.
- Every deep page has a stable URL, so it can be saved, shared and used as a target for future notifications.

`Saved & applications` still belongs to Plan because it expresses "what I am preparing to do next". `Opportunities` is the discovery entry; `Saved & applications` is the personal-progress entry. The two have different jobs and are not duplicate navigation.

### Structures not adopted

- Do not put seven identical rounded feature cards on the home page; that weakens the relationships between objects and creates a generic AI/SaaS dashboard feel.
- Do not copy a completely different search experience for each object.
- Do not turn Labs, Jobs and Events into islands unrelated to the Degree Plan.
- Do not pile every object into one very long `Explore` dropdown.
- Do not replace explainable course, skill, deadline and source evidence with a "match percentage".

### Home-page structure

The home page continues to center on one main search / action surface:

```text
What are you looking for at UW?
[ CS 400, machine learning, robotics lab, student job, seminar... ]

Courses
  COMP SCI 532 — Matrix Methods in Machine Learning       View · Add to plan

Labs
  Example Lab — Machine learning, accessibility           Save · View preparation

Student jobs
  Example Assistant — 10 hr/week · Apply by Dec 18        Save · View job

Events
  Example Seminar — Dec 12, 4:00 PM                       Add to calendar
```

Results are compact rows grouped by type, not a card grid. Every row must have an object type, a title, one or two key metadata items, the reason for the match and one primary action suited to the object. Autocomplete stays; with no results, offer a spelling suggestion, related categories or a path to full search, to avoid a dead end.

## 4. Core objects and the relationship model

```mermaid
graph LR
  Major -->|requires or recommends| Course
  Professor -->|teaches| Course
  Professor -->|leads or affiliates with| Lab
  Lab -->|offers| Opportunity[Research Opportunity]
  Lab -->|may employ| Job[Student Job]
  Lab -->|hosts| Event
  Course -->|builds preparation for| Lab
  Course -->|builds| Skill
  Lab -->|uses| Skill
  Opportunity -->|requires or prefers| Skill
  Job -->|requires or prefers| Skill
  Course -->|may build preparation for| Job
  Event -->|covers| Topic
  Course -->|covers| Topic
  Lab -->|researches| Topic
```

### Shared taxonomy

`Topic` and `Skill` should become a relationship layer across objects, not free-text tags stuffed into each table separately.

- Topic examples: machine learning, human-computer interaction, public health.
- Skill examples: Python, wet-lab techniques, statistical modeling.
- Department / academic unit stays as an organizational dimension.

Topic is for "what is researched" and Skill is for "what is needed or developed". The two must not be mixed.

### Every relationship must be explainable

A Course → Lab or Lab → Course relationship has at least:

- `relationship_type`: prerequisite, recommended preparation, related topic, frequently used;
- `rationale`: one readable sentence;
- `source_url` and `source_name`;
- `last_verified_at`;
- `confidence`: official, curated, inferred;
- `review_status`: pending, verified, retired.

The interface must express the nature of a relationship with a text label, never color alone. An `inferred` relationship must not be shown as an official prerequisite.

## 5. Suggested data model

The following is the logical model of the new tables; the actual migration should follow the existing SQLite and `catalog_db.py` conventions.

### Entity tables

| Table | Required fields |
|---|---|
| `labs` | `id`, `name`, `summary`, `department`, `website_url`, `recruiting_status`, `source_url`, `last_verified_at` |
| `research_opportunities` | `id`, `lab_id`, `title`, `summary`, `opportunity_type`, `eligibility`, `compensation`, `application_url`, `deadline_at`, `status`, `source_url`, `last_verified_at` |
| `student_jobs` | `id`, `title`, `employer`, `department`, `job_category`, `employment_type`, `work_study_eligible`, `hours_per_week`, `compensation_text`, `location`, `term`, `application_url`, `deadline_at`, `status`, `source_url`, `last_verified_at` |
| `events` | `id`, `title`, `summary`, `event_type`, `starts_at`, `ends_at`, `location`, `online_url`, `organizer`, `source_url`, `last_verified_at`, `status` |
| `topics` | `id`, `name`, `slug` |
| `skills` | `id`, `name`, `slug` |

### Relationship tables

| Table | Purpose |
|---|---|
| `lab_professors` | Lead / member / collaborator relationship between Professor and Lab |
| `lab_courses` | Courses a Lab recommends or relates to, with relationship type, reason and source |
| `entity_topics` | Topic relationships for Course, Lab, Opportunity, Student Job and Event |
| `entity_skills` | Skills a Course develops, a Lab uses, or an Opportunity / Student Job requires |
| `opportunity_courses` | Explicit required / preferred coursework |
| `job_courses` | Courses a Student Job explicitly requires or recommends, with reason and source |
| `event_entities` | Hosting or related relationships between Event and Lab, Professor, Course, Major |

Polymorphic `entity_type + entity_id` relationships lack full foreign-key protection in SQLite. If generic relationship tables are used, import validation must check references; if database integrity matters more, split into explicit join tables per entity type. For P0 the recommendation is explicit tables for high-value relationships and a tested generic table for Topic/Skill.

### Saved items and plan status

P0 uses one generic client-side object:

```json
{
  "entityType": "lab",
  "entityId": "example-lab",
  "status": "saved",
  "note": "Interested in HCI research",
  "savedAt": "2026-12-06T18:00:00Z"
}
```

Status is kept to a few understandable values:

- Lab: `saved`;
- Opportunity: `saved`, `planning-to-apply`, `applied`;
- Student Job: `saved`, `planning-to-apply`, `applied`, `closed`;
- Event: `saved`, `attending`.

Keep it in browser storage first, and include it in the existing plan JSON import/export. Accounts and cross-device sync belong to Future; a full identity system must not be introduced for this in P0.

## 6. Unified search design

### API contract

Extend the existing endpoint instead of building a separate home-page search:

```http
GET /api/search?q=machine+learning&types=course,lab,student_job,event&limit=6
```

Keep the grouped response and a common minimum contract for results:

```json
{
  "type": "lab",
  "id": "example-lab",
  "title": "Example Lab",
  "meta": "Computer Sciences · machine learning",
  "href": "/labs/example-lab",
  "matchReasons": ["Research topic: machine learning"],
  "actions": ["save", "view-preparation"]
}
```

The home page takes only a few results per group; a neutral `/search` page carries the full results of all types, and the Discover / Opportunities pages handle paging, filtering and sorting within their own scope. A new type with no real data returns no empty placeholder card and shows no fake "Coming soon" result.

### Ranking principles

Do not blend raw scores of different entities into one unexplainable overall ranking. Recommended:

1. Rank within each entity type first;
2. The `All` view shows results grouped by type;
3. The top may show a few exact / strong matches, but each must show its match reason;
4. Use ranking signals in priority order: exact course number or name, title hit, Topic/Skill hit, verified relationship to the current plan, time validity;
5. Events must be down-ranked or excluded when ended, cancelled or out of date; Opportunities and Student Jobs must state clearly whether the deadline has passed.

Relevance to the current plan can only be a secondary ranking signal and must not hide exploration results outside the user's existing major.

### Filters

| Scope | First-screen filters | Expanded filters |
|---|---|---|
| All | Type, Topic | Department |
| Labs | Research area, Professor, Skill | Department, Recruiting status |
| Research opportunities | Deadline, Skill, Opportunity type | Paid/credit, eligibility, location mode |
| Student jobs | Job category, Deadline, Hours/week | Work-study, Pay, Term, Department, location mode |
| Events | Date, Topic, Event type | Organizer, location/online |

Filters appear progressively with the active type; do not show every field at once in the `All` view. On mobile use an openable Filter panel that shows the number of active filters once closed.

## 7. Key user flows

### 7.1 Home-page unified search

1. The user types a course number, topic, Lab, Student Job or event keyword.
2. Autocomplete returns grouped Courses, Professors, Majors, Labs, Research Opportunities, Student Jobs and Events.
3. The user can run an object-specific action directly, or open the detail.
4. Search results keep the current plan context, used to show facts such as "already in your plan" and "related course completed".

### 7.2 Discover a Lab from a course

The course detail gets a compact `Related labs` area:

| Lab | Relationship | Evidence | Action |
|---|---|---|---|
| Example Lab | Recommended preparation | Lab page lists this course | View lab / Save |

No unexplained "you may also like". If there is only a Topic inference, label it `Related topic` and `Inferred`, and keep it apart from official / manually verified relationships.

### 7.3 See the preparation path from a Lab

The Lab detail is organized in task order:

1. Lab overview: research directions, unit, lead, official link, data update time;
2. `Your preparation`: recommended courses compared with the user's completed / planned courses;
3. Recommended courses: a compact table with relationship type, reason, credits and prerequisites;
4. Skills: distinguish required, preferred and commonly used;
5. Open opportunities: status, deadline, eligibility and application entry;
6. Upcoming events: date, place and add to calendar;
7. Save Lab.

"Your preparation" states only verifiable facts, for example "2 of 3 recommended courses completed or planned". It must not claim the user already has a skill unless the data source supports it.

### 7.4 Save a Lab or Opportunity

- Give feedback immediately after saving, with Undo;
- Saved items go into `Plan → Saved & applications`;
- Saving does not automatically put courses into the degree plan;
- Courses a Lab recommends can be `View`ed or `Add to plan`ed one by one, and each time the term they would go into is shown;
- An Opportunity can record `planning-to-apply` and `applied`, but P0 does not build a full application-management system.

### 7.5 Add an Event to the calendar

- Reuse the existing `.ics` download;
- The file contains title, start/end time, place, official URL, description and a stable UID;
- An Opportunity deadline can also produce an all-day calendar item;
- When time, time zone or place is incomplete, disable the export and explain what is missing;
- Event cancellations or changes must show their status and last update time on the page.

### 7.6 Student Job discovery and application planning

1. The user arrives from `Opportunities → Student jobs` or the home-page unified search.
2. Result rows first show the employer/department, hours per week, pay information (if the source provides it), location and deadline.
3. The detail page distinguishes `required` from `preferred` skills/courses and shows the source; it must not claim a student is "eligible" from a course title.
4. The user can Save, mark `Planning to apply` / `Applied`, and add the deadline to the calendar.
5. If the Job has a clear relationship with a Lab or Professor, the detail page links back to the research context.
6. If structured hours and location are reliable, a hint may later appear in the semester workload, but a Student Job does not enter the timetable as a credit course.

Recommended Job detail order: position summary → hours/pay/location → eligibility and skills → verifiable preparation relative to the current plan → deadline and application entry → source and update time.

## 8. Page and route plan

| Route | Responsibility |
|---|---|
| `/search?q=` | Global full search; returns grouped results across Discover and Opportunities |
| `/discover` | Unified discovery entry for Course, Professor, Major and Lab |
| `/discover/courses` | Keep the existing course discovery; old `/explore` and `/explore/courses` redirect to the matching Discover route |
| `/discover/professors` | Keep professor discovery and gradually connect Lab/Event |
| `/discover/majors` | Keep program browsing |
| `/discover/labs` | Lab-specific filters and list |
| `/opportunities` | Unified action entry for Research, Student Jobs and Events |
| `/opportunities/research` | Research Opportunity search and deadline filter |
| `/opportunities/jobs` | Student Job search, hours and eligibility filters |
| `/opportunities/events` | Upcoming Events search and date filter |
| `/labs/{id}` | Lab detail and preparation path |
| `/research-opportunities/{id}` | Research Opportunity detail, eligibility, deadline and application entry |
| `/student-jobs/{id}` | Student Job detail, hours, eligibility, deadline and application entry |
| `/events/{id}` | Event detail, relationships and calendar actions |
| `/plan/saved` | Saved, preparing to apply, applied, and planning to attend items and jobs |

List pages are mainly compact result rows and tables; detail pages use section containers only when there is a real information hierarchy. Avoid creating a small card for every metadata item.

## 9. Data acquisition and governance

### Source strategy

New data sources must first be verified on a small scale before scraping is widened. Each candidate source needs its usage permission, structural stability and update frequency confirmed, including:

- Official UW department, research center and Lab pages;
- An official UW Events data source or an authorized feed;
- An official or authorized Student Jobs data source;
- Open opportunities published on professors' / labs' official pages;
- A small set of hand-maintained course–Lab preparation relationships.

This plan does not assume any candidate source already provides a stable API. A source audit should be completed before implementation, and sources registered in the existing `sources` system.

### Minimum quality bar for new data

- Every object must have a canonical URL and a stable ID;
- Every Event must have start and end times with a clear time zone;
- An Opportunity deadline must be allowed to be `unknown`, and dates must not be guessed;
- A Student Job's pay, work-study, hours and location are shown only when the source states them; missing values must not be inferred from the job category;
- Closed or past-deadline Jobs do not enter active results by default, and the reason for invalidation is kept for data auditing;
- A Lab's recruiting status must carry an update time and show `Status not recently verified` once stale;
- A Course–Lab recommendation must have a source or a manual review record;
- When an object is deleted or merged, keep a redirect or alias so saved items do not break;
- Every import produces an audit report of added, updated, invalidated and unmatched records.

## 10. Implementation priority

### P0 — A verifiable vertical slice of unified discovery

Goal: let a user go from one search through "discover → understand the relationship → save / add to plan or calendar".

| Type | Change |
|---|---|
| UX CHANGE | Reorganize the main navigation into Plan / Discover / Opportunities; mixed home-page results; Course → Lab; Lab → preparation courses; saving; Event calendar export; clearly show source, relationship type and update time |
| FRONTEND CHANGE | New navigation and secondary tabs; redirect old `/explore/*` routes; extend grouped-search rendering; new Lab/Event detail; Saved area inside Plan; reuse the Add-to-plan and `.ics` tools |
| BACKEND CHANGE | New entity query and detail APIs; extend `/api/search`; a unified result adapter; relationship queries |
| DATA CHANGE | Establish Lab/Event/Topic/Skill and key-relationship schemas; first import a small, manually verifiable dataset |

P0 acceptance criteria:

- The same query on the home page returns at least Course, Lab and Event types, all real results;
- On desktop and mobile alike there is only one clear top-level navigation layer, and the current area has text and an active state;
- Old Explore deep links keep their query parameters after redirecting, and the browser's Back button restores filters and scroll position;
- Every Course–Lab relationship shows a reason and source;
- The Lab page clearly distinguishes prerequisite, recommended and related;
- The user can save a Lab/Event, it survives a refresh, and Undo works;
- An Event `.ics` is read correctly by common calendar clients;
- No results, past, cancelled, missing time and uncertain-data states all have an actionable explanation;
- The keyboard can complete search, open a result, save and export to a calendar.

### P1 — Research Opportunity, Student Jobs and application planning

| Type | Change |
|---|---|
| UX CHANGE | Research/Job detail, eligibility / skill / hours / deadline filters, planning-to-apply / applied status |
| FRONTEND CHANGE | Research and Job list / detail; add a deadline to the calendar; Saved view grouped by status |
| BACKEND CHANGE | Research Opportunity and Student Job APIs, deadline/status filters, invalidation rules |
| DATA CHANGE | Structured opportunities and jobs, eligibility, skills, hours, pay, application URL, deadline and source |

Lab direction (2026-12-14): labs are grouped by field and filterable; the data comes from departments' official research-group pages and was added after checking each one; the contact log (status, date, notes, follow-up reminder) is implemented, along with a table view `/opportunities/tracker` (in-place editing, sync across tabs, CSV export, and manual addition of labs not on a list); overlapping fields are expressed with `also_fields`. Faculty cards (2026-12-14): `/discover/faculty` browses the 572 faculty of the CS, ECE, genetics, chemistry, neuroscience, animal and dairy sciences, psychology, statistics, physics, biomedical engineering, food and nutritional sciences, biochemistry and mathematics rosters by department, tag and keyword; a card has only an initials avatar, directions, tags and a link to the department profile, and stores no photo. Faculty cards also have cross-department themes (matched by keywords in the wording of each person's own pages, and not stored as data) and the introductory page `/discover/research`. The next plan is to connect an AI assistant that helps look up professors' papers and networks; the existing lab ids, professor names, contact status and notes are its input. Before connecting it, the terms of use of the paper data sources (such as PubMed, Crossref, OpenAlex) must be confirmed, and anything the AI produces must state its source and how it was generated, and must not be written straight into `discovery.json`.

P1 route change (2026-12-13, based on [P1_SOURCE_AUDIT.md](P1_SOURCE_AUDIT.md)): the official Student Jobs site has no API or data terms of use, and research programs usually do not publish current-cycle deadlines, so P1 does not scrape or show job postings for now; instead it sends people to the official page and adds four preparation guides (find a lab, what student jobs mean, résumé, interview; implemented, see `web/static/guides.js`). The items below that depend on job data (job filters, hiding closed postings, deadline `.ics`) are postponed until permission is obtained or usable data exists; the data-independent "application status" can be built first.

P1 acceptance criteria:

- A Student Job can be filtered by keyword, category, hours, work-study, location and deadline;
- A missing pay, hours or eligibility shows as unknown and is not inferred;
- Closed or past-deadline Jobs do not enter active results by default;
- Save, Planning to apply and Applied statuses survive a refresh and can be exported/imported together with the plan JSON;
- A deadline `.ics` contains a stable UID, a source URL and the correct date;
- A Job is never wrongly added to the course timetable or counted toward degree credits.

### P2 — Deepening the relationship network

| Type | Change |
|---|---|
| UX CHANGE | Explainable browsing paths for Professor ↔ Lab, Major ↔ Topic and Event ↔ Course |
| FRONTEND CHANGE | Relationship areas on professor and major detail; fuller Discover / Opportunities filters |
| BACKEND CHANGE | Cross-object relationship queries, search-index optimization, paging and caching |
| DATA CHANGE | Extend to more departments; build taxonomy-merge and manual-review tools |

### Future — Accounts, reminders and opportunity management

- Accounts and cross-device sync of saved items;
- Reminders for deadlines or event changes;
- Advisor/team sharing;
- Fuller application tracking;
- Authorized writing to a personal calendar;
- Personalized ranking once data quality is high enough, still showing the reasons and allowing it to be turned off.

## 11. Suggested implementation order

1. **Fix the navigation and route contract first**: confirm the responsibilities of Plan / Discover / Opportunities, the mobile entries, deep links and the redirect of the old `/explore/*`; do not build empty pages yet.
2. **Define the entity contracts**: settle the fields of Lab/Event/Research Opportunity/Student Job, the Topic/Skill vocabularies, relationship types, sources and invalidation rules.
3. **Build a small trustworthy dataset**: pick one department or 10–20 Labs, and manually verify the Course relationships and a few Events.
4. **Extend the database and queries**: migrate the schema, importer, quality report and detail API.
5. **Extend the existing unified search**: keep the `groups` contract, and add type filters, match reasons, the global `/search` results page and the Discover / Opportunities pages for each scope.
6. **Finish the Course ↔ Lab vertical flow**: go from a course into a Lab, and from a Lab see the preparation courses and add them to the plan.
7. **Add saving and the Plan connection**: local persistence, Undo, JSON import/export, a Saved view.
8. **Finish the Event flow**: detail, status, `.ics`, linked Lab/Course.
9. **Add Research Opportunity**: eligibility, skills, deadline and application status.
10. **Add Student Jobs**: hours, pay, work-study, location, deadline and application status; reuse the Opportunity foundation.
11. **Widen coverage**: only after the data-quality report is stable, extend to more departments and sources.

Every step should produce a testable vertical feature, and must not first create many empty pages.

## 12. Test plan

### Data tests

- Stable ID, canonical URL, relationship references and de-duplication;
- Time zones, multi-day events, cancelled events, unknown deadlines, closed Jobs;
- Missing sources, stale records and alias merging;
- Confidence and review status of Course–Lab relationships.

### API tests

- Search grouping stays backward compatible;
- Filters for `types`, Topic, Skill, Professor, date, hours, work-study and deadline;
- Default behavior for past / cancelled items;
- Results have complete `matchReasons`, `actions` and detail routes.

### Front-end tests

- Keyboard autocomplete, Escape, focus return and screen-reader labels;
- Empty-result suggestions and error recovery;
- Saving, Undo, restore after refresh, and import/export;
- Add-to-plan does not add a course twice;
- `.ics` UID, time zone, date and link;
- Compact desktop list and the mobile filter panel.

## 13. Success metrics

The number of pages is not a measure of success. Suggested tracking:

- The share of unified searches that lead to a detail page or an action;
- Effective conversion of Course → Lab and Lab → Course;
- The share of saved items that within 30 days are revisited, added to courses, added to the calendar, or moved into a Research/Job application status;
- The no-result rate and the query-rewrite rate;
- The share of past Events/Opportunities/Student Jobs that users see, which should be close to zero;
- The share of relationships with no source or past their verification period;
- Task completion rates on keyboard and mobile.

## 14. Explicitly not doing

P0 does not do the following:

- Automatically applying to a Lab or sending email for a student;
- Generating an unexplainable "research fit" from historical GPA, major or course lists;
- Automatically treating a saved Lab as a degree requirement;
- Scraping all of UW first and fixing data quality afterwards;
- Applying marketing card templates unrelated to courses to Labs/Events/Student Jobs;
- Claiming a course is a Lab's prerequisite without official or manual evidence;
- Introducing accounts, notifications and a complex permission system early for features that may be needed later.

## 15. Four product decisions to confirm before the next implementation

1. **P0 pilot scope**: suggest choosing one department and 10–20 Labs first, rather than launching campus-wide at once.
2. **Data maintenance responsibility**: be clear about which relationships are imported from official sources, which may be edited by hand, and who is responsible for reviewing stale ones.
3. **Persistence of saved items**: suggest P0 continue with browser-local storage, and guarantee the JSON can be exported/imported before accounts are introduced.
4. **Student Jobs data scope**: first confirm a source that can be used legally and stably, then decide whether P1 covers all on-campus jobs or starts with those tied to academic departments, Labs and research assistants.

Once these decisions are confirmed, implementation can begin following section 11 without refactoring the existing planner, course detail or home-page search protocol.
