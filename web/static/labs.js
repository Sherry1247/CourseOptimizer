// Lab detail markup. Plain functions with no DOM access, so they can be tested in Node.

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const link = (url, label) => /^https?:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : "";
const route = (href, label) => `<a href="${esc(href)}" data-route>${esc(label)}</a>`;

const STALE_DAYS = 90;
// A check date that is missing, unreadable or older than STALE_DAYS counts as not recently verified.
export function isStale(checked, now = new Date()) {
  const time = Date.parse(checked || "");
  return Number.isNaN(time) || (now.getTime() - time) / 864e5 > STALE_DAYS;
}

// One line such as "Radiology · Medical Physics, School of Medicine and Public Health".
export function affiliationsHtml(affiliations = []) {
  if (!affiliations.length) return "";
  const units = affiliations.map(a => link(a.url, a.name) || esc(a.name)).join(" · ");
  const parents = [...new Set(affiliations.flatMap(a => (a.parents || []).map(p => p.name)))];
  return `<p>${units}${parents.length ? `<span class="subtle">, ${esc(parents.join(" · "))}</span>` : ""}</p>`;
}

// A short summary that points to the official pages instead of copying them.
export function labPageHtml(lab, courses = [], saved = false, now = new Date()) {
  const labRoute = x => route(`/labs/${encodeURIComponent(x.id)}`, x.name);
  const related = [
    lab.parent_lab ? `<p>Part of ${labRoute(lab.parent_lab)}</p>` : "",
    lab.member_labs?.length ? `<p>Member labs: ${lab.member_labs.map(labRoute).join(", ")}</p>` : "",
  ].join("");
  const links = [
    link(lab.join?.url, "How to join ↗"),
    link(lab.website_url, "Lab website ↗"),
    lab.source_url !== lab.website_url ? link(lab.source_url, "Research and details ↗") : "",
  ].filter(Boolean).join("");
  const courseRows = courses.map(c => `<div class="data-row lab-row"><span><strong>${route(`/courses/${encodeURIComponent(c.code)}`, c.title ? `${c.code} · ${c.title}` : c.code)}</strong>${c.rationale ? `<small>${esc(c.rationale)}</small>` : ""}</span><span><span class="badge">${esc(c.relationship_type)}</span> <span class="badge">${esc(c.confidence || "")}</span> <span class="badge">${esc(c.status)}</span></span></div>`).join("");
  return `<a href="/discover/labs" data-route>← All labs</a>
    <div class="detail-head"><div><div class="detail-code">LAB</div><h1 class="detail-title">${esc(lab.name)}</h1><p>${esc(lab.summary)}</p>${affiliationsHtml(lab.affiliations)}${lab.join ? `<p class="source-note">${esc(lab.join.note)}</p>` : ""}${related}</div><div><div class="detail-actions lab-links"><button class="btn" type="button" data-saved-act="save-lab" data-lab-id="${esc(lab.id)}" data-lab-name="${esc(lab.name)}" aria-pressed="${!!saved}">${saved ? "Saved" : "Save"}</button>${links}</div></div></div>
    <div class="detail-sections">${courseRows ? `<section class="d-section"><h2>Related courses</h2>${courseRows}<p class="source-note">Related courses are picked by hand; ${link(lab.source_url, "source: the lab's page ↗") || "see the lab's own site"}. A related topic is not a lab prerequisite.</p></section>` : ""}
      <p class="source-note">Checked ${esc(lab.last_verified_at || "date unknown")}.${isStale(lab.last_verified_at, now) ? " Not recently verified: treat this page as a starting point." : ""} Confirm openings and requirements on the lab's own site.</p>
    </div>`;
}

// Choices for the lab list filters: every unit and college the labs sit in.
export function labFilterOptions(rows = []) {
  const orgs = new Map();
  rows.forEach(lab => (lab.affiliations || []).forEach(a => {
    (a.parents || []).forEach(p => orgs.set(p.id, p.name));
    orgs.set(a.org_id, a.name);
  }));
  return {
    orgs: [...orgs].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
    areas: [...new Set(rows.flatMap(lab => lab.areas || []))].sort((a, b) => a.localeCompare(b)),
    fields: [...new Map(rows.filter(lab => lab.field).map(lab => [lab.field, lab.field_name || lab.field]))]
      .map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

// Compact rows under a field heading (Computer science, Physics and astronomy ...). Each lab has one field.
export function labListHtml(rows = []) {
  if (!rows.length) return `<div class="empty-state inline"><h2>No matching labs</h2><p>This list is small and does not cover every lab at UW–Madison.</p></div>`;
  const groups = new Map();
  rows.forEach(lab => {
    const name = lab.field_name || "Other";
    groups.set(name, [...(groups.get(name) || []), lab]);
  });
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([field, labs]) =>
    `<section class="d-section"><h2>${esc(field)} <span class="subtle">· ${labs.length}</span></h2>${labs.map(lab => `<a class="data-row lab-row" href="/labs/${encodeURIComponent(lab.id)}" data-route><span><strong>${esc(lab.name)}</strong><small>${esc(lab.department)}</small></span><span class="subtle">${esc((lab.areas || []).join(" · "))}</span></a>`).join("")}</section>`).join("");
}

// "Related labs" block on a course page; empty when nothing is linked.
export function relatedLabsHtml(rows = []) {
  if (!rows.length) return "";
  return `<section class="d-section"><h2>Related labs</h2>${rows.map(r => `<div class="data-row lab-row"><span><strong>${route(`/labs/${encodeURIComponent(r.id)}`, r.name)}</strong><small>${esc(r.department)}</small>${r.rationale ? `<small>${esc(r.rationale)}${link(r.source_url, "Source ↗") ? ` ${link(r.source_url, "Source ↗")}` : ""}</small>` : ""}</span><span><span class="badge">${esc(r.relationship_type)}</span> <span class="badge">${esc(r.confidence || "")}</span></span></div>`).join("")}</section>`;
}

// Where a course stands for this student, from prior credit and the current plan.
export function courseStatus(code, prior = [], inPlan = false) {
  const credit = prior.find(p => p.code === code && p.include !== false);
  if (credit) return credit.status === "in-progress" ? "In progress" : "Completed or credited";
  return inPlan ? "In your plan" : "Not in your plan";
}
