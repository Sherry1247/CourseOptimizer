import test from "node:test";
import assert from "node:assert/strict";
import { researchPageHtml, directionsHtml, themesHtml, iconSvg, WHY, HOW } from "../../web/static/research.js";
import { facultyMenuHtml, facultyStatusHtml } from "../../web/static/faculty.js";

const programs = [{ id: "computer-sciences", name: "Computer Sciences" }, { id: "math", name: "Math <b>" }];
const people = [
  { program: "computer-sciences", tags: ["Machine Learning", "Theory"] }, { program: "computer-sciences", tags: ["Machine Learning"] },
  { program: "math", tags: ["Analysis"] }];
const themes = [{ name: "ML and AI", count: 2 }, { name: "Quantum", count: 0 }];

test("each department tile links to that department's faculty list and shows counts and top areas", () => {
  const html = directionsHtml(programs, people);
  assert.match(html, /href="\/discover\/faculty\?program=computer-sciences"/);
  assert.match(html, /2 people/);
  assert.match(html, /Machine Learning · Theory/);
  assert.equal((html.match(/class="dir-tile"/g) || []).length, 2);
});

test("text from the data is escaped", () => {
  assert.doesNotMatch(directionsHtml(programs, people), /Math <b>/);
  assert.match(directionsHtml(programs, people), /Math &lt;b&gt;/);
});

test("theme tiles link to the faculty page filtered by theme", () => {
  const html = themesHtml(themes);
  assert.match(html, /href="\/discover\/faculty\?theme=ML%20and%20AI"/);
  assert.match(html, /own department page text/);
});

test("the page has why, how, directions and themes, and every icon is decorative", () => {
  const html = researchPageHtml({ programs, people, themes });
  for (const id of ["rWhy", "rHow", "rDir", "rTheme"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.equal((html.match(/class="why-card"/g) || []).length, WHY.length);
  assert.equal((html.match(/class="guide-step"/g) || []).length, HOW.length);
  assert.ok(!/<svg(?![^>]*aria-hidden="true")/.test(html), "every svg is aria-hidden");
  assert.match(html, /wiscience\.wisc\.edu/);
  assert.match(html, /does not list open positions/);
});

test("the page states no pay, deadline or opening", () => {
  const html = researchPageHtml({ programs, people, themes });
  assert.doesNotMatch(html, /\$\d|deadline|hiring now|currently accepting/i);
});

test("an unknown icon falls back instead of throwing", () => {
  assert.match(iconSvg("no-such-thing"), /<svg/);
});

test("the faculty menu adds a theme row only when themes are given, and marks the chosen one", () => {
  assert.doesNotMatch(facultyMenuHtml(people, programs), /theme-row/);
  const html = facultyMenuHtml(people, programs, "", "", false, themes, "Quantum");
  assert.match(html, /data-faculty-theme="ML and AI"[^>]*aria-pressed="false"/);
  assert.match(html, /theme-chip on" data-faculty-theme="Quantum"[^>]*aria-pressed="true"/);
});

test("a chosen theme shows up as a removable filter", () => {
  const html = facultyStatusHtml(5, 100, { theme: "Quantum" });
  assert.match(html, /data-faculty-clear="theme"/);
  assert.match(html, /5 of 100 people/);
});
