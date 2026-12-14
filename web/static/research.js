// "Start here" page for undergraduate research: why, how, and which directions the site covers.
// Plain functions with no DOM access, so they can be tested in Node.
//
// The reasons and steps are paraphrased from WISCIENCE's Guide to Undergraduate Research (CC BY-NC 4.0)
// and from the "Find a research lab" guide already in this app. Nothing here states a deadline, pay or an opening.

import { artSvg } from "./guides.js?v=20261214-fields";

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));

export const WISCIENCE_GUIDE = { name: "WISCIENCE: Guide to Undergraduate Research", url: "https://wiscience.wisc.edu/resources/undergrad-resources/guide-to-undergraduate-research/" };

export const WHY = [
  { icon: "target", title: "Work on real problems", text: "Help with questions you care about, not only textbook exercises." },
  { icon: "spark", title: "See work before it is published", text: "Learn about the newest research, some of which is not in print yet." },
  { icon: "people", title: "Get a mentor and a network", text: "Advice on careers and study paths, and someone who can write a recommendation letter." },
  { icon: "tools", title: "Learn what a research career needs", text: "See which technical skills the work actually calls for." },
  { icon: "compass", title: "Find out what you enjoy", text: "Try different kinds of scientific work before you commit to one." },
  { icon: "badge", title: "Build skills employers look for", text: "Teamwork, communication, critical thinking, perseverance and organisation." },
];

export const HOW = [
  { art: "search", title: "Narrow your interests", text: "Think about your major, your goals and what you enjoy. Pick a few broad areas, then a few keywords inside each, such as genetics or cancer within biology. The directions below are one way to browse." },
  { art: "list", title: "Find people working on it", text: "Look through the faculty list on this site, department pages and the UW Experts database for people whose work matches your keywords." },
  { art: "people", title: "Make a short list", text: "Read a little about each person and write down one thing in their work that interests you. You will use it in your email." },
  { art: "mail", title: "Write a short email", text: "Keep it to about a paragraph, use their title, and say in your own words what drew you to their work. Attach your resume if you have one." },
  { art: "calendar", title: "Meet, follow up, expect some no", text: "If you hear nothing after about a week, follow up politely. Labs have limited space, so a no is common and not personal." },
  { art: "badge", title: "Agree on expectations", text: "Once you join, talk with your mentor about goals and weekly time. Some groups write this down as a mentor-mentee agreement, and it can be revisited as things change." },
];

const L = (label, url) => ({ label, url });

// Where to meet people. Every card links to the page it was read from; none states a date, deadline or opening.
export const NETWORK = [
  { icon: "people", title: "Professors and their groups", text: "Write to a few people whose work you have read about. If one cannot take an undergraduate, ask whether they can recommend a colleague who might.",
    links: [L("Faculty list on this site", "/discover/faculty"), L("WISCIENCE: finding a research mentor", "https://wiscience.wisc.edu/resources/undergrad-resources/finding-a-mentor/")], source: "WISCIENCE: Finding a research mentor" },
  { icon: "alumni", title: "Friends and peers who do research", text: "Students already in labs know which groups take undergraduates. WISCIENCE Research Peer Leaders are undergraduates with a year or more of research experience who help others get started.",
    links: [L("WISCIENCE research page", "https://wiscience.wisc.edu/research"), L("Finding a research mentor: video series", "https://wiscience.wisc.edu/resources/undergrad-resources/finding-a-research-mentor-video-series/")], source: "WISCIENCE" },
  { icon: "link", title: "LinkedIn", text: "Search UW–Madison alumni by employer or field. Keep the note short (connection notes are limited to 300 characters): who you are, your major, and that you would like advice.",
    links: [L("UW–Madison alumni on LinkedIn", "https://www.linkedin.com/school/university-of-wisconsin-madison/people/"), L("Networking tips from UW advisors", "https://oss.wisc.edu/networking/")], source: "UW Academic and Career Advising: networking" },
  { icon: "badge", title: "Badger Bridge", text: "The Wisconsin Alumni Association's networking site for UW–Madison graduates. Current students can join, and use it to ask alumni about their work.",
    links: [L("Join Badger Bridge", "https://www.badgerbridge.com"), L("About the alumni directory", "https://www.uwalumni.com/directory")], source: "Wisconsin Alumni Association" },
  { icon: "mail", title: "Email", text: "Introduce yourself in a few lines: your major, one thing you noticed in their work, and what you are asking for. For a career conversation, ask for about 30 minutes of advice, not a job or a referral, and send a thank-you within 48 hours.",
    links: [L("Sample message and questions", "https://oss.wisc.edu/networking/"), L("SuccessWorks: how to reach out", "https://successworks.wisc.edu/networking/#reach-out")], source: "UW Academic and Career Advising; SuccessWorks" },
  { icon: "talk", title: "Talks, seminars and events", text: "Departments list their seminars and colloquia on the UW events calendar, for example Statistics Seminar or Genetics Colloquium. Go to one in your area, then write to the speaker or host with a specific question about what you heard.",
    links: [L("UW events: lectures", "https://today.wisc.edu/events/tag/lectures"), L("All UW events", "https://today.wisc.edu/events"), L("Undergraduate Symposium", "https://ugradsymposium.wisc.edu/"), L("Career and networking events", "https://successworks.wisc.edu/events/?event_category=networking")], source: "UW Today events; Undergraduate Symposium; SuccessWorks" },
  { icon: "compass", title: "An advisor", text: "An academic or career advisor can help you plan who to contact and what to say.",
    links: [L("Book a SuccessWorks appointment", "https://successworks.wisc.edu/make-an-appointment/")], source: "SuccessWorks" },
];

