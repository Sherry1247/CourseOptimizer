import { test } from "node:test";
import assert from "node:assert/strict";
import { affiliationsHtml, courseStatus, labFilterOptions, labListHtml, labPageHtml, relatedLabsHtml } from "../../web/static/labs.js";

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

test("offers each unit and college once and groups labs under their college", () => {
  const lab = (id, ...names) => ({ id, name: id, areas: ["Imaging"], affiliations: names.map(n => ({ org_id: n, name: n, parents: [{ id: "med", name: "Medicine" }] })) });
  const rows = [lab("one", "Radiology", "Medical Physics"), lab("two", "Radiology")];
  assert.deepEqual(labFilterOptions(rows).orgs.map(o => o.name), ["Medical Physics", "Medicine", "Radiology"]);
  assert.deepEqual(labFilterOptions(rows).areas, ["Imaging"]);
  const html = labListHtml(rows);
  assert.equal(html.match(/<h2>Medicine<\/h2>/g).length, 1);
  assert.equal(html.match(/href="\/labs\//g).length, 2);
  assert.match(labListHtml([]), /No matching labs/);
});

test("the lab page offers Save and reflects whether the lab is saved", () => {
  const lab = { id: "qiml", name: "Imaging <Lab>", summary: "s" };
  assert.match(labPageHtml(lab), /data-saved-act="save-lab" data-lab-id="qiml" data-lab-name="Imaging &lt;Lab&gt;" aria-pressed="false">Save</);
  assert.match(labPageHtml(lab, [], true), /aria-pressed="true">Saved</);
});
