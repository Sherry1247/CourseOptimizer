import test from "node:test";
import assert from "node:assert/strict";
import { GUIDES, GUIDES_CHECKED, ART_NAMES, artSvg, findGuide, guidePageHtml, guideIndexHtml, guideNotFoundHtml } from "../../web/static/guides.js";

const slugs = ["find-a-lab", "student-jobs", "resume", "interview"];

test("the four guides exist with unique slugs", () => {
  assert.deepEqual(GUIDES.map(g => g.slug).sort(), [...slugs].sort());
  assert.equal(new Set(GUIDES.map(g => g.slug)).size, GUIDES.length);
  assert.equal(findGuide("resume").title, "Prepare your resume");
  assert.equal(findGuide("nope"), null);
});

test("every step has text, a known illustration and an https source", () => {
  for (const guide of GUIDES) {
    assert.ok(guide.steps.length >= 5, `${guide.slug} has too few steps`);
    assert.ok(ART_NAMES.includes(guide.art), `${guide.slug} cover art`);
    for (const step of guide.steps) {
      assert.ok(step.title && step.body, `${guide.slug}: empty step`);
      assert.ok(ART_NAMES.includes(step.art), `${guide.slug}/${step.title}: unknown art ${step.art}`);
      assert.match(step.source.url, /^https:\/\//, `${guide.slug}/${step.title}: source`);
      assert.ok(step.source.name);
      for (const l of step.links || []) assert.match(l.url, /^(https:\/\/|\/[^/])/, `${guide.slug}: link ${l.url}`);
    }
    for (const s of [...guide.sources, ...guide.official]) assert.match(s.url, /^https:\/\//);
  }
});

test("every step source is also listed in the guide's sources", () => {
  for (const guide of GUIDES) {
    const urls = new Set(guide.sources.map(s => s.url));
    for (const step of guide.steps) assert.ok(urls.has(step.source.url), `${guide.slug}: ${step.source.url} missing from sources`);
  }
});

test("internal links point at real guides or routes", () => {
  for (const guide of GUIDES) for (const step of guide.steps) for (const l of step.links || []) {
    if (!l.url.startsWith("/")) continue;
    const m = l.url.match(/^\/opportunities\/guides\/(.+)$/);
    assert.ok(m ? findGuide(m[1]) : l.url === "/discover/labs", `${l.url} does not resolve`);
  }
});

test("the page puts the illustration beside the text, step by step", () => {
  const html = guidePageHtml(findGuide("resume"));
  const steps = html.match(/<article class="guide-step">/g) || [];
  assert.equal(steps.length, findGuide("resume").steps.length);
  assert.match(html, /<div class="guide-art"><svg[^>]*aria-hidden="true"/);
  assert.ok(html.indexOf('class="guide-art"') < html.indexOf('class="guide-text"'));
  assert.match(html, /last read 2026-12-13/);
  assert.match(html, /← Opportunities/);
  assert.match(html, /Source: <a href="https:\/\/writing\.wisc\.edu/);
  assert.ok(GUIDES_CHECKED === "2026-12-13");
});

test("external links open safely and internal ones use the router", () => {
  const html = guidePageHtml(findGuide("find-a-lab"));
  assert.match(html, /<a href="https:\/\/wisc\.discovery\.academicanalytics\.com\/dashboard" target="_blank" rel="noopener">/);
  assert.match(html, /<a href="\/discover\/labs" data-route>/);
  assert.doesNotMatch(html, /<a href="https:[^>]*data-route/);
});

test("the student jobs guide sends openings to the official site and does not state pay", () => {
  const html = guidePageHtml(findGuide("student-jobs"));
  assert.match(html, /studentjobs\.hr\.wisc\.edu\/en-us\/listing/);
  assert.match(html, /20 hours a week/);
  assert.doesNotMatch(html, /\$\d/);
});

test("the Opportunities block links to every guide and to the official job site", () => {
  const html = guideIndexHtml();
  for (const slug of slugs) assert.match(html, new RegExp(`href="/opportunities/guides/${slug}" data-route`));
  assert.match(html, /studentjobs\.hr\.wisc\.edu\/en-us\/listing/);
  assert.match(html, /does not list lab openings or job postings/);
});

test("text is escaped and unknown art falls back", () => {
  const evil = { slug: "x", title: "<script>alert(1)</script>", summary: "a & b", art: "doc", official: [{ label: "Go", url: "javascript:alert(1)" }], steps: [{ title: "t", body: "<img src=x onerror=1>", art: "nope", source: { name: "s", url: "javascript:alert(1)" } }], sources: [] };
  const html = guidePageHtml(evil);
  assert.doesNotMatch(html, /<script>|<img |javascript:/);
  assert.match(artSvg("nope"), /<svg/);
});

test("not found page offers a way back", () => {
  assert.match(guideNotFoundHtml(), /href="\/opportunities" data-route/);
});
