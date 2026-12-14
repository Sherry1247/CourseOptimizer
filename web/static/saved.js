// Saved labs and events. Plain functions with no DOM access, so they can be tested in Node.
// The list lives only in this browser (localStorage); there are no accounts.

export const SAVED_KEY = "badgerplan:saved";
const TYPES = ["lab", "event"];

// Where a student is with a lab they want to join, in the order it usually happens.
export const TRACK_STATUSES = [
  { id: "interested", label: "Interested" },
  { id: "emailed", label: "Emailed" },
  { id: "followed-up", label: "Followed up" },
  { id: "meeting", label: "Meeting set" },
  { id: "joined", label: "Joined" },
  { id: "declined", label: "Declined" },
];
export const FOLLOW_UP_DAYS = 7; // the finding-a-lab guide suggests waiting about a week
export const NOTE_MAX = 300;
const statusIds = TRACK_STATUSES.map(s => s.id);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const text = value => typeof value === "string" && value.trim() !== "";
const keyOf = item => `${item.type}:${item.id}`;
const https = url => typeof url === "string" && url.startsWith("https://");

// An event is stored as a snapshot, because the calendar API only lists upcoming events.
export function isValid(item) {
  if (!item || !TYPES.includes(item.type) || !text(item.id) || !text(item.title)) return false;
  if (item.type === "event") return text(item.starts_at) && !Number.isNaN(Date.parse(item.starts_at));
  if (item.url !== undefined && !(https(item.url) && item.url.length <= 300)) return false;
  if (item.custom && !item.id.startsWith("custom-")) return false;
  return item.track === undefined || validTrack(item.track);
}

// track: { status, updated: "YYYY-MM-DD" (Madison day the status last changed), note }
function validTrack(t) {
  return !!t && typeof t === "object" && statusIds.includes(t.status) && DAY.test(t.updated || "")
    && !Number.isNaN(Date.parse(t.updated)) && typeof (t.note ?? "") === "string" && (t.note ?? "").length <= NOTE_MAX;
}

export function labItem(lab, now = new Date()) {
  return { type: "lab", id: String(lab.id), title: lab.name, savedAt: now.toISOString() };
}

// A lab that is not in the catalog, such as a professor's own group. It gets a status like any other.
export function customLabItem({ title, url = "", status = "interested" }, now = new Date()) {
  const name = String(title || "").trim().slice(0, 120);
  if (!name) return null;
  const item = { type: "lab", id: `custom-${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: name, custom: true, savedAt: now.toISOString() };
  if (https(String(url || "").trim())) item.url = String(url).trim().slice(0, 300);
  return setTrack([item], item.id, { status }, now)[0];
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
// A lab that is here without a status takes the status from the file.
export function mergeSaved(current, incoming) {
  const valid = Array.isArray(incoming) ? incoming.filter(isValid) : [];
  const withTrack = current.map(item => {
    const same = valid.find(x => keyOf(x) === keyOf(item));
    return item.type === "lab" && !item.track && same?.track ? { ...item, track: same.track } : item;
  });
  return dedupe([...withTrack, ...valid]);
}

const effectiveStatus = item => item.track?.status || "interested";
export const trackStatus = effectiveStatus;
export const trackLabel = item => TRACK_STATUSES.find(s => s.id === effectiveStatus(item)).label;

// Change a saved lab's status and/or note. A new status stamps today's Madison day; a note alone does not.
export function setTrack(list, id, change, now = new Date()) {
  return list.map(item => {
    if (item.type !== "lab" || item.id !== String(id)) return item;
    const status = change.status ?? effectiveStatus(item);
    if (!statusIds.includes(status)) return item;
    const changed = change.status !== undefined && change.status !== effectiveStatus(item);
    const note = String(change.note ?? item.track?.note ?? "").slice(0, NOTE_MAX);
    return { ...item, track: { status, updated: changed || !item.track ? madisonDay(now) : item.track.updated, note } };
  });
}

// Days since the status last changed, or null for a lab with no status yet.
export function daysSinceUpdate(item, now = new Date()) {
  if (!item.track) return null;
  return Math.round((Date.parse(madisonDay(now)) - Date.parse(item.track.updated)) / 864e5);
}

// An email with no follow-up or answer for a week or more.
export const followUpDue = (item, now = new Date()) =>
  item.type === "lab" && item.track?.status === "emailed" && daysSinceUpdate(item, now) >= FOLLOW_UP_DAYS;

const madisonDay = date => date.toLocaleDateString("en-CA", { timeZone: "America/Chicago" });

// Events stay listed through the Madison day they end on, then drop out.
export function dropPastEvents(list, now = new Date()) {
  const today = madisonDay(now);
  return list.filter(item => item.type !== "event" || (item.ends_at || item.starts_at).slice(0, 10) >= today);
}
