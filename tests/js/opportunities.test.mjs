import { test } from "node:test";
import assert from "node:assert/strict";
import { areasToSearch, eventsHtml, forYourPlanHtml, joinListHtml, planConnections, routesHtml, savedHtml } from "../../web/static/opportunities.js";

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

const talk = { id: 9, title: 'AI "talk" <script>', starts_at: "2026-12-15T14:00:00-06:00", ends_at: null, all_day: false, location: "WID", url: "https://today.wisc.edu/events/view/9" };

test("event rows carry their data safely and show whether they are saved", () => {
  const html = eventsHtml({ status: "live", results: [talk] }, "ai", new Set(["9"]));
  assert.match(html, /aria-pressed="true">Saved</);
  assert.match(html, /data-saved-act="event-ics">Add to calendar</);
  assert.ok(!html.includes("<script>"));
  const attribute = html.match(/data-event="([^"]*)"/)[1].replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  assert.deepEqual(JSON.parse(attribute), { id: 9, title: talk.title, starts_at: talk.starts_at, ends_at: null, all_day: false, location: "WID", url: talk.url });
  assert.match(eventsHtml({ status: "live", results: [talk] }, "ai"), /aria-pressed="false">Save</);
});

test("the saved section lists labs and events, or says it is empty", () => {
  assert.match(savedHtml([]), /Nothing saved yet/);
  const html = savedHtml([
    { type: "event", id: "9", title: talk.title, starts_at: talk.starts_at, ends_at: null, all_day: false, location: "WID", url: talk.url },
    { type: "lab", id: "qiml", title: "Quantitative <b>Imaging</b>" },
  ]);
  assert.match(html, /href="\/labs\/qiml"/);
  assert.match(html, /data-saved-act="unsave" data-type="lab" data-id="qiml"/);
  assert.match(html, /data-saved-act="unsave" data-type="event" data-id="9"/);
  assert.match(html, /Add to calendar/);
  assert.ok(!html.includes("<b>Imaging") && !html.includes("<script>"));
  assert.ok(!html.includes("Nothing saved yet"));
});

test("an old join-page check is flagged, and events carry a cancellation warning", () => {
  const join = last_verified_at => ({ url: "https://a.wisc.edu/join", note: "Form.", last_verified_at });
  const now = new Date("2026-12-13T12:00:00Z");
  assert.ok(!joinListHtml([{ id: "a", name: "A", join: join("2026-12-08") }], now).includes("Not recently verified"));
  assert.match(joinListHtml([{ id: "a", name: "A", join: join("2026-06-01") }], now), /Not recently verified/);
  assert.match(eventsHtml({ status: "live", results: [] }, "ai"), /does not flag cancelled or moved events/);
});
