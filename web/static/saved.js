// Saved labs and events. Plain functions with no DOM access, so they can be tested in Node.
// The list lives only in this browser (localStorage); there are no accounts.

export const SAVED_KEY = "badgerplan:saved";
const TYPES = ["lab", "event"];

const text = value => typeof value === "string" && value.trim() !== "";
const keyOf = item => `${item.type}:${item.id}`;
const https = url => typeof url === "string" && url.startsWith("https://");

// An event is stored as a snapshot, because the calendar API only lists upcoming events.
export function isValid(item) {
  if (!item || !TYPES.includes(item.type) || !text(item.id) || !text(item.title)) return false;
  if (item.type === "event") return text(item.starts_at) && !Number.isNaN(Date.parse(item.starts_at));
  return true;
}

export function labItem(lab, now = new Date()) {
  return { type: "lab", id: String(lab.id), title: lab.name, savedAt: now.toISOString() };
}

export function eventItem(event, now = new Date()) {
  return {
    type: "event", id: String(event.id), title: event.title, starts_at: event.starts_at,
    ends_at: event.ends_at || null, all_day: !!event.all_day, location: event.location || "",
    url: https(event.url) ? event.url : "", savedAt: now.toISOString(),
  };
}

export function readSaved(storage) {
  try {
    const list = JSON.parse(storage.getItem(SAVED_KEY) || "[]");
    return Array.isArray(list) ? dedupe(list.filter(isValid)) : [];
  } catch { return []; }
}

export function writeSaved(storage, list) {
  try { storage.setItem(SAVED_KEY, JSON.stringify(list)); return true; } catch { return false; }
}

function dedupe(list) {
  const seen = new Set();
  return list.filter(item => !seen.has(keyOf(item)) && seen.add(keyOf(item)));
}

export const isSaved = (list, type, id) => list.some(item => item.type === type && item.id === String(id));

// Save, or remove if already saved. `index` is where the removed item sat, for Undo.
export function toggleSaved(list, item) {
  const index = list.findIndex(x => keyOf(x) === keyOf(item));
  if (index >= 0) return { list: list.filter((_, i) => i !== index), saved: false, index };
  return { list: [...list, item], saved: true, index: list.length };
}

export function restoreSaved(list, item, index) {
  if (isSaved(list, item.type, item.id)) return list;
  const next = [...list];
  next.splice(Math.min(Math.max(index, 0), next.length), 0, item);
  return next;
}

// Items from an exported plan file: what is already here wins, and bad entries are dropped.
export function mergeSaved(current, incoming) {
  return dedupe([...current, ...(Array.isArray(incoming) ? incoming.filter(isValid) : [])]);
}

const madisonDay = date => date.toLocaleDateString("en-CA", { timeZone: "America/Chicago" });

// Events stay listed through the Madison day they end on, then drop out.
export function dropPastEvents(list, now = new Date()) {
  const today = madisonDay(now);
  return list.filter(item => item.type !== "event" || (item.ends_at || item.starts_at).slice(0, 10) >= today);
}
