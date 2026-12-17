# P1 source audit (Student Jobs and research opportunities)

Date: 2026-12-13  
Related plan: section 9 of [UNIVERSAL_DISCOVERY_PLAN.md](UNIVERSAL_DISCOVERY_PLAN.md), "A source audit must be done before implementation"

## Method and limits

- The sites were read through web search and page summaries, **not raw HTML**. The development environment's network allowlist cannot reach these sites, so no parser was written and no selector was verified.
- No individual job detail page was opened: one attempt to open a job link returned the list page again, so **which fields a detail page has is still unverified**.
- "Not found" below means "not seen on the pages that were read", not "the site definitely lacks it".

## 1. Student Jobs (studentjobs.hr.wisc.edu, entry point studentjobs.wisc.edu)

| Item | Result |
|---|---|
| robots.txt | One `User-agent: *` block with 32 `Disallow` lines, all internal directories (admin, uat, staging, ci, …); no `Allow`, `Crawl-delay` or `Sitemap`. The list page itself is not disallowed |
| List page structure | Two tables (Search results / Current opportunities), six fields per row: Position (links to the job page), Division/Organization, Department, Salary/Wage Range, Job Type, Closes. The second table has an extra summary row |
| Size and paging | 20 per page; "More Jobs 194" links to `?page=2&page-items=20`; 194 may be the total, but the page does not say so |
| Filters | Remote status (All Remote / Not Remote / Partially Remote), Job Type (5), about 27 categories, 8 outcomes |
| Data interface | No RSS, JSON or API. Only email Job Alerts (behind reCAPTCHA) |
| Terms of use | No terms of use for the listing data on the page; the footer links only to the UW privacy notice |

