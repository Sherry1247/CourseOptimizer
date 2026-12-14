// Faculty cards. Plain functions with no DOM access, so they can be tested in Node.
// Cards never show a photo: the department's own profile page, one click away, is where the photo lives.

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const link = (url, label) => /^https:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : "";

// "Kirthevasan (Kirthi) Kandasamy" -> "KK"; one or two letters, first and last word.
export function initials(name = "") {
  const words = String(name).replace(/\([^)]*\)/g, " ").split(/[\s-]+/).filter(w => /^\p{L}/u.test(w));
  if (!words.length) return "?";
  const pick = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  return pick.map(w => [...w][0].toUpperCase()).join("");
}

// Choices for the filters, from the people actually in the list.
export function facultyFilterOptions(people = [], programs = []) {
  const counts = new Map();
  people.forEach(p => p.tags.forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
  return {
    programs: programs.map(p => ({ id: p.id, name: p.name })),
    tags: [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, count]) => ({ name, count })),
  };
}

// Department chips; hovering or focusing one opens its research areas (the tags used by that department's people).
export function facultyMenuHtml(people = [], programs = [], program = "", tag = "") {
  const chip = (attrs, label, on, extra = "") => `<button type="button" class="dept-chip${on ? " on" : ""}" ${attrs} aria-pressed="${!!on}">${esc(label)}${extra}</button>`;
  const items = programs.map(pr => {
    const rows = people.filter(p => p.program === pr.id);
    const counts = new Map();
    rows.forEach(p => p.tags.forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
    const subs = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, n]) => `<button type="button" class="sub-item${program === pr.id && tag === name ? " on" : ""}" data-faculty-program="${esc(pr.id)}" data-faculty-tag="${esc(name)}">${esc(name)} <span class="subtle">${n}</span></button>`).join("");
    return `<div class="dept-item">${chip(`data-faculty-program="${esc(pr.id)}"`, pr.name, program === pr.id && !tag, ` <span class="subtle">${rows.length} ▾</span>`)}<div class="sub-menu" role="group" aria-label="${esc(pr.name)} research areas">${subs}</div></div>`;
  }).join("");
  return `${chip('data-faculty-program=""', "All", !program && !tag)}${items}`;
}

export function facultyCardHtml(person) {
  // A department-listed group or area is already shown as tags, so only a separate description is written out.
  const listed = person.direction === person.tags.join(", ");
  const tags = person.tags.map(t => `<button type="button" class="tag" data-faculty-tag="${esc(t)}">${esc(t)}</button>`).join("");
  const links = [link(person.profile_url, "Department profile ↗"), link(person.website_url, "Lab or personal site ↗")].filter(Boolean).join("");
  return `<article class="faculty-card" data-program="${esc(person.program)}"><div class="avatar" aria-hidden="true">${esc(initials(person.name))}</div><div class="faculty-body"><h3>${esc(person.name)}</h3><p class="subtle">${esc(person.department)}</p>${listed ? "" : `<p>${esc(person.direction)}</p>`}<div class="tags">${tags}</div><div class="faculty-links">${links}</div></div></article>`;
}

export function facultyListHtml(people = [], programs = []) {
  if (!people.length) return `<div class="empty-state inline"><h2>No matching faculty</h2><p>This list covers only the departments shown above, not everyone at UW–Madison.</p></div>`;
  return programs.filter(pr => people.some(p => p.program === pr.id)).map(pr => {
    const rows = people.filter(p => p.program === pr.id);
    return `<section class="d-section"><h2>${esc(pr.name)} <span class="subtle">· ${rows.length}</span></h2><p class="source-note">${esc(pr.note)} ${link(pr.source_url, "Source ↗")} Checked ${esc(pr.last_verified_at)}.</p><div class="faculty-grid">${rows.map(facultyCardHtml).join("")}</div></section>`;
  }).join("");
}
