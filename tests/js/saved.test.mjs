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