Field availability (under the plan's rule that missing values must not be inferred):

| Field | Status |
|---|---|
| Title, employer, department, pay, job type, closing date | Clearly labelled in the list |
| Hours per week | Only in some jobs' free text (for example "10-20 hours"). **Most jobs have none** → show unknown |
| Work-study | Distinguishable by job type (Local Work Study and so on); the official UW FAQ also says that on-campus hourly student-help jobs all qualify for work-study. Do not infer work-study for other types |
| Location | Only in some free text → unknown |
| Eligibility / skill requirements | Not on the list page → unknown; do not infer from the title |

Job-type meanings (from the official UW navigation guide): UW Student Jobs (on-campus student hourly), Local Student Jobs (off campus), UW Student Assistant (graduate positions such as TA/RA), Local Work Study. **UW Student Assistant is a graduate position and should not appear in undergraduate Student Jobs results, or should at least be filtered out by default.**

Open questions:

1. **Permission**: the site does not say whether third parties may scrape and redisplay the data. The plan requires "an official or authorized data source"; the source is official, but "authorized" is not established.
2. **Stability**: there is no API, so a layout change would break a parser.
3. A parser must be developed and tested against real HTML, which is not possible at the moment.

## 2. Research opportunities

| Program | What the official pages say | Current-cycle deadline |
|---|---|---|
| Undergraduate Research Scholars (URS) | Applications for 2026–27 opened 2026-05-01, priority deadline 07-19, final deadline 08-21; for first- and second-year students; a Wednesday 5:30–6:30 pm seminar is required, about 4–6 hours per week each term. Pay or credit is not stated, and the page has no direct application link | Passed; next dates not published |
| Hilldale / Holstrom / Sophomore Research Fellowships | Program pages exist on awards.advising.wisc.edu and research.wisc.edu. The research overview page gives no deadline or amount. All dates found by search were from earlier years (for example 2018, 2020, 2024, 2025) | **Not published** (earlier years only) |
| Wisconsin Idea Fellowships | Annual award; the overview page gives no amount or deadline | Not published |
| Summer Research Opportunity Program (SROP) | The Graduate School page says applications for 2026 are closed | Closed |
| Undergraduate Research Opportunities in Science | A WISCIENCE resource list, not a program | Not applicable |

Takeaway: these programs repeat each school year, and **official pages usually do not give a machine-readable deadline for the current cycle**; what you commonly find is a previous year's date, or none.

## 3. Consequences for P1

1. **Deadline filtering and `.ics` export have almost no data to work with for research opportunities.** Under the plan's rules a deadline must be allowed to be `unknown` and must not be guessed; a previous year's date cannot stand in for the current one.
2. Research opportunities fit best as a **small set of hand-maintained "program" entries**: name, eligibility, pay (if stated), application entry point, source, check date, cycle year; the deadline defaults to unknown, with the "previous cycle's date" stated.
3. Student Jobs has real deadlines, pay and types, but only if the permission and parsing problems above are solved.
4. Parts that do not depend on data and can be built first: opportunity status (Saved / Planning to apply / Applied) exported and imported with the plan JSON, a deadline `.ics` with stable UIDs and source links, and display rules for unknown or past deadlines.

## 4. Decision (2026-12-13)

Following the user's direction: **do not scrape student jobs; send students to the official university page and give preparation advice below it. Labs must be searched by the student; give only search methods.** Therefore:

- No parser was written for jobs or research programs, so the permission and stability questions above no longer block anything.
- Four guides (find a lab, what student jobs mean, résumé, interview) were added to the Opportunities page, image on the left and text on the right, with an official UW source on every step; see `web/static/guides.js`.
- The guides paraphrase official pages. Those pages were read through search summaries and not opened one by one, so every guide ends with a note to rely on the sources, and the check date is recorded in `GUIDES_CHECKED`.
- Data-dependent items (job filters, hiding closed postings, deadline `.ics`) are postponed until permission is obtained or a source is confirmed to have stable data.

## 5. Lab data sources (2026-12-14)

| Source | Result | Use |
|---|---|---|
| Research at UW–Madison (formerly the Wisconsin Discovery Portal, `wisc.discovery.academicanalytics.com`) | The page is rendered dynamically; the text that was read contained no researcher or lab data, and no terms of use, API or download notes were seen. The university's 2021 announcement says its data comes from Academic Analytics and CrossRef | **Not scraped**; linked as a search entry point for students (already in the "Find a lab" guide). If a future AI assistant needs it, permission must be confirmed first |
| University and college undergraduate research pages (research.wisc.edu, College of Engineering, WISCIENCE, Statistics) | They list programs, methods and directories but **no lab lists**; the Statistics page has a table of "faculty looking for undergraduates", but it sits in a Google Sheet that was not read | Used only as sources for the guides |
| Departments' research-group pages | CS (15 areas, most with a website link) and Physics (groups by field, with home pages) have lists; neither page says which groups recruit undergraduates | **Main source for lab data**: entries were checked one by one and added with the source on each record, and recruiting status recorded as unknown |
| Professors' personal sites / lab websites | Each lab's own page, in varying formats | Links only; recruiting information is whatever the lab page says; they can be checked one by one later |
| ECE research page (the ECE research page on engineering.wisc.edu) | Lists 8 research areas and 10 research centers with links | Five centers became lab entries (WEMPEC, PSERC, the MOCVD lab, MRSEC, WCNT); WQI was added as a second field for ECE |
| BME's Biomedical Imaging and Optics page | Lists LOCI, MERI, Forward BIO and other institutes with links; professors link only to the department directory, not to lab sites | LOCI, MERI and Forward BIO were taken; professor names are used only where the page states them (LOCI: Kevin Eliceiri) |
| Statistics' collaborative network page | Lists collaborations, no undergraduate lab list | Only the Data Science Institute was taken |
| Mathematics research-for-students page and the MXM undergraduate page | Names MXM (an undergraduate research program each term) and the Madison Applied Mathematics Laboratory | Both became lab entries |
| Food Science's Sensory Analysis Laboratory page | A lab that provides sensory-evaluation services and takes part in research projects | Added as an entry; the page does not say whether undergraduates are accepted, so status is unknown |
| Biochemistry faculty page (biochem.wisc.edu/faculty/) | The list loads dynamically; the fetch tool only read "Loading…". Opened in the built-in browser it showed 26 professors with their research directions, and each personal page was read; 13 of them have a "Lab Website" link | Those 13 labs became entries (professor name, a paraphrase of the research direction, and the lab URL from the department's personal page). The Senes lab's link is http, which breaks the data rules, so the department personal-page URL is used for now; Grant's link points to a Morgridge personal page rather than a lab site, so it was left out. The labs' own sites were not opened one by one |
| Undergraduate research pages of Chemistry, Genetics, Neuroscience, Animal and Dairy Sciences | All are "how to find a lab" instructions; no nameable lab list was read (the Neuroscience Training Program is graduate-only) | Official entry links only, no lab entries; where the list is a dynamic page it can be read in a browser as was done for Biochemistry |
| Psychology's undergraduate research page | The lab list is a table (which labs recruit undergraduates and how to apply) whose content could not be read from the page | Link only, no lab entries |

| CS research-groups page, the 8 ECE research-area pages, the Genetics PhD mentors page (faculty cards) | The CS list loads dynamically; the built-in browser read 58 faculty with their research groups. Each of the 8 ECE area pages lists faculty advisors. The Genetics page lists 84 mentors (department and one line of research); Gluck-Thaler has no research text and was left out | Added as faculty cards (`faculty`): directions and tags come only from these pages; each person links to the department profile, and photos are neither stored nor linked. The ECE directory (directory.engr.wisc.edu) has photo URLs and research-interest text that belongs only to non-regular faculty, and was not used. Personal and lab websites were not checked one by one, so none are included yet |

| Faculty pages of Chemistry, Neuroscience, Animal and Dairy Sciences, Psychology (faculty cards) | Chemistry: the faculty page has 8 division sub-pages listing 58 faculty. Neuroscience: the NTP Faculty Trainers page has 102 people, and 71 appear on the 5 research-area pages. Animal and Dairy Sciences: the people page (click Next Page) has 31 faculty, 23 with a direction in the title. Psychology: the faculty page has 36 people with lab names and websites, and the 5 research-area pages give the area for 34 | Added as faculty cards. People with no direction information were left out (Chemistry's Remucal, Weeks, Yesilköy and the affiliates / emeriti in the list; 8 people in Animal and Dairy Sciences whose title names no direction; Psychology's Bennett and Jolink; 31 Neuroscience people on no area page). Chemistry's Boydston has a personal-page link that is a placeholder faculty-template page, so the department faculty page is used instead; the page spells Otten with an extra t, and the correct spelling is used. The Neuroscience list is the mentors of a graduate training program, not a list for undergraduates looking for labs, and the cards page says so |
| Faculty pages of Statistics, Physics, Biomedical Engineering, Food and Nutritional Sciences, Biochemistry (faculty cards) | Statistics: the Research Interests page gives 19 current faculty a research line, and 9 more have text under Research interests on their own pages (28 in all; the other 8 have neither). Physics: the research page lists faculty under 17 fields, 50 after cross-checking with the faculty page. BME: core faculty on the department's 7 research-area pages, 23 people. Food and Nutritional Sciences: the research-faculty page has 20 people, each profile with one line of research direction. Biochemistry: the faculty page has 27 people, 13 research-area filters and a one-line research summary for each | Added as faculty cards. Left out: current Statistics faculty without a research line and teaching faculty; people on the Physics research page but not on the faculty page (possibly emeriti); BME affiliated and teaching faculty; the recruiting status on Food and Nutritional Sciences profiles (it changes every term, so it is not copied). Mathematics: the roster page has 62 people and no directions, so each personal page was read once, with under a second between requests; 46 have a department-assigned specialization, which became the tag, and the other 16 (new faculty, affiliated) have none and were left out. The research-area wiki is on another domain, its terms were not read, and it was not used |

This round added 22 labs (11 Physics, 2 CS, 5 ECE, 3 BME, 1 Statistics), each with only what the official page says. The Physics and CS pages give professors' last names only, so `professors` is left empty rather than filled from memory; only the LOCI page states a full name, so only that one is filled in.
