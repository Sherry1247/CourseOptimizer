// Preparation guides for the Opportunities page: finding a lab, student jobs, resumes, interviews.
// Plain data and functions with no DOM access, so they can be tested in Node.
//
// Every step carries the UW page it was summarised from. The text is a paraphrase, not a quotation, and
// pages change, so each guide shows when it was last read and points the student back to the source.

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const link = (url, label) => {
  if (/^https:\/\//.test(url || "")) return `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
  if (/^\/[^/]/.test(url || "")) return `<a href="${esc(url)}" data-route>${esc(label)}</a>`;
  return "";
};

// Original illustrations. Colours come from the page's CSS classes (a-card, a-line, a-pop ...), so they follow the theme.
const ART = {
  doc: `<rect class="a-card" x="40" y="10" width="80" height="100" rx="6"/><path class="a-line" d="M56 34h30M56 52h48M56 66h48M56 80h48M56 94h28"/><circle class="a-pop" cx="104" cy="30" r="6"/>`,
  search: `<circle class="a-card" cx="68" cy="52" r="32"/><path class="a-line" d="M92 76l32 32M54 52h28M54 42h18"/>`,
  mail: `<rect class="a-card" x="22" y="30" width="116" height="72" rx="8"/><path class="a-line" d="M26 36l54 38 54-38"/><circle class="a-pop" cx="132" cy="30" r="8"/>`,
  chat: `<rect class="a-card" x="18" y="12" width="84" height="46" rx="8"/><path class="a-card" d="M36 58v14l16-14"/><path class="a-line" d="M32 28h44M32 42h30"/><rect class="a-pop" x="62" y="66" width="80" height="40" rx="8"/><path class="a-white" d="M76 80h44M76 92h28"/>`,
  star: `<rect class="a-card" x="26" y="10" width="50" height="46" rx="6"/><rect class="a-card" x="84" y="10" width="50" height="46" rx="6"/><rect class="a-card" x="26" y="64" width="50" height="46" rx="6"/><rect class="a-pop" x="84" y="64" width="50" height="46" rx="6"/><text class="a-text" x="51" y="44" text-anchor="middle">S</text><text class="a-text" x="109" y="44" text-anchor="middle">T</text><text class="a-text" x="51" y="98" text-anchor="middle">A</text><text class="a-text a-text-on" x="109" y="98" text-anchor="middle">R</text>`,
  calendar: `<rect class="a-card" x="24" y="20" width="112" height="90" rx="8"/><rect class="a-pop" x="24" y="20" width="112" height="24" rx="8"/><path class="a-line" d="M52 12v16M108 12v16"/><circle class="a-ink" cx="50" cy="62" r="4"/><circle class="a-ink" cx="80" cy="62" r="4"/><circle class="a-ink" cx="110" cy="62" r="4"/><circle class="a-ink" cx="50" cy="88" r="4"/><circle class="a-pop" cx="80" cy="88" r="8"/><circle class="a-ink" cx="110" cy="88" r="4"/>`,
  clock: `<circle class="a-card" cx="80" cy="60" r="46"/><path class="a-line" d="M80 32v28l20 12"/><circle class="a-pop" cx="80" cy="60" r="5"/>`,
  badge: `<rect class="a-card" x="26" y="22" width="108" height="76" rx="8"/><circle class="a-pop" cx="60" cy="52" r="14"/><path class="a-check" d="M53 52l5 5 10-11"/><path class="a-line" d="M84 44h38M84 60h38M44 80h78"/>`,
  list: `<rect class="a-card" x="32" y="10" width="96" height="100" rx="8"/><path class="a-line" d="M46 36l6 6 10-12M46 62l6 6 10-12M46 88l6 6 10-12M76 36h36M76 62h36M76 88h36"/>`,
  people: `<circle class="a-card" cx="58" cy="42" r="17"/><path class="a-card" d="M26 104a32 28 0 0 1 64 0z"/><circle class="a-pop" cx="106" cy="52" r="13"/><path class="a-pop" d="M84 106a22 20 0 0 1 44 0z"/>`,
  coin: `<circle class="a-card" cx="80" cy="60" r="44"/><circle class="a-line" cx="80" cy="60" r="31"/><text class="a-text" x="80" y="72" text-anchor="middle">$</text>`,
  route: `<path class="a-line" d="M80 10v102"/><path class="a-card" d="M80 22h46l12 13-12 13H80z"/><path class="a-pop" d="M80 60H34L22 73l12 13h46z"/>`,
};

export const ART_NAMES = Object.keys(ART);
export const artSvg = name => `<svg viewBox="0 0 160 120" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${ART[name] || ART.doc}</svg>`;

const src = (name, url) => ({ name, url });
const S = {
  mentor: src("WISCIENCE: Finding a research mentor", "https://wiscience.wisc.edu/resources/undergrad-resources/finding-a-mentor/"),
  urGuide: src("WISCIENCE: Guide to undergraduate research", "https://wiscience.wisc.edu/resources/undergrad-resources/guide-to-undergraduate-research/"),
  researchAt: src("Research at UW–Madison", "https://research.wisc.edu/uncategorized/2021/04/07/new-research-at-uw-madison-website-creates-connections-and-amplifies-scholarly-success/"),
  jobsFaq: src("UW Student Jobs: FAQ", "https://studentjobs.wisc.edu/frequently-asked-questions/"),
  jobsNav: src("UW Student Jobs: platform navigation guide", "https://studentjobs.wisc.edu/student-jobs-platform-user-navigation-guide/"),
  workStudy: src("UW Financial Aid: Federal Work-Study", "https://financialaid.wisc.edu/types-of-aid/work-study/"),
  policy: src("UW policy UW-5003: Student Hourly Employees", "https://policy.wisc.edu/library/UW-5003"),
  iss: src("International Student Services: finding a job on campus", "https://iss.wisc.edu/employment/finding-a-job-on-campus/"),
  hire: src("UW Knowledge Base: student hourly hire", "https://kb.wisc.edu/extension/page.php?id=97509"),
  writing: src("UW Writing Center: resume", "https://writing.wisc.edu/handbook/resume/"),
  oss: src("oss.wisc.edu: resume writing", "https://oss.wisc.edu/resumes/"),
  sjmc: src("School of Journalism and Mass Communication: resume tips", "https://sjmc.wisc.edu/careers/services-and-advising/resume-tips-and-tricks"),
  checklist: src("School of Human Ecology career guide: resume checklist", "https://wisc.pb.unizin.org/cnplcareerguide/?p=78"),
  bigResume: src("UW Career Services: Big Resume", "https://careers.wisc.edu/big-resume/"),
  ecsInterview: src("Engineering Career Services: interviewing", "https://ecs.wisc.edu/students/interviewing/"),
  hrInterview: src("UW Human Resources: interview preparation", "https://hr.wisc.edu/professional-development/?p=4372"),
  star: src("School of Human Ecology career guide: STAR method", "https://wisc.pb.unizin.org/cnplcareerguide/?p=91"),
  edInterview: src("School of Education Career Center: interviews", "https://careercenter.education.wisc.edu/prepare-apply/interview/"),
  bigInterview: src("UW Advising and Career Services: Big Interview", "https://oacs.wisc.edu/kosl"),
};

const OFFICIAL = {
  jobs: { label: "Browse openings on UW Student Jobs", url: "https://studentjobs.hr.wisc.edu/en-us/listing" },
  office: { label: "Find your career services office", url: "https://careers.wisc.edu/find-an-office/" },
  bigResume: { label: "Big Resume (free with NetID)", url: "https://careers.wisc.edu/big-resume/" },
  bigInterview: { label: "Big Interview (free with NetID)", url: "https://careers.wisc.edu/big-interview/" },
  mentor: { label: "WISCIENCE: finding a mentor", url: "https://wiscience.wisc.edu/resources/undergrad-resources/finding-a-mentor/" },
};

export const GUIDES = [
  {
    slug: "find-a-lab",
    title: "Find a research lab",
    summary: "There is no single list of open lab positions. Most students find one by reading faculty pages and writing to professors.",
    art: "search",
    official: [OFFICIAL.mentor],
    steps: [
      { title: "Start with a topic", art: "search", source: S.mentor, body: "Decide what area you want to work in before you look for people. If you are not sure, read faculty research descriptions in your major, and in nearby departments too." },
      { title: "Search faculty pages", art: "list", source: S.researchAt, body: "Use department faculty pages, program listings and the campus research search tool to find people who work on your topic. Open each person's own lab site and see what they are doing now.", links: [{ label: "Research at UW–Madison", url: "https://wisc.discovery.academicanalytics.com/dashboard" }, { label: "Labs already checked in BadgerPlan", url: "/discover/labs" }] },
      { title: "Ask people who know", art: "people", source: S.mentor, body: "Your academic advisor, a professor or TA, and friends who already do research can point you to groups that take undergraduates." },
      { title: "Rank and take notes", art: "list", source: S.mentor, body: "Make a short list. For each person, write down at least one thing about their work that interests you. You will use it in your email." },
      { title: "Write a short email", art: "mail", source: S.mentor, body: "Email first, so they can look over your materials. Keep it to about a paragraph, use their title, say in your own words what interests you, and say you want research experience and why. Mention what sets you apart and proofread. You can attach a short letter with the hours you can give, a start date, your GPA and relevant courses, and your contact details. If they have no room, ask who else might." },
      { title: "Follow up, and expect some no", art: "calendar", source: S.mentor, body: "Wait about a week, then follow up politely. Labs have limited space, and the page says you may need to contact ten or more people." },
      { title: "Prepare for the meeting", art: "chat", source: S.mentor, body: "Read the group's overview and one or two of its papers, and bring questions. Ask how many hours a week they expect, who your day-to-day mentor would be, and how the work counts. The page says about three to five hours a week is generally worth one credit, but this varies." },
      { title: "Paid, credit or volunteer", art: "coin", source: S.urGuide, body: "Some labs hire students as student hourly staff, and those openings appear on the UW Student Jobs site. Others offer credit, volunteer work, or a funded program. Ask which one it is before you agree.", links: [{ label: "Student jobs guide", url: "/opportunities/guides/student-jobs" }] },
    ],
    sources: [S.mentor, S.urGuide, S.researchAt],
  },
  {
    slug: "student-jobs",
    title: "What a student job means",
    summary: "BadgerPlan does not copy job postings. Use the official site for current openings, then read this before you apply.",
    art: "route",
    official: [OFFICIAL.jobs],
    steps: [
      { title: "Openings live on the official site", art: "route", source: S.jobsFaq, body: "The UW Student Jobs platform shows each posting's pay, type and closing date. Go there so you see the current listing, not a copy that may be out of date.", links: [{ label: "UW Student Jobs listings", url: "https://studentjobs.hr.wisc.edu/en-us/listing" }] },
      { title: "Read the job type first", art: "route", source: S.jobsNav, body: "Listings are labelled by type: student jobs on campus, local jobs with outside employers, work-study versions, and student assistant roles. Student assistant listings are graduate positions, so they are usually not meant for undergraduates." },
      { title: "How work-study fits", art: "badge", source: S.workStudy, body: "An hourly student help job on campus can use your work-study award even if the posting does not mention it, and no extra paperwork is needed. You only have work-study if you said yes on the FAFSA and were offered it. You do not need it to get a campus job, though some employers prefer students who have it." },
      { title: "Hours and your schedule", art: "clock", source: S.policy, body: "Campus policy limits the hours a student can work across all UW hourly jobs combined, and a department may set a lower limit. Employers describe their scheduling as built around classes, so ask about it in the interview.", links: [{ label: "Student Jobs FAQ", url: "https://studentjobs.wisc.edu/frequently-asked-questions/" }] },
      { title: "If you are an international student", art: "badge", source: S.iss, body: "An F-1 student enrolled full time may work on campus up to 20 hours a week during fall and spring, with all jobs counted together, and more during breaks. A J-1 student needs written permission from their program sponsor first. Check with International Student Services before you accept an offer." },
      { title: "Before your first day", art: "list", source: S.hire, body: "You will show identity and work-eligibility documents for the federal I-9 form. The department also has to hire you in the university's system before you can be paid, so confirm your start date before you begin." },
      { title: "What you get besides pay", art: "people", source: S.jobsFaq, body: "Campus employers describe these jobs as a way to meet people and stay connected to the university while earning money. Next, make sure your resume is ready.", links: [{ label: "Resume guide", url: "/opportunities/guides/resume" }, { label: "Interview guide", url: "/opportunities/guides/interview" }] },
    ],
    sources: [S.jobsFaq, S.jobsNav, S.workStudy, S.policy, S.iss, S.hire],
  },
  {
    slug: "resume",
    title: "Prepare your resume",
    summary: "What UW career offices and the Writing Center suggest for a first student-job or lab application.",
    art: "doc",
    official: [OFFICIAL.bigResume, OFFICIAL.office],
    steps: [
      { title: "One page, one purpose", art: "doc", source: S.writing, body: "For a current undergraduate, one page is usually enough. Change the resume for each job and keep only what is relevant to that position. Content matters more than design.", links: [{ label: "School of Journalism tips", url: "https://sjmc.wisc.edu/careers/services-and-advising/resume-tips-and-tricks" }] },
      { title: "Put education in order", art: "badge", source: S.oss, body: "Write the full school name and city, and your expected graduation month and year rather than the year you started. GPA, honors and relevant coursework are optional." },
      { title: "Show skills in your bullets", art: "list", source: S.writing, body: "The experience section is flexible. Group what you did under headings named for skills, so the reader can see how past work connects to this job." },
      { title: "Keep the header simple", art: "doc", source: S.sjmc, body: "One address at most, and an address is not required. Add a LinkedIn link only if the profile looks professional." },
      { title: "Proofread with a checklist", art: "list", source: S.checklist, body: "Check spelling and grammar, and that the school name is written correctly. The School of Human Ecology career guide has a full checklist." },
      { title: "Get feedback", art: "people", source: S.bigResume, body: "Big Resume is free for UW students with a NetID and gives templates and AI feedback. Your school or college career office can also advise you. Offices differ on templates, and Engineering Career Services does not recommend Big Interview's resume templates, so follow your own college's advice.", links: [{ label: "Find your career office", url: "https://careers.wisc.edu/find-an-office/" }] },
    ],
    sources: [S.writing, S.oss, S.sjmc, S.checklist, S.bigResume, S.ecsInterview],
  },
  {
    slug: "interview",
    title: "Prepare for an interview",
    summary: "How UW career advisors suggest preparing for a student-job, lab or internship interview.",
    art: "chat",
    official: [OFFICIAL.bigInterview, OFFICIAL.office],
    steps: [
      { title: "Learn the role", art: "search", source: S.hrInterview, body: "Read the posting and find out what the department or group does. Prepare a few questions of your own. For a lab, read its overview and a paper or two first." },
      { title: "Collect your stories", art: "star", source: S.hrInterview, body: "Prepare five to seven short stories that show the skills the job needs. A story can come from work, a class team project, or a club." },
      { title: "Tell them with STAR", art: "star", source: S.star, body: "Describe the Situation, your Task, the Action you took and the Result. Many people leave out the result, and it is often what the interviewer most wants to hear." },
      { title: "Practise out loud", art: "chat", source: S.bigInterview, body: "Big Interview is free with a UW NetID. You record mock interviews and review your answers. A career advisor says the hardest part is getting the first words out, which practice fixes." },
      { title: "Technical or case interviews", art: "list", source: S.ecsInterview, body: "For coding or case interviews, Engineering Career Services suggests searching LinkedIn Learning, which is free for UW students, for your type of interview." },
      { title: "Ask an advisor", art: "people", source: S.edInterview, body: "Career offices offer one-on-one appointments, including practice interviews. Find the office for your school or college.", links: [{ label: "Find your career office", url: "https://careers.wisc.edu/find-an-office/" }] },
    ],
    sources: [S.hrInterview, S.star, S.bigInterview, S.ecsInterview, S.edInterview],
  },
];

// The date the summaries were last read against the linked pages.
export const GUIDES_CHECKED = "2026-12-13";

export const findGuide = slug => GUIDES.find(g => g.slug === slug) || null;

const stepHtml = step => {
  const links = (step.links || []).map(l => link(l.url, l.label)).filter(Boolean).join(" · ");
  return `<article class="guide-step"><div class="guide-art">${artSvg(step.art)}</div><div class="guide-text"><h3>${esc(step.title)}</h3><p>${esc(step.body)}</p>${links ? `<p class="guide-links">${links}</p>` : ""}<p class="source-note">Source: ${link(step.source.url, step.source.name)}</p></div></article>`;
};

export function guidePageHtml(guide) {
  const official = (guide.official || []).map(o => link(o.url, o.label)).filter(Boolean).map(a => `<span class="btn-like">${a}</span>`).join("");
  const others = GUIDES.filter(g => g.slug !== guide.slug).map(g => `<a href="/opportunities/guides/${esc(g.slug)}" data-route>${esc(g.title)}</a>`).join(" · ");
  const sources = guide.sources.map(s => `<li>${link(s.url, s.name)}</li>`).join("");
  return `<a href="/opportunities" data-route>← Opportunities</a>`
    + `<div class="plan-head"><div><h1>${esc(guide.title)}</h1><p class="subtle">${esc(guide.summary)}</p></div></div>`
    + (official ? `<p class="guide-official">${official}</p>` : "")
    + `<div class="guide-steps">${guide.steps.map(stepHtml).join("")}</div>`
    + `<section class="d-section"><h2>More guides</h2><p>${others}</p></section>`
    + `<section class="d-section"><h2>Sources</h2><ul class="guide-sources">${sources}</ul><p class="source-note">Summarised in our own words from the pages above, last read ${esc(GUIDES_CHECKED)}. UW pages change, and your school or college may advise differently, so check the source before you rely on a detail.</p></section>`;
}

export const guideNotFoundHtml = () => `<div class="empty-state"><h1>Guide not found</h1><p>That guide does not exist.</p><a href="/opportunities" data-route>Back to Opportunities</a></div>`;

// The block at the top of the Opportunities page.
export function guideIndexHtml(guides = GUIDES) {
  const cards = guides.map(g => `<a class="guide-card" href="/opportunities/guides/${esc(g.slug)}" data-route><span class="guide-art">${artSvg(g.art)}</span><span><strong>${esc(g.title)}</strong><small>${esc(g.summary)}</small></span></a>`).join("");
  return `<section class="d-section" aria-labelledby="guidesTitle"><h2 id="guidesTitle">Get ready to apply</h2><p class="subtle">BadgerPlan does not list lab openings or job postings. These guides explain how to find them, and link to the official sources.</p><p class="guide-official"><span class="btn-like">${link("https://studentjobs.hr.wisc.edu/en-us/listing", "Browse student jobs on the official UW site")}</span></p><div class="guide-cards">${cards}</div></section>`;
}