// Programs that put undergraduates together with faculty. Eligibility and dates are on each page and change.
export const WAYS_IN = [
  { icon: "spark", title: "Undergraduate research programs", text: "The campus research office lists credit, fellowship and summer programs for undergraduates, including Undergraduate Research Scholars for first- and second-year students.", links: [L("Information for undergraduates", "https://research.wisc.edu/information-for-undergraduate-students")] },
  { icon: "coin", title: "Hilldale Undergraduate/Faculty Research Fellowship", text: "Supports a research project you design with a UW faculty or academic staff mentor. Check eligibility and dates on the page.", links: [L("Fellowship page", "https://awards.advising.wisc.edu/all-scholarships/hilldale-undergraduatefaculty-research-fellowship")] },
  { icon: "tools", title: "Holstrom Environmental Scholarship", text: "Financial support for undergraduate research with an environmental focus.", links: [L("Scholarship page", "https://awards.advising.wisc.edu/holstrom-environmental-scholarship/")] },
  { icon: "target", title: "Undergraduate Symposium", text: "An annual event where undergraduates present research, creative and community work. Good to attend before you start.", links: [L("Symposium site", "https://ugradsymposium.wisc.edu/")] },
];

export const EMAIL_STARTER = `Subject: Undergraduate interested in your work on [topic]

Dear Professor [Last name],

I am [your name], a [year] studying [major] at UW–Madison. I read [a paper or page of theirs] and was interested in [one specific thing]. I have [one relevant course, project or skill].

Could your group, or a colleague's, take an undergraduate? If so, I would be glad to learn how to get involved. My resume is attached.

Thank you for your time,
[Your name]`;

