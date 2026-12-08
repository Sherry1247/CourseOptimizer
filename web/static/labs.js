// Lab detail markup. Plain functions with no DOM access, so they can be tested in Node.

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const link = (url, label) => /^https?:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : "";
const route = (href, label) => `<a href="${esc(href)}" data-route>${esc(label)}</a>`;

const RELATION_LABELS = { home: "Home unit", joint: "Joint", affiliated: "Affiliated" };
const DEPARTMENTS = ["department", "college"];

function affiliationRows(list) {
  return list.map(a => `<div class="data-row"><span><strong>${esc(a.name)}</strong><small>${esc([...(a.parents || []).map(p => p.name)].join(" · "))}</small></span><span><span class="badge">${esc(RELATION_LABELS[a.relation] || a.relation)}</span> ${link(a.source_url, "Source")}</span></div>`).join("");
}

export function affiliationsHtml(affiliations = []) {
  if (!affiliations.length) return `<p class="subtle">No affiliation has been verified for this lab.</p>`;
  const academic = affiliations.filter(a => DEPARTMENTS.includes(a.type));
  const other = affiliations.filter(a => !DEPARTMENTS.includes(a.type));
  return [["Departments", academic], ["Centers and institutes", other]]
    .filter(([, list]) => list.length)
    .map(([title, list]) => `<p class="section-label">${title}</p>${affiliationRows(list)}`).join("");
}

export function labPageHtml(lab, courses = []) {
  const people = (lab.professors || []).join(", ");
  const related = [
    lab.parent_lab ? `<p>Part of ${route(`/labs/${encodeURIComponent(lab.parent_lab.id)}`, lab.parent_lab.name)}</p>` : "",
    lab.member_labs?.length ? `<p>Member labs: ${lab.member_labs.map(x => route(`/labs/${encodeURIComponent(x.id)}`, x.name)).join(", ")}</p>` : "",
  ].join("");
  const courseRows = courses.map(c => `<div class="data-row lab-row"><span><strong>${route(`/courses/${encodeURIComponent(c.code)}`, c.title ? `${c.code} · ${c.title}` : c.code)}</strong><small>${esc(c.rationale)}</small></span><span><span class="badge">${esc(c.relationship_type)}</span> <span class="badge">${esc(c.status)}</span></span></div>`).join("");
  return `<a href="/" data-route>← Back to search</a>
    <div class="detail-head"><div><div class="detail-code">LAB</div><h1 class="detail-title">${esc(lab.name)}</h1><p>${esc(lab.summary)}</p>${related}</div><div><div class="detail-actions">${link(lab.website_url, "Lab website")}</div></div></div>
    <div class="detail-sections">
      <section class="d-section"><h2>Research areas</h2><div class="d-row">${(lab.topics || []).map(t => `<span class="badge">${esc(t)}</span>`).join("") || `<span class="subtle">Not listed</span>`}</div></section>
      <section class="d-section"><h2>Affiliations</h2>${affiliationsHtml(lab.affiliations)}</section>
      <section class="d-section"><h2>People</h2><p>${people ? esc(people) : "Not listed"}</p></section>
      <section class="d-section"><h2>Related courses</h2>${courseRows || `<p class="subtle">No verified course relationship yet.</p>`}</section>
      <section class="d-section"><h2>Sources</h2><p>${link(lab.source_url, lab.source_name || "Lab source")} · checked ${esc(lab.last_verified_at || "date unknown")}. Recruiting status: ${esc(lab.recruiting_status || "unknown")}.</p><p class="source-note">Related courses are not lab prerequisites unless they are labelled that way.</p></section>
    </div>`;
}

// "Related labs" block on a course page; empty when nothing is linked.
export function relatedLabsHtml(rows = []) {
  if (!rows.length) return "";
  return `<section class="d-section"><h2>Related labs</h2>${rows.map(r => `<div class="data-row lab-row"><span><strong>${route(`/labs/${encodeURIComponent(r.id)}`, r.name)}</strong><small>${esc(r.department)}</small><small>${esc(r.rationale)}</small></span><span><span class="badge">${esc(r.relationship_type)}</span> <span class="badge">${esc(r.confidence)}</span></span></div>`).join("")}</section>`;
}

// Where a course stands for this student, from prior credit and the current plan.
export function courseStatus(code, prior = [], inPlan = false) {
  const credit = prior.find(p => p.code === code && p.include !== false);
  if (credit) return credit.status === "in-progress" ? "In progress" : "Completed or credited";
  return inPlan ? "In your plan" : "Not in your plan";
}
