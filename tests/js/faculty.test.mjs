import test from "node:test";
import assert from "node:assert/strict";
import { initials, facultyFilterOptions, facultyCardHtml, facultyListHtml, facultyMenuHtml, facultyStatusHtml, SECTION_LIMIT, CARD_TAGS, AREA_LIMIT } from "../../web/static/faculty.js";

const programs = [{ id: "cs", name: "Computer Sciences", note: "Listed groups.", source_url: "https://www.cs.wisc.edu/research/research-groups/", last_verified_at: "2026-12-14" },
  { id: "gen", name: "Genetics", note: "Mentors.", source_url: "https://genetics.wisc.edu/faculty-and-trainers/", last_verified_at: "2026-12-14" }];
const person = (over = {}) => ({ id: "cs-x", name: "Sharon Li", program: "cs", department: "Computer Sciences", direction: "Machine Learning, Theory", tags: ["Machine Learning", "Theory"],
  profile_url: "https://www.cs.wisc.edu/staff/li-sharon/", ...over });

test("initials use the first and last word and skip nicknames", () => {
  assert.equal(initials("Sharon Li"), "SL");
  assert.equal(initials("Kirthevasan (Kirthi) Kandasamy"), "KK");
  assert.equal(initials("Jean-Michel Ané"), "JA");
  assert.equal(initials("Madonna"), "M");
  assert.equal(initials(""), "?");
});

test("a card shows an initials avatar, links to the profile, and never an image", () => {
  const html = facultyCardHtml(person());
  assert.match(html, /class="avatar"[^>]*>SL</);
  assert.match(html, /<h3><a href="https:\/\/www\.cs\.wisc\.edu\/staff\/li-sharon\/"[^>]*>Sharon Li<\/a><\/h3>/);
  assert.match(html, /data-faculty-tag="Machine Learning"/);
  assert.doesNotMatch(html, /<img/i);
  assert.doesNotMatch(html, /class="direction"/, "department-listed areas are shown only as tags");
  assert.match(facultyCardHtml(person({ direction: "Plant <b>biology</b>" })), /<p class="direction"[^>]*>Plant &lt;b&gt;biology&lt;\/b&gt;<\/p>/);
  assert.doesNotMatch(html, /Lab or personal site/);
});

test("only https links are rendered", () => {
  const html = facultyCardHtml(person({ profile_url: "javascript:alert(1)", website_url: "http://x.edu/" }));
  assert.doesNotMatch(html, /href=/);
  assert.match(facultyCardHtml(person({ website_url: "https://pages.cs.wisc.edu/~x/" })), /Lab or personal site/);
});

test("filter options count tags and keep program order", () => {
  const options = facultyFilterOptions([person(), person({ id: "b", tags: ["Theory"] })], programs);
  assert.deepEqual(options.tags, [{ name: "Theory", count: 2 }, { name: "Machine Learning", count: 1 }]);
  assert.deepEqual(options.programs.map(p => p.id), ["cs", "gen"]);
});

test("the list groups people under their program with its source and check date", () => {
  const html = facultyListHtml([person(), person({ id: "g", program: "gen", name: "John Pool" })], programs);
  assert.match(html, /Computer Sciences <span class="subtle">· 1<\/span>/);
  assert.match(html, /Genetics <span class="subtle">· 1<\/span>/);
  assert.match(html, /Checked 2026-12-14/);
  assert.match(facultyListHtml([], programs), /No matching faculty/);
  assert.doesNotMatch(facultyListHtml([person()], programs), /Genetics <span/);
});

test("a card shows at most three tags and counts the rest", () => {
  const html = facultyCardHtml(person({ tags: ["A", "B", "C", "D", "E"] }));
  assert.equal((html.match(/data-faculty-tag=/g) || []).length, CARD_TAGS);
  assert.match(html, /class="tag more" title="D, E">\+2</);
});

