import { test } from "node:test";
import assert from "node:assert/strict";
import { eventIcs } from "../../web/static/schedule.js";

const NOW = new Date("2026-12-13T23:00:00Z");
const lines = text => text.split("\r\n");

test("a timed event is written in UTC and ends where the calendar says", () => {
  const ics = eventIcs({ id: 7, title: "AI Seminar", starts_at: "2026-12-09T14:00:00-06:00", ends_at: "2026-12-09T15:30:00-06:00", all_day: false, location: "Discovery Building", url: "https://today.wisc.edu/events/view/7" }, NOW);
  const l = lines(ics);
  assert.ok(l.includes("DTSTART:20261209T200000Z"));
  assert.ok(l.includes("DTEND:20261209T213000Z"));
  assert.ok(l.includes("UID:bp-event-7@badgerplan"));
  assert.ok(l.includes("DTSTAMP:20261213T230000Z"));
  assert.ok(l.includes("LOCATION:Discovery Building"));
  assert.ok(l.includes("URL:https://today.wisc.edu/events/view/7"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
});

test("summer time offsets convert correctly", () => {
  const l = lines(eventIcs({ id: 1, title: "x", starts_at: "2027-06-10T09:00:00-05:00", all_day: false }, NOW));
  assert.ok(l.includes("DTSTART:20270610T140000Z"));
});

test("an event with no published end lasts one hour", () => {
  const l = lines(eventIcs({ id: 2, title: "Talk", starts_at: "2026-12-09T14:00:00-06:00", ends_at: null, all_day: false }, NOW));
  assert.ok(l.includes("DTEND:20261209T210000Z"));
  const backwards = lines(eventIcs({ id: 2, title: "Talk", starts_at: "2026-12-09T14:00:00-06:00", ends_at: "2026-12-09T13:00:00-06:00", all_day: false }, NOW));
  assert.ok(backwards.includes("DTEND:20261209T210000Z"));
});

test("an all-day event covers its Madison dates, with an exclusive end", () => {
  const one = lines(eventIcs({ id: 3, title: "Fair", starts_at: "2026-12-31T00:00:00-06:00", ends_at: null, all_day: true }, NOW));
  assert.ok(one.includes("DTSTART;VALUE=DATE:20261231") && one.includes("DTEND;VALUE=DATE:20270101"));
  const span = lines(eventIcs({ id: 4, title: "Week", starts_at: "2026-12-14T00:00:00-06:00", ends_at: "2026-12-16T00:00:00-06:00", all_day: true }, NOW));
  assert.ok(span.includes("DTSTART;VALUE=DATE:20261214") && span.includes("DTEND;VALUE=DATE:20261217"));
});

test("commas, semicolons and line breaks in text are escaped", () => {
  const ics = eventIcs({ id: 5, title: "Data, AI; and\nmore", starts_at: "2026-12-09T14:00:00-06:00", all_day: false, location: "Room 1, Hall A" }, NOW);
  assert.ok(ics.includes("SUMMARY:Data\\, AI\\; and\\nmore\r\n"));
  assert.ok(ics.includes("LOCATION:Room 1\\, Hall A\r\n"));
});

test("long and non-ASCII lines are folded to 75 octets without splitting a character", () => {
  const title = "研究讨论会 ".repeat(20) + "Machine learning for accessibility and health";
  const ics = eventIcs({ id: 6, title, starts_at: "2026-12-09T14:00:00-06:00", all_day: false }, NOW);
  const raw = ics.split("\r\n");
  assert.ok(raw.every(line => new TextEncoder().encode(line).length <= 75));
  assert.ok(raw.some(line => line.startsWith(" ")));
  const unfolded = ics.replace(/\r\n /g, "");
  assert.ok(unfolded.includes(`SUMMARY:${title}`));
});