// Small line icons, 48x48, drawn with currentColor.
const I = {
  link: '<path d="M20 28a8 8 0 0 0 11 0l6-6a8 8 0 0 0-11-11l-2 2M28 20a8 8 0 0 0-11 0l-6 6a8 8 0 0 0 11 11l2-2"/>',
  mail: '<rect x="6" y="11" width="36" height="26" rx="4"/><path d="M8 14l16 12 16-12"/>',
  talk: '<rect x="6" y="8" width="36" height="22" rx="4"/><path d="M16 30v8l8-8M14 16h20M14 22h12"/>',
  alumni: '<path d="M24 8L4 18l20 10 20-10z"/><path d="M12 23v9c0 3 5 6 12 6s12-3 12-6v-9"/>',
  coin: '<circle cx="24" cy="24" r="17"/><path d="M24 14v20M29 18c-1-2-3-3-5-3-3 0-5 2-5 4s2 3 5 4 5 2 5 4-2 4-5 4c-2 0-4-1-5-3"/>',
  target: '<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="8"/><circle cx="24" cy="24" r="1.5"/>',
  spark: '<path d="M24 6l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/><path d="M38 34l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/>',
  people: '<circle cx="18" cy="16" r="6"/><path d="M6 40c0-8 5-13 12-13s12 5 12 13"/><circle cx="35" cy="19" r="4.5"/><path d="M33 28c6 0 10 4 10 10"/>',
  tools: '<path d="M30 8a9 9 0 0 0-8 12L8 34l6 6 14-14a9 9 0 0 0 12-8l-6 3-4-4z"/>',
  compass: '<circle cx="24" cy="24" r="17"/><path d="M31 17l-5 10-10 5 5-10z"/>',
  badge: '<rect x="8" y="12" width="32" height="24" rx="4"/><circle cx="19" cy="22" r="4"/><path d="M27 20h8M27 27h8M13 32h22"/>',
  "computer-sciences": '<path d="M17 16 8 24l9 8M31 16l9 8-9 8M27 12l-6 24"/>',
  ece: '<rect x="14" y="14" width="20" height="20" rx="3"/><rect x="21" y="21" width="6" height="6"/><path d="M20 8v6M28 8v6M20 34v6M28 34v6M8 20h6M8 28h6M34 20h6M34 28h6"/>',
  genetics: '<path d="M16 8c0 10 16 10 16 16s-16 6-16 16M32 8c0 10-16 10-16 16s16 6 16 16M19 14h10M19 34h10"/>',
  chemistry: '<path d="M19 8h10M21 8v12L10 38a3 3 0 0 0 3 5h22a3 3 0 0 0 3-5L27 20V8"/><path d="M15 32h18"/>',
  neuroscience: '<circle cx="24" cy="24" r="5"/><circle cx="10" cy="12" r="3"/><circle cx="38" cy="12" r="3"/><circle cx="10" cy="37" r="3"/><circle cx="38" cy="37" r="3"/><path d="M12 14l8 7M36 14l-8 7M12 35l8-7M36 35l-8-7"/>',
  "animal-dairy": '<path d="M19 6h10M20 6v8l-4 6v20a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V20l-4-6V6"/><path d="M16 26h16"/>',
  psychology: '<circle cx="24" cy="24" r="16"/><path d="M14 24c3-5 6-5 10 0s7 5 10 0"/><circle cx="19" cy="17" r="1.5"/><circle cx="29" cy="17" r="1.5"/>',
  statistics: '<path d="M10 38V24M20 38V14M30 38V20M40 38V8M6 41h38"/>',
  physics: '<ellipse cx="24" cy="24" rx="18" ry="7"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(120 24 24)"/><circle cx="24" cy="24" r="2.5"/>',
  bme: '<path d="M24 41S7 31 7 19a8.5 8.5 0 0 1 17-2 8.5 8.5 0 0 1 17 2c0 12-17 22-17 22z"/><path d="M12 24h7l3-6 4 11 3-5h7"/>',
  "food-science": '<path d="M24 15c-6-4-14 0-14 10 0 9 6 16 11 16 2 0 2-1 3-1s1 1 3 1c5 0 11-7 11-16 0-10-8-14-14-10z"/><path d="M24 15c0-4 2-7 6-8"/>',
  biochemistry: '<path d="M24 8l14 8v16l-14 8-14-8V16z"/><circle cx="24" cy="8" r="3"/><circle cx="38" cy="32" r="3"/><circle cx="10" cy="32" r="3"/>',
  mathematics: '<path d="M9 14h30M16 14v24M32 14c0 13 0 20 6 22"/>',
  "ML and AI": '<circle cx="10" cy="14" r="3"/><circle cx="10" cy="34" r="3"/><circle cx="24" cy="24" r="3.5"/><circle cx="38" cy="14" r="3"/><circle cx="38" cy="34" r="3"/><path d="M13 15l8 7M13 33l8-7M27 22l8-6M27 26l8 6"/>',
  Neuroscience: '<path d="M27 6L13 26h10l-2 16 14-21H25z"/>',
  "Imaging and Optics": '<circle cx="21" cy="21" r="13"/><path d="M31 31l11 11M15 21a6 6 0 0 1 6-6"/>',
  "Computational Biology": '<path d="M14 8c0 10 20 10 20 16s-20 6-20 16M34 8c0 10-20 10-20 16s20 6 20 16"/>',
  Quantum: '<circle cx="24" cy="24" r="3"/><ellipse cx="24" cy="24" rx="18" ry="8" transform="rotate(-30 24 24)"/><ellipse cx="24" cy="24" rx="18" ry="8" transform="rotate(30 24 24)"/>',
  Microbes: '<circle cx="18" cy="20" r="10"/><circle cx="35" cy="34" r="6"/><circle cx="15" cy="17" r="1.6"/><circle cx="22" cy="23" r="1.6"/><path d="M35 27v-3M42 34h3M35 41v3M28 34h-3"/>',
  "Health and Medicine": '<rect x="8" y="8" width="32" height="32" rx="8"/><path d="M24 15v18M15 24h18"/>',
  "Sustainability and Energy": '<path d="M9 39C9 19 21 8 40 8c0 19-10 31-26 31M9 39l16-16"/>',
};
export const iconSvg = name => `<svg class="r-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${I[name] || I.compass}</svg>`;

