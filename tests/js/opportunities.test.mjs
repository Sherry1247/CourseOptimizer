import { test } from "node:test";
import assert from "node:assert/strict";
import { eventsHtml, joinListHtml, routesHtml } from "../../web/static/opportunities.js";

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
