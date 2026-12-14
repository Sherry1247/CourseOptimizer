import test from "node:test";
import assert from "node:assert/strict";
import { initials, facultyFilterOptions, facultyCardHtml, facultyListHtml, facultyMenuHtml } from "../../web/static/faculty.js";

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
  assert.match(html, /href="https:\/\/www\.cs\.wisc\.edu\/staff\/li-sharon\/"/);
  assert.match(html, /data-faculty-tag="Machine Learning"/);
  assert.doesNotMatch(html, /<img/i);
  assert.doesNotMatch(html, /<p>Machine Learning, Theory<\/p>/, "department-listed areas are shown only as tags");
  assert.match(facultyCardHtml(person({ direction: "Plant <b>biology</b>" })), /<p>Plant &lt;b&gt;biology&lt;\/b&gt;<\/p>/);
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

test("the menu lists each department with its own research areas, counted, and marks the selection", () => {
  const people = [person(), person({ id: "b", tags: ["Theory"] }), person({ id: "g", program: "gen", tags: ["Plants"] })];
  const html = facultyMenuHtml(people, programs, "cs", "Theory");
  assert.match(html, /data-faculty-program="cs"[^>]*>Computer Sciences/);
  assert.match(html, /class="sub-item on" data-faculty-program="cs" data-faculty-tag="Theory">Theory <span class="subtle">2<\/span>/);
  assert.match(html, /data-faculty-program="gen" data-faculty-tag="Plants"/);
  assert.doesNotMatch(html, /data-faculty-program="gen" data-faculty-tag="Theory"/);
  assert.match(html, /class="dept-chip" data-faculty-program="" aria-pressed="false">All|class="dept-chip" data-faculty-program=""/);
  assert.match(facultyMenuHtml(people, programs), /dept-chip on" data-faculty-program="" aria-pressed="true"/);
});