const heroArt = () => `<svg viewBox="0 0 320 200" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">`
  + `<rect class="a-card" x="14" y="20" width="190" height="136" rx="12"/><path class="a-line" d="M14 46h190"/><circle class="a-pop" cx="30" cy="33" r="4"/><circle class="a-line" cx="44" cy="33" r="3"/>`
  + `<rect class="a-pop" x="36" y="108" width="20" height="32" rx="3"/><rect class="a-pop" x="66" y="90" width="20" height="50" rx="3"/><rect class="a-pop" x="96" y="98" width="20" height="42" rx="3"/>`
  + `<path class="a-line" d="M134 120l22-26 18 12 22-34"/><circle class="a-pop" cx="196" cy="72" r="5"/><path class="a-line" d="M40 70h70M40 82h44"/>`
  + `<path class="a-card" d="M250 50h24M252 50v40L226 140a8 8 0 0 0 7 12h58a8 8 0 0 0 7-12L272 90V50"/><path class="a-pop" d="M238 124h48l10 18a5 5 0 0 1-4 8h-60a5 5 0 0 1-4-8z"/><circle class="a-line" cx="262" cy="108" r="4"/><circle class="a-line" cx="270" cy="96" r="2.5"/>`
  + `<path class="a-line" d="M296 24l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><circle class="a-pop" cx="232" cy="28" r="6"/>`
  + `</svg>`;

function topAreas(people, id, n = 3) {
  const counts = new Map();
  people.filter(p => p.program === id).forEach(p => p.tags.forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name]) => name);
}

const whyHtml = () => `<section class="r-section" aria-labelledby="rWhy"><h2 id="rWhy">Why do research?</h2><p class="subtle">What students can gain, as listed by UW–Madison's WISCIENCE.</p><div class="why-grid">${WHY.map(w =>
  `<article class="why-card">${iconSvg(w.icon)}<h3>${esc(w.title)}</h3><p>${esc(w.text)}</p></article>`).join("")}</div></section>`;

const howHtml = () => `<section class="r-section" aria-labelledby="rHow"><h2 id="rHow">How students get started</h2><p class="subtle">There is no single list of open positions. Most students find one by reading about people and writing to them.</p><div class="guide-steps">${HOW.map((s, i) =>
  `<article class="guide-step"><div class="guide-art">${artSvg(s.art)}</div><div class="guide-text"><h3><span class="step-no">${i + 1}</span> ${esc(s.title)}</h3><p>${esc(s.text)}</p></div></article>`).join("")}</div>`
  + `<p class="guide-official"><a class="btn-like" href="/opportunities/guides/find-a-lab" data-route>Read the full “Find a research lab” guide</a> <a class="btn-like" href="${esc(WISCIENCE_GUIDE.url)}" target="_blank" rel="noopener">${esc(WISCIENCE_GUIDE.name)} ↗</a></p></section>`;

