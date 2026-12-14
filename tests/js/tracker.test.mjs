import test from "node:test";
import assert from "node:assert/strict";
import { trackerRows, trackerHtml, trackerCsv } from "../../web/static/tracker.js";
import { customLabItem, setTrack, isValid, readSaved, writeSaved } from "../../web/static/saved.js";

const now = new Date("2026-12-20T18:00:00Z");
const day = d => new Date(`${d}T18:00:00Z`);
const lab = (id, title, status, when, note = "") => setTrack([{ type: "lab", id, title, savedAt: "2026-12-01T00:00:00Z" }], id, { status, note }, day(when))[0];
const catalog = [{ id: "qiml", field_name: "Health and medical imaging", website_url: "https://example.edu/q" }];

test("rows come from saved labs only, follow-ups first", () => {
  const saved = [
    lab("qiml", "Quantitative Imaging", "interested", "2026-12-19"),
    lab("a", "Alpha lab", "emailed", "2026-12-10"),
    { type: "event", id: "e1", title: "Talk", starts_at: "2026-12-25T10:00:00Z" },
    lab("b", "Beta lab", "meeting", "2026-12-18"),
  ];
  const rows = trackerRows(saved, catalog, now);
  assert.deepEqual(rows.map(r => r.id), ["a", "b", "qiml"]);
  assert.equal(rows[0].followUp, true);
  assert.equal(rows[0].days, 10);
  assert.equal(rows[2].field, "Health and medical imaging");
  assert.equal(rows[2].website, "https://example.edu/q");
});

test("the sheet has an editable status and note per row, and escapes names", () => {
  const rows = trackerRows([lab("a", "<b>Lab</b>", "emailed", "2026-12-10", 'said "maybe"')], [], now);
  const html = trackerHtml(rows);
  assert.ok(!html.includes("<b>Lab</b>"));
  assert.match(html, /data-saved-act="track-status" data-id="a"/);
  assert.match(html, /data-saved-act="track-note" data-id="a"[^>]*value="said &quot;maybe&quot;"/);
  assert.match(html, /role="status">Follow up/);
  assert.match(html, /data-tracker-act="csv"/);
});

test("filter by status and the empty states", () => {
  const rows = trackerRows([lab("a", "A", "emailed", "2026-12-10"), lab("b", "B", "joined", "2026-12-10")], [], now);
  const html = trackerHtml(rows, "joined");
  assert.match(html, /B/); assert.ok(!html.includes('data-id="a"'));
  assert.match(trackerHtml(rows, "declined"), /No labs have this status/);
  assert.match(trackerHtml([]), /No labs yet/);
  assert.match(trackerHtml([]), /data-tracker-act="csv" disabled/);
});

test("CSV quotes cells and neutralises spreadsheet formulas", () => {
  const rows = trackerRows([lab("a", '=HYPERLINK("http://x")', "emailed", "2026-12-10", "+1 call, \"soon\"\nok")], [], now);
  const csv = trackerCsv(rows);
  assert.ok(csv.startsWith("﻿Lab,Field,Status"));
  assert.ok(csv.includes(`"'=HYPERLINK(""http://x"")"`));
  assert.ok(csv.includes(`"'+1 call, ""soon""\nok"`));
  assert.ok(csv.includes(",yes,"));
  assert.ok(csv.endsWith("\r\n"));
});

test("a lab added by hand is valid, tracked and survives a save and load", () => {
  const item = customLabItem({ title: "  Prof. Chen's group  ", url: "https://chen.example.edu", status: "emailed" }, now);
  assert.equal(item.title, "Prof. Chen's group");
  assert.equal(item.track.status, "emailed");
  assert.ok(item.id.startsWith("custom-") && isValid(item));
  assert.equal(customLabItem({ title: "  " }, now), null);
  assert.equal(customLabItem({ title: "X", url: "javascript:alert(1)" }, now).url, undefined);
  assert.equal(isValid({ ...item, url: "http://insecure.example" }), false);
  assert.equal(isValid({ ...item, id: "qiml" }), false);
  const store = new Map();
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.ok(writeSaved(storage, [item]));
  assert.deepEqual(readSaved(storage), [item]);
  const [row] = trackerRows([item], [], now);
  assert.equal(row.custom, true);
  assert.ok(!trackerHtml([row]).includes("/labs/custom-"));
});
