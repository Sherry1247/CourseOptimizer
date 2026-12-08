import { test } from "node:test";
import assert from "node:assert/strict";
import { affiliationsHtml, courseStatus, labPageHtml, relatedLabsHtml } from "../../web/static/labs.js";

const affiliation = name => ({ name, url: "https://example.wisc.edu/", parents: [{ name: "Parent College" }] });

test("lists every affiliation as a link and names a shared college once", () => {
  const html = affiliationsHtml([affiliation("Radiology"), affiliation("Medical Physics")]);
  assert.equal(html.match(/<a href/g).length, 2);
  assert.equal(html.match(/Parent College/g).length, 1);
});

test("escapes lab text, drops non-web links and omits empty sections", () => {
  const html = labPageHtml({ id: "x", name: "<img src=x>", summary: "s", website_url: "javascript:alert(1)" });
  assert.ok(!html.includes("<img"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(!html.includes("Related courses"));
});

test("reports where a related course stands", () => {
  const prior = [{ code: "A 1", status: "completed" }, { code: "B 2", status: "in-progress" }, { code: "C 3", status: "completed", include: false }];
  assert.equal(courseStatus("A 1", prior), "Completed or credited");
  assert.equal(courseStatus("B 2", prior), "In progress");
  assert.equal(courseStatus("C 3", prior), "Not in your plan");
  assert.equal(courseStatus("D 4", prior, true), "In your plan");
});

test("hides related labs when there are none and links them when there are", () => {
  assert.equal(relatedLabsHtml([]), "");
  assert.equal(relatedLabsHtml(undefined), "");
  const html = relatedLabsHtml([{ id: "madability", name: "madAbility", department: "Computer Sciences", rationale: "why", relationship_type: "related topic", confidence: "curated" }]);
  assert.match(html, /href="\/labs\/madability"/);
  assert.match(html, /related topic/);
});
