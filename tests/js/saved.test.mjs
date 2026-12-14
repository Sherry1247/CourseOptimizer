import { test } from "node:test";
import assert from "node:assert/strict";
import { SAVED_KEY, dropPastEvents, eventItem, isSaved, labItem, mergeSaved, readSaved, restoreSaved, toggleSaved, writeSaved } from "../../web/static/saved.js";

const NOW = new Date("2026-12-13T23:00:00Z"); // Sunday afternoon in Madison
const memory = (initial = {}) => {
  const data = { ...initial };
  return { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; }, data };
};
const lab = { id: "qiml", name: "Quantitative Imaging Methods Lab" };
const talk = { id: 9, title: "AI talk", starts_at: "2026-12-15T14:00:00-06:00", ends_at: "2026-12-15T15:00:00-06:00", all_day: false, location: "WID", url: "https://today.wisc.edu/events/view/9" };

test("toggling saves once, then removes and remembers where the item was", () => {
  const first = toggleSaved([], labItem(lab, NOW));
  assert.equal(first.saved, true);
  const second = toggleSaved(first.list, eventItem(talk, NOW));
  assert.deepEqual(second.list.map(i => `${i.type}:${i.id}`), ["lab:qiml", "event:9"]);
  const removed = toggleSaved(second.list, labItem(lab, NOW));
  assert.equal(removed.saved, false);
  assert.equal(removed.index, 0);
  assert.equal(isSaved(removed.list, "lab", "qiml"), false);
});

test("Undo puts an item back in its old place, and never twice", () => {
  const list = toggleSaved(toggleSaved([], labItem(lab, NOW)).list, eventItem(talk, NOW)).list;
  const { list: without, index } = toggleSaved(list, labItem(lab, NOW));
  const back = restoreSaved(without, labItem(lab, NOW), index);
  assert.deepEqual(back.map(i => i.id), ["qiml", "9"]);
  assert.equal(restoreSaved(back, labItem(lab, NOW), 0).length, 2);
});

test("saved items survive a reload; broken storage gives an empty list", () => {
  const storage = memory();
  const list = toggleSaved([], eventItem(talk, NOW)).list;
  assert.equal(writeSaved(storage, list), true);
  assert.deepEqual(readSaved(storage), list);
  assert.deepEqual(readSaved(memory({ [SAVED_KEY]: "{not json" })), []);
  assert.deepEqual(readSaved(memory({ [SAVED_KEY]: JSON.stringify({ a: 1 }) })), []);
  assert.deepEqual(readSaved({ getItem() { throw new Error("blocked"); } }), []);
  assert.equal(writeSaved({ setItem() { throw new Error("full"); } }, list), false);
});

test("invalid and duplicate entries are dropped when reading or importing", () => {
  const good = labItem(lab, NOW);
  const junk = [null, 3, { type: "lab" }, { type: "bird", id: "x", title: "x" }, { type: "event", id: "1", title: "t", starts_at: "soon" }];
  assert.deepEqual(readSaved(memory({ [SAVED_KEY]: JSON.stringify([good, good, ...junk]) })), [good]);
  const current = [{ ...good, title: "kept" }];
  assert.deepEqual(mergeSaved(current, [good, eventItem(talk, NOW), ...junk]).map(i => i.title), ["kept", "AI talk"]);
  assert.deepEqual(mergeSaved(current, "nope"), current);
});

test("an event keeps only an https link", () => {
  assert.equal(eventItem({ ...talk, url: "javascript:alert(1)" }, NOW).url, "");
  assert.equal(eventItem(talk, NOW).url, "https://today.wisc.edu/events/view/9");
});

test("past events drop out the day after they end; labs never do", () => {
  const list = [labItem(lab, NOW), eventItem(talk, NOW), eventItem({ ...talk, id: 10, starts_at: "2026-12-12T10:00:00-06:00", ends_at: "2026-12-12T11:00:00-06:00" }, NOW),
    eventItem({ ...talk, id: 11, starts_at: "2026-12-13T09:00:00-06:00", ends_at: null }, NOW)];
  assert.deepEqual(dropPastEvents(list, NOW).map(i => i.id), ["qiml", "9", "11"]);
  assert.deepEqual(dropPastEvents(list, new Date("2026-12-30T18:00:00Z")).map(i => i.id), ["qiml"]);
});

// ---- lab outreach tracking
import { TRACK_STATUSES, followUpDue, daysSinceUpdate, setTrack, trackLabel, trackStatus } from "../../web/static/saved.js";

