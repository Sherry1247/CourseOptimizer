// Faculty cards. Plain functions with no DOM access, so they can be tested in Node.
// Cards never show a photo: the department's own profile page, one click away, is where the photo lives.

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const link = (url, label) => /^https:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : "";

export const SECTION_LIMIT = 12;   // cards shown per department before "Show all"
export const AREA_LIMIT = 8;       // research areas shown before "More"
export const CARD_TAGS = 3;        // tags on a card before "+N"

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

// Two always-visible rows: departments, then the chosen department's research areas. No hover needed.
export function facultyMenuHtml(people = [], programs = [], program = "", tag = "", moreAreas = false, themes = [], theme = "") {
  const btn = (cls, attrs, on, inner) => `<button type="button" class="${cls}${on ? " on" : ""}" ${attrs} aria-pressed="${!!on}">${inner}</button>`;
  const depts = [btn("dept-chip", 'data-faculty-program=""', !program, `All <span class="count">${people.length}</span>`),
    ...programs.map(pr => btn("dept-chip", `data-faculty-program="${esc(pr.id)}"`, program === pr.id,
      `${esc(pr.name)} <span class="count">${people.filter(p => p.program === pr.id).length}</span>`))].join("");
  let areas = "";
  if (program) {
    const counts = new Map();
    people.filter(p => p.program === program).forEach(p => p.tags.forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
    const all = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    // A chosen area is always visible, even when it would fall under "More".
    const head = all.slice(0, AREA_LIMIT), rest = all.slice(AREA_LIMIT);
    const shown = moreAreas ? all : [...head, ...rest.filter(([name]) => name === tag)];
    const hidden = all.length - shown.length;
    areas = `<div class="area-row" role="group" aria-label="Research areas">${shown.map(([name, n]) =>
      btn("area-chip", `data-faculty-program="${esc(program)}" data-faculty-tag="${esc(name)}"`, tag === name, `${esc(name)} <span class="count">${n}</span>`)).join("")}${
      hidden > 0 ? `<button type="button" class="more-link" data-faculty-more="areas">More (${hidden})</button>` : ""}${
      moreAreas && all.length > AREA_LIMIT ? `<button type="button" class="more-link" data-faculty-more="areas">Fewer</button>` : ""}</div>`;
  }
  // Themes cut across departments. A person gets one only when their own page text contains its keywords.
  const themeRow = themes.length ? `<div class="theme-row" role="group" aria-label="Themes across departments"><span class="row-label">Themes</span>${themes.map(t =>
    btn("theme-chip", `data-faculty-theme="${esc(t.name)}"`, theme === t.name, `${esc(t.name)} <span class="count">${t.count}</span>`)).join("")}</div>` : "";
  return `<div class="dept-row" role="group" aria-label="Department">${depts}</div>${areas}${themeRow}`;
}

// "Showing 12 of 190" plus the active filters, each removable.
export function facultyStatusHtml(shown, total, filters = {}) {
  const chips = [
    filters.q ? ["q", `“${filters.q}”`] : null,
    filters.programName ? ["program", filters.programName] : null,
    filters.tag ? ["tag", filters.tag] : null,
    filters.theme ? ["theme", filters.theme] : null,
  ].filter(Boolean);
  const text = chips.length ? `${shown} of ${total} people` : `${total} people`;
  return `<span class="status-count">${esc(text)}</span>${chips.map(([key, label]) =>
    `<button type="button" class="filter-chip" data-faculty-clear="${key}" aria-label="Remove filter ${esc(label)}">${esc(label)} <span aria-hidden="true">×</span></button>`).join("")}${
    chips.length > 1 ? `<button type="button" class="more-link" data-faculty-clear="all">Clear all</button>` : ""}`;
}

export function facultyCardHtml(person) {
  // A department-listed group or area is already shown as tags, so only a separate description is written out.
  const listed = person.direction === person.tags.join(", ");
  const shown = person.tags.slice(0, CARD_TAGS), extra = person.tags.slice(CARD_TAGS);
  const tags = shown.map(t => `<button type="button" class="tag" data-faculty-tag="${esc(t)}">${esc(t)}</button>`).join("")
    + (extra.length ? `<span class="tag more" title="${esc(extra.join(", "))}">+${extra.length}</span>` : "");
  const name = link(person.profile_url, person.name) || esc(person.name);
  const site = link(person.website_url, "Lab or personal site ↗");
  return `<article class="faculty-card" data-program="${esc(person.program)}"><div class="avatar" aria-hidden="true">${esc(initials(person.name))}</div><div class="faculty-body"><h3>${name}</h3><p class="dept">${esc(person.department)}</p>${listed ? "" : `<p class="direction" title="${esc(person.direction)}">${esc(person.direction)}</p>`}<div class="tags">${tags}</div>${site ? `<div class="faculty-links">${site}</div>` : ""}</div></article>`;
}

// expanded: ids of departments whose full list is open. A filter opens everything, so pass limit = Infinity then.
export function facultyListHtml(people = [], programs = [], { limit = Infinity, expanded = [] } = {}) {
  if (!people.length) return `<div class="empty-state inline"><h2>No matching faculty</h2><p>This list covers only the departments shown above, not everyone at UW–Madison.</p><button type="button" class="more-link" data-faculty-clear="all">Clear all filters</button></div>`;
  return programs.filter(pr => people.some(p => p.program === pr.id)).map(pr => {
    const rows = people.filter(p => p.program === pr.id);
    const open = expanded.includes(pr.id) || rows.length <= limit;
    const visible = open ? rows : rows.slice(0, limit);
    return `<section class="d-section"><h2>${esc(pr.name)} <span class="subtle">· ${rows.length}</span></h2><p class="source-note">${esc(pr.note)} ${link(pr.source_url, "Source ↗")} Checked ${esc(pr.last_verified_at)}.</p><div class="faculty-grid">${visible.map(facultyCardHtml).join("")}</div>${open ? "" : `<button type="button" class="more-link show-all" data-faculty-show="${esc(pr.id)}">Show all ${rows.length}</button>`}</section>`;
  }).join("");
}
