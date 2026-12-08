// Opportunities page markup. Plain functions with no DOM access, so they can be tested in Node.

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const external = (url, label) => /^https?:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : "";

// Labs that publish a way in; the rest are counted, never guessed at.
export function joinListHtml(labs = []) {
  const open = labs.filter(lab => lab.join);
  const rest = labs.length - open.length;
  const rows = open.map(lab => `<div class="data-row lab-row"><span><strong><a href="/labs/${encodeURIComponent(lab.id)}" data-route>${esc(lab.name)}</a></strong><small>${esc(lab.join.note)} Checked ${esc(lab.join.last_verified_at)}.</small></span>${external(lab.join.url, "How to join ↗")}</div>`).join("");
  const others = rest ? `<p class="source-note">${rest} other lab${rest === 1 ? " has" : "s have"} no join page recorded here. <a href="/discover/labs" data-route>See all labs</a>.</p>` : "";
  return `<section class="d-section"><h2>Join a lab</h2>${rows}${others}</section>`;
}

export function routesHtml(routes = []) {
  if (!routes.length) return "";
  return `<section class="d-section"><h2>Other ways in</h2>${routes.map(r => `<div class="data-row lab-row"><span><strong>${esc(r.title)}</strong><small>${esc(r.summary)}</small></span>${external(r.url, "Open ↗")}</div>`).join("")}</section>`;
}

export function eventTime(event) {
  return new Date(event.starts_at).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", ...(event.all_day ? {} : { hour: "numeric", minute: "2-digit" }) });
}

export function eventsHtml(data, term) {
  const rows = (data?.results || []).map(e => `<div class="data-row lab-row"><span><strong>${external(e.url, e.title)}</strong><small>${esc(eventTime(e))}${e.location ? ` · ${esc(e.location)}` : ""}</small></span></div>`).join("");
  const note = !data || data.status === "unavailable" ? "Live events are unavailable right now."
    : data.status === "stale" ? "The calendar could not be reached, so this list may be out of date."
      : rows ? "" : "No upcoming events match.";
  return `<section class="d-section"><h2>Events matching “${esc(term)}”</h2>${rows}${note ? `<p class="source-note">${note}</p>` : ""}<p class="source-note">From ${external("https://today.wisc.edu/", "today.wisc.edu ↗")}</p></section>`;
}

const STATUS = { "Completed or credited": "you have credit for", "In progress": "you are taking", "In your plan": "your plan includes" };

// Why a lab appears for this student. Only recorded relations count; there is no score.
//   courses: Map of course code to its courseStatus()   majors: [{ name, department }]
export function planConnections(labs = [], courses = new Map(), majors = []) {
  const byCourse = labs.map(lab => ({
    lab,
    reasons: (lab.courses || []).filter(c => courses.has(c.code))
      .map(c => `Related topic to ${c.code}, which ${STATUS[courses.get(c.code)] || "your plan includes"}.`),
  })).filter(row => row.reasons.length)
    .sort((a, b) => b.reasons.length - a.reasons.length || a.lab.name.localeCompare(b.lab.name));
  // A shared department is a weak link, so it is summarised rather than listed lab by lab.
  const shown = new Set(byCourse.map(row => row.lab.id));
  const byDepartment = [];
  majors.forEach(major => {
    if (!major.department || byDepartment.some(d => d.name === major.department)) return;
    const inDepartment = labs.filter(lab => !shown.has(lab.id) && (lab.affiliations || []).some(a => a.name === major.department));
    if (!inDepartment.length) return;
    byDepartment.push({
      name: major.department, major: major.name, count: inDepartment.length,
      orgId: inDepartment[0].affiliations.find(a => a.name === major.department).org_id,
    });
  });
  return { byCourse, byDepartment };
}

export function forYourPlanHtml({ byCourse, byDepartment }, hasStudentData) {
  const rows = byCourse.map(({ lab, reasons }) => `<div class="data-row lab-row"><span><strong><a href="/labs/${encodeURIComponent(lab.id)}" data-route>${esc(lab.name)}</a></strong><small>${reasons.map(esc).join(" ")}</small></span>${external(lab.join?.url, "How to join ↗") || external(lab.website_url, "Lab website ↗")}</div>`).join("");
  const departments = byDepartment.map(d => `<p><a href="/discover/labs?org=${encodeURIComponent(d.orgId)}" data-route>${d.count} ${byCourse.length ? "more " : ""}lab${d.count === 1 ? "" : "s"} in ${esc(d.name)}</a><span class="subtle">, the department of your ${esc(d.major)} major.</span></p>`).join("");
  const empty = !hasStudentData ? `<p>Choose a major or add courses to see labs connected to them. <a href="/plan" data-route>Open your plan</a></p>`
    : rows || departments ? "" : `<p class="subtle">No lab recorded here is linked to your courses or major yet. The list is small; <a href="/discover/labs" data-route>browse all labs</a>.</p>`;
  return `<section class="d-section"><h2>For your plan</h2>${rows}${departments}${empty}${rows ? `<p class="source-note">A related topic is not a lab prerequisite and does not mean the lab has an opening.</p>` : ""}</section>`;
}

// Up to three research areas of the matched labs, used to look up related events.
export function areasToSearch(byCourse = []) {
  return [...new Set(byCourse.flatMap(row => row.lab.areas || []))].slice(0, 3);
}
