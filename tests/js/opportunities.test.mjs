import { test } from "node:test";
import assert from "node:assert/strict";
import { areasToSearch, eventsHtml, forYourPlanHtml, joinListHtml, planConnections, routesHtml } from "../../web/static/opportunities.js";

test("lists only labs with a join page and counts the rest", () => {
  const join = { url: "https://a.wisc.edu/join", note: "Form.", last_verified_at: "2026-12-08" };
  const html = joinListHtml([{ id: "a", name: "A Lab", join }, { id: "b", name: "B Lab" }]);
  assert.match(html, /A Lab/);
  assert.ok(!html.includes("B Lab"));
  assert.match(html, /1 other lab has no join page/);
  assert.match(html, /Checked 2026-12-08/);
});

test("says so when events are missing instead of showing an empty block", () => {
  assert.match(eventsHtml({ status: "unavailable", results: [] }, "research"), /unavailable/);
  assert.match(eventsHtml({ status: "live", results: [] }, "research"), /No upcoming events/);
  const html = eventsHtml({ status: "stale", results: [{ title: "<b>", url: "https://today.wisc.edu/events/view/1", starts_at: "2026-12-10T12:00:00-06:00" }] }, "research");
  assert.match(html, /out of date/);
  assert.ok(!html.includes("<b>"));
  assert.equal(routesHtml([]), "");
});

const lab = (id, extra = {}) => ({ id, name: id, areas: ["Robotics"], courses: [], affiliations: [{ org_id: "cs", name: "Computer Sciences" }], ...extra });
const major = { name: "Computer Sciences, BS", department: "Computer Sciences" };

test("connects labs through the student's own courses and says why", () => {
  const labs = [lab("a", { courses: [{ code: "COMP SCI 570" }] }), lab("b"), lab("c", { affiliations: [] })];
  const found = planConnections(labs, new Map([["COMP SCI 570", "In progress"]]), [major, major]);
  assert.deepEqual(found.byCourse.map(r => r.lab.id), ["a"]);
  assert.match(found.byCourse[0].reasons[0], /COMP SCI 570, which you are taking/);
  assert.deepEqual(found.byDepartment.map(d => [d.count, d.orgId]), [[1, "cs"]]);
  assert.match(forYourPlanHtml(found, true), /1 more lab in Computer Sciences/);
  assert.deepEqual(areasToSearch(found.byCourse), ["Robotics"]);
});

test("invites a student with no data to start and admits when nothing matches", () => {
  const nothing = planConnections([lab("a", { affiliations: [] })], new Map(), [major]);
  assert.match(forYourPlanHtml(nothing, false), /Choose a major/);
  assert.match(forYourPlanHtml(nothing, true), /No lab recorded here/);
});