const linkHtml = l => /^https:\/\//.test(l.url) ? `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>` : /^\/[^/]/.test(l.url) ? `<a href="${esc(l.url)}" data-route>${esc(l.label)}</a>` : "";
const cardHtml = c => `<article class="link-card">${iconSvg(c.icon)}<div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p><p class="link-list">${c.links.map(linkHtml).filter(Boolean).join("")}</p>${c.source ? `<p class="source-note">Read from: ${esc(c.source)}</p>` : ""}</div></article>`;

export const networkHtml = () => `<section class="r-section" aria-labelledby="rNet"><h2 id="rNet">Meet people</h2><p class="subtle">Most research positions come through a conversation. These are the usual ways to start one, each with a link to the official page.</p><div class="link-grid">${NETWORK.map(cardHtml).join("")}</div>`
  + `<details class="email-box"><summary>An email starter you can adapt</summary><pre>${esc(EMAIL_STARTER)}</pre><p class="source-note">A skeleton only. Write it in your own words and keep it to about a paragraph; a copied template is easy to spot.</p></details></section>`;

export const waysInHtml = () => `<section class="r-section" aria-labelledby="rWays"><h2 id="rWays">Programs and funding</h2><p class="subtle">Ways to get credit, support or a first project. Eligibility and dates change, so read the linked page.</p><div class="link-grid">${WAYS_IN.map(cardHtml).join("")}</div></section>`;

export function directionsHtml(programs = [], people = []) {
  const tiles = programs.map(pr => {
    const n = people.filter(p => p.program === pr.id).length;
    const areas = topAreas(people, pr.id);
    const src = /^https:\/\//.test(pr.source_url || "") ? `<a class="dir-src" href="${esc(pr.source_url)}" target="_blank" rel="noopener">Department page ↗</a>` : "";
    return `<div class="dir-tile"><a class="dir-main" href="/discover/faculty?program=${encodeURIComponent(pr.id)}" data-route>${iconSvg(pr.id)}<span class="dir-name">${esc(pr.name)}</span><span class="dir-count">${n} people</span>${areas.length ? `<span class="dir-areas">${esc(areas.join(" · "))}</span>` : ""}</a>${src}</div>`;
  }).join("");
  return `<section class="r-section" aria-labelledby="rDir"><h2 id="rDir">Directions you can browse</h2><p class="subtle">${programs.length} departments and programs, ${people.length} people. Each department's own research areas are the filters. Not everyone at UW–Madison is listed.</p><div class="dir-grid">${tiles}</div></section>`;
}

export function themesHtml(themes = []) {
  const chips = themes.map(t => `<a class="theme-tile" href="/discover/faculty?theme=${encodeURIComponent(t.name)}" data-route>${iconSvg(t.name)}<span><strong>${esc(t.name)}</strong><small>${t.count} people</small></span></a>`).join("");
  return `<section class="r-section" aria-labelledby="rTheme"><h2 id="rTheme">Or start from a theme</h2><p class="subtle">Themes cut across departments, so someone interested in machine learning sees people from several of them. A person gets a theme only when their own department page text uses its keywords. Nobody is placed by hand.</p><div class="theme-grid">${chips}</div></section>`;
}

export function researchPageHtml({ programs = [], people = [], themes = [] } = {}) {
  return `<div class="research-page">`
    + `<header class="r-hero"><div class="r-hero-text"><h1>Start research at UW–Madison</h1><p class="lead">A short orientation for undergraduates: why research is worth your time, how students usually find a lab, and which directions this site covers.</p><p class="r-actions"><a class="btn-like primary" href="/discover/faculty" data-route>Browse faculty by direction</a> <a class="btn-like" href="/discover/labs" data-route>See research labs</a> <a class="btn-like" href="/opportunities/tracker" data-route>Application tracker</a></p></div><div class="r-hero-art">${heroArt()}</div></header>`
    + whyHtml() + howHtml() + networkHtml() + directionsHtml(programs, people) + themesHtml(themes) + waysInHtml()
    + `<p class="source-note">The reasons and steps are paraphrased from ${`<a href="${esc(WISCIENCE_GUIDE.url)}" target="_blank" rel="noopener">${esc(WISCIENCE_GUIDE.name)} ↗</a>`} (CC BY-NC 4.0) and the “Find a research lab” guide. BadgerPlan does not list open positions: confirm everything on the linked official pages.</p>`
    + `</div>`;
}