test("the menu is two plain rows: departments with counts, then the chosen department's areas", () => {
  const people = [person(), person({ id: "b", tags: ["Theory"] }), person({ id: "g", program: "gen", tags: ["Plants"] })];
  const none = facultyMenuHtml(people, programs);
  assert.match(none, /dept-chip on" data-faculty-program="" aria-pressed="true">All <span class="count">3</);
  assert.match(none, /data-faculty-program="cs" aria-pressed="false">Computer Sciences <span class="count">2</);
  assert.doesNotMatch(none, /area-row/, "no areas until a department is chosen");
  assert.doesNotMatch(none, /sub-menu|hover/);
  const cs = facultyMenuHtml(people, programs, "cs", "Theory");
  assert.match(cs, /area-chip on" data-faculty-program="cs" data-faculty-tag="Theory" aria-pressed="true">Theory <span class="count">2</);
  assert.match(cs, /dept-chip on" data-faculty-program="cs"/);
  assert.doesNotMatch(cs, /data-faculty-tag="Plants"/, "areas of other departments are not offered");
});

test("long area lists collapse to a few, keep the chosen one visible, and expand on request", () => {
  const tags = Array.from({ length: 12 }, (_, i) => `Area ${String(i).padStart(2, "0")}`);
  const people = tags.map((t, i) => person({ id: `p${i}`, tags: [t, ...(i < 5 ? ["Area 00"] : [])].filter((x, k, a) => a.indexOf(x) === k) }));
  const shown = html => (html.match(/class="area-chip/g) || []).length;
  const closed = facultyMenuHtml(people, programs, "cs");
  assert.equal(shown(closed), AREA_LIMIT);
  assert.match(closed, /data-faculty-more="areas">More \(4\)/);
  const picked = facultyMenuHtml(people, programs, "cs", "Area 11");
  assert.equal(shown(picked), AREA_LIMIT + 1);
  assert.equal(shown(facultyMenuHtml(people, programs, "cs", "", true)), 12);
  assert.match(facultyMenuHtml(people, programs, "cs", "", true), />Fewer</);
});

test("the status line counts people and lets each filter be removed", () => {
  assert.equal(facultyStatusHtml(190, 190), '<span class="status-count">190 people</span>');
  const html = facultyStatusHtml(12, 190, { q: "ml <x>", programName: "Computer Sciences", tag: "Theory" });
  assert.match(html, /12 of 190 people/);
  assert.match(html, /data-faculty-clear="q"[^>]*>“ml &lt;x&gt;”/);
  assert.match(html, /data-faculty-clear="program"/);
  assert.match(html, /data-faculty-clear="tag"/);
  assert.match(html, /data-faculty-clear="all">Clear all/);
  assert.doesNotMatch(facultyStatusHtml(5, 190, { tag: "Theory" }), /Clear all/);
});

test("each department shows its first people, then offers to show all", () => {
  const many = Array.from({ length: SECTION_LIMIT + 3 }, (_, i) => person({ id: `p${i}`, name: `Person ${i}` }));
  const closed = facultyListHtml(many, programs, { limit: SECTION_LIMIT });
  assert.equal((closed.match(/class="faculty-card"/g) || []).length, SECTION_LIMIT);
  assert.match(closed, /data-faculty-show="cs">Show all 15</);
  assert.match(closed, /Computer Sciences <span class="subtle">· 15<\/span>/);
  const open = facultyListHtml(many, programs, { limit: SECTION_LIMIT, expanded: ["cs"] });
  assert.equal((open.match(/class="faculty-card"/g) || []).length, 15);
  assert.doesNotMatch(open, /Show all/);
  assert.equal((facultyListHtml(many, programs, { limit: Infinity }).match(/class="faculty-card"/g) || []).length, 15);
});

test("the list groups people under their program with its source and check date", () => {
  const html = facultyListHtml([person(), person({ id: "g", program: "gen", name: "John Pool" })], programs);
  assert.match(html, /Computer Sciences <span class="subtle">· 1<\/span>/);
  assert.match(html, /Genetics <span class="subtle">· 1<\/span>/);
  assert.match(html, /Checked 2026-12-14/);
  assert.match(facultyListHtml([], programs), /No matching faculty[\s\S]*Clear all filters/);
  assert.doesNotMatch(facultyListHtml([person()], programs), /Genetics <span/);
});
