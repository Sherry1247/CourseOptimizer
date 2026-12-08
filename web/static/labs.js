// Lab detail markup. Plain functions with no DOM access, so they can be tested in Node.

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const link = (url, label) => /^https?:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : "";
const route = (href, label) => `<a href="${esc(href)}" data-route>${esc(label)}</a>`;

// One line such as "Radiology · Medical Physics, School of Medicine and Public Health".
export function affiliationsHtml(affiliations = []) {
  if (!affiliations.length) return "";
  const units = affiliations.map(a => link(a.url, a.name) || esc(a.name)).join(" · ");
  const parents = [...new Set(affiliations.flatMap(a => (a.parents || []).map(p => p.name)))];
  return `<p>${units}${parents.length ? `<span class="subtle">, ${esc(parents.join(" · "))}</span>` : ""}</p>`;
}

// A short summary that points to the official pages instead of copying them.
export function labPageHtml(lab, courses = []) {
  const labRoute = x => route(`/labs/${encodeURIComponent(x.id)}`, x.name);
  const related = [
    lab.parent_lab ? `<p>Part of ${labRoute(lab.parent_lab)}</p>` : "",
    lab.member_labs?.length ? `<p>Member labs: ${lab.member_labs.map(labRoute).join(", ")}</p>` : "",
  ].join("");
  const links = [
    link(lab.website_url, "Lab website ↗"),
    lab.source_url !== lab.website_url ? link(lab.source_url, "Research and details ↗") : "",
  ].filter(Boolean).join("");
  const courseRows = courses.map(c => `<div class="data-row lab-row"><span><strong>${route(`/courses/${encodeURIComponent(c.code)}`, c.title ? `${c.code} · ${c.title}` : c.code)}</strong></span><span><span class="badge">${esc(c.relationship_type)}</span> <span class="badge">${esc(c.status)}</span></span></div>`).join("");
  return `<a href="/" data-route>← Back to search</a>
    <div class="detail-head"><div><div class="detail-code">LAB</div><h1 class="detail-title">${esc(lab.name)}</h1><p>${esc(lab.summary)}</p>${affiliationsHtml(lab.affiliations)}${related}</div><div><div class="detail-actions">${links}</div></div></div>
    <div class="detail-sections">${courseRows ? `<section class="d-section"><h2>Related courses</h2>${courseRows}<p class="source-note">A related topic is not a lab prerequisite.</p></section>` : ""}
      <p class="source-note">Checked ${esc(lab.last_verified_at || "date unknown")}. Confirm openings and requirements on the lab's own site.</p>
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