const day = (iso) => new Date(`${iso}T18:00:00Z`);
const row = (id = "madpl") => ({ type: "lab", id, title: id, savedAt: "2026-12-01T00:00:00.000Z" });

test("a saved lab with no status counts as interested", () => {
  assert.equal(trackStatus(row()), "interested");
  assert.equal(trackLabel(row()), "Interested");
  assert.equal(followUpDue(row(), day("2026-12-30")), false);
  assert.equal(daysSinceUpdate(row(), day("2026-12-30")), null);
  assert.deepEqual(TRACK_STATUSES.map(s => s.id), ["interested", "emailed", "followed-up", "meeting", "joined", "declined"]);
});

test("setting a status stamps today's Madison day; a note alone keeps the date", () => {
  let list = setTrack([row(), row("other")], "madpl", { status: "emailed" }, day("2026-12-01"));
  assert.deepEqual(list[0].track, { status: "emailed", updated: "2026-12-01", note: "" });
  assert.equal(list[1].track, undefined);
  list = setTrack(list, "madpl", { note: "Wrote to Prof. Smith" }, day("2026-12-05"));
  assert.deepEqual(list[0].track, { status: "emailed", updated: "2026-12-01", note: "Wrote to Prof. Smith" });
  list = setTrack(list, "madpl", { status: "emailed" }, day("2026-12-06"));
  assert.equal(list[0].track.updated, "2026-12-01", "choosing the same status again changes nothing");
  list = setTrack(list, "madpl", { status: "followed-up" }, day("2026-12-08"));
  assert.deepEqual(list[0].track, { status: "followed-up", updated: "2026-12-08", note: "Wrote to Prof. Smith" });
});

test("a late-evening change counts as that Madison day, not the UTC day", () => {
  const lateTuesday = new Date("2026-12-09T05:30:00Z"); // 11:30pm Tuesday 8 December in Madison
  assert.equal(setTrack([row()], "madpl", { status: "emailed" }, lateTuesday)[0].track.updated, "2026-12-08");
});

test("an unknown status or a missing lab changes nothing, and notes are capped", () => {
  const list = [row()];
  assert.deepEqual(setTrack(list, "madpl", { status: "ghosted" }, day("2026-12-01")), list);
  assert.deepEqual(setTrack(list, "nope", { status: "emailed" }, day("2026-12-01")), list);
  assert.equal(setTrack(list, "madpl", { note: "x".repeat(900) }, day("2026-12-01"))[0].track.note.length, 300);
});

test("only an email that has waited a week is due for a follow-up", () => {
  const emailed = setTrack([row()], "madpl", { status: "emailed" }, day("2026-12-01"))[0];
  assert.equal(followUpDue(emailed, day("2026-12-07")), false);
  assert.equal(followUpDue(emailed, day("2026-12-08")), true);
  assert.equal(daysSinceUpdate(emailed, day("2026-12-10")), 9);
  const followed = setTrack([emailed], "madpl", { status: "followed-up" }, day("2026-12-09"))[0];
  assert.equal(followUpDue(followed, day("2026-12-30")), false);
  assert.equal(followUpDue({ type: "event", id: "1", title: "t", track: { status: "emailed", updated: "2026-01-01", note: "" } }, day("2026-12-30")), false);
});

test("stored statuses are checked and bad ones drop the entry", () => {
  const ok = { ...row(), track: { status: "meeting", updated: "2026-12-02", note: "Friday 2pm" } };
  const storage = { getItem: () => JSON.stringify([ok, { ...row("b"), track: { status: "nope", updated: "2026-12-02", note: "" } }, { ...row("c"), track: { status: "emailed", updated: "yesterday", note: "" } }, { ...row("d"), track: { status: "emailed", updated: "2026-12-02", note: "x".repeat(301) } }]) };
  assert.deepEqual(readSaved(storage).map(i => i.id), ["madpl"]);
});

test("importing a plan keeps what is here, but gives a status to a lab that has none", () => {
  const mine = [row("a"), { ...row("b"), track: { status: "joined", updated: "2026-12-03", note: "mine" } }];
  const theirs = [{ ...row("a"), track: { status: "emailed", updated: "2026-12-01", note: "from file" } }, { ...row("b"), track: { status: "declined", updated: "2026-12-09", note: "file" } }, row("c")];
  const merged = mergeSaved(mine, theirs);
  assert.deepEqual(merged.map(i => i.id), ["a", "b", "c"]);
  assert.equal(merged[0].track.note, "from file");
  assert.equal(merged[1].track.status, "joined");
});
