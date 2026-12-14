import { test } from "node:test";
import assert from "node:assert/strict";
import { affiliationsHtml, courseStatus, isStale, labFilterOptions, labListHtml, labPageHtml, relatedLabsHtml } from "../../web/static/labs.js";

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

test("offers a join link only when the lab has one", () => {
  const lab = { id: "x", name: "X", summary: "s" };
  assert.ok(!labPageHtml(lab).includes("How to join"));
  assert.match(labPageHtml({ ...lab, join: { url: "https://x.wisc.edu/join", note: "Form" } }), /x\.wisc\.edu\/join[^>]*>How to join/);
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

test("offers each unit, college and field once and groups labs under their field", () => {
  const lab = (id, field, ...names) => ({ id, name: id, field, field_name: field === "cs" ? "Computer science" : "Physics", areas: ["Imaging"], affiliations: names.map(n => ({ org_id: n, name: n, parents: [{ id: "med", name: "Medicine" }] })) });
  const rows = [lab("one", "cs", "Radiology", "Medical Physics"), lab("two", "cs", "Radiology"), lab("three", "ph", "Radiology")];
  assert.deepEqual(labFilterOptions(rows).orgs.map(o => o.name), ["Medical Physics", "Medicine", "Radiology"]);
  assert.deepEqual(labFilterOptions(rows).areas, ["Imaging"]);
  assert.deepEqual(labFilterOptions(rows).fields, [{ id: "cs", name: "Computer science" }, { id: "ph", name: "Physics" }]);
  const html = labListHtml(rows);
  assert.equal(html.match(/<h2>Computer science <span class="subtle">· 2<\/span><\/h2>/g).length, 1);
  assert.equal(html.match(/<h2>Physics <span class="subtle">· 1<\/span><\/h2>/g).length, 1);
  assert.equal(html.match(/href="\/labs\//g).length, 3);
  assert.match(labListHtml([{ id: "x", name: "x", areas: [], affiliations: [] }]), /<h2>Other /);
  assert.match(labListHtml([]), /No matching labs/);
});

test("the lab page offers Save and reflects whether the lab is saved", () => {
  const lab = { id: "qiml", name: "Imaging <Lab>", summary: "s" };
  assert.match(labPageHtml(lab), /data-saved-act="save-lab" data-lab-id="qiml" data-lab-name="Imaging &lt;Lab&gt;" aria-pressed="false">Save</);
  assert.match(labPageHtml(lab, [], true), /aria-pressed="true">Saved</);
});

test("a course–lab link shows why it exists, where it comes from, and a related topic is not a prerequisite", () => {
  const html = relatedLabsHtml([{ id: "madability", name: "madAbility", department: "CS", relationship_type: "related topic", confidence: "curated", rationale: "Covers HCI methods <b>used</b> here.", source_url: "https://madability.cs.wisc.edu/" }]);
  assert.match(html, /Covers HCI methods &lt;b&gt;used&lt;\/b&gt; here\./);
  assert.match(html, /href="https:\/\/madability\.cs\.wisc\.edu\/"[^>]*>Source ↗/);
  assert.match(html, /related topic/);
  assert.ok(!html.includes("<b>used"));
  const page = labPageHtml({ id: "x", name: "X", summary: "s", source_url: "https://x.wisc.edu/", last_verified_at: "2026-12-08" },
    [{ code: "COMP SCI 570", title: "HCI", relationship_type: "related topic", confidence: "curated", rationale: "HCI methods.", status: "Not in your plan" }]);
  assert.match(page, /HCI methods\./);
  assert.match(page, /A related topic is not a lab prerequisite/);
});

test("a lab page says when its check date is old, missing or fine", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const page = date => labPageHtml({ id: "x", name: "X", summary: "s", last_verified_at: date }, [], false, now);
  assert.ok(!page("2026-12-08").includes("Not recently verified"));
  assert.match(page("2026-08-01"), /Not recently verified/);
  assert.match(page(undefined), /date unknown\. Not recently verified/);
  assert.equal(isStale("2026-09-15", now), false); // 89.5 days
  assert.equal(isStale("2026-09-13", now), true);  // 91.5 days
  assert.equal(isStale("garbage", now), true);
});
