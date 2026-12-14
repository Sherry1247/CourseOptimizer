// The application tracker: one row per saved lab, shown as a sheet that can be edited in place and exported.
// Plain functions with no DOM access, so they can be tested in Node.
import { TRACK_STATUSES, NOTE_MAX, trackStatus, trackLabel, daysSinceUpdate, followUpDue } from "./saved.js?v=20261214-sheet";

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const https = url => typeof url === "string" && url.startsWith("https://");

const order = id => TRACK_STATUSES.findIndex(s => s.id === id);

// labs: the catalog rows from /api/labs, used to fill in field and website for labs that come from it.
export function trackerRows(saved = [], labs = [], now = new Date()) {
  const catalog = new Map(labs.map(lab => [lab.id, lab]));
  return saved.filter(item => item.type === "lab").map(item => {
    const lab = catalog.get(item.id);
    return {
      id: item.id, title: item.title, custom: !!item.custom,
      field: item.custom ? "" : (lab?.field_name || ""),
      website: https(item.url) ? item.url : (lab?.website_url || ""),
      status: trackStatus(item), statusLabel: trackLabel(item),
      updated: item.track?.updated || "", days: daysSinceUpdate(item, now),
      followUp: followUpDue(item, now), note: item.track?.note || "",
      listed: !!lab || !!item.custom,
    };
  }).sort((a, b) => (b.followUp - a.followUp) || (order(b.status) - order(a.status)) || a.title.localeCompare(b.title));
}

const filterRows = (rows, status) => status ? rows.filter(r => r.status === status) : rows;

function rowHtml(r) {
  const options = TRACK_STATUSES.map(s => `<option value="${s.id}"${s.id === r.status ? " selected" : ""}>${esc(s.label)}</option>`).join("");
  const name = r.custom ? esc(r.title) : `<a href="/labs/${encodeURIComponent(r.id)}" data-route>${esc(r.title)}</a>`;
  const site = r.website ? `<a href="${esc(r.website)}" target="_blank" rel="noopener">Site ↗</a>` : "";
  const due = r.followUp ? ` <span class="badge" role="status">Follow up</span>` : "";
  const when = r.updated ? `${esc(r.updated)}${r.days != null ? ` <small>(${r.days}d)</small>` : ""}` : "";
  return `<tr><th scope="row">${name}${due}${r.listed ? "" : ` <small>(no longer in the lab list)</small>`}</th><td>${esc(r.field) || "—"}</td>`
    + `<td><select data-saved-act="track-status" data-id="${esc(r.id)}" aria-label="Status of ${esc(r.title)}">${options}</select></td>`
    + `<td>${when || "—"}</td>`
    + `<td><input type="text" data-saved-act="track-note" data-id="${esc(r.id)}" maxlength="${NOTE_MAX}" value="${esc(r.note)}" aria-label="Note for ${esc(r.title)}" placeholder="Who you wrote to, what they said"></td>`
    + `<td>${site}</td>`
    + `<td><button class="btn small" type="button" data-saved-act="unsave" data-type="lab" data-id="${esc(r.id)}" aria-label="Remove ${esc(r.title)} from the tracker">Remove</button></td></tr>`;
}

export function trackerHtml(rows = [], status = "") {
  const shown = filterRows(rows, status);
  const counts = TRACK_STATUSES.map(s => `${esc(s.label)} ${rows.filter(r => r.status === s.id).length}`).join(" · ");
  const filter = `<label>Show<select id="trackerFilter" aria-label="Filter by status"><option value="">All (${rows.length})</option>${TRACK_STATUSES.map(s => `<option value="${s.id}"${s.id === status ? " selected" : ""}>${esc(s.label)}</option>`).join("")}</select></label>`;
  const table = shown.length
    ? `<div class="sheet-wrap"><table class="sheet"><caption class="sr-only">Lab application tracker</caption><thead><tr><th scope="col">Lab</th><th scope="col">Field</th><th scope="col">Status</th><th scope="col">Updated</th><th scope="col">Note</th><th scope="col">Link</th><th scope="col"><span class="sr-only">Remove</span></th></tr></thead><tbody>${shown.map(rowHtml).join("")}</tbody></table></div>`
    : `<p class="subtle">${rows.length ? "No labs have this status." : "No labs yet. Save a lab from its page and it appears here, or add one below."}</p>`;
  const add = `<form id="trackerAdd" class="sheet-add"><label>Lab or group<input name="title" required maxlength="120" placeholder="Name"></label><label>Website (optional)<input name="url" type="url" maxlength="300" placeholder="https://"></label><label>Status<select name="status">${TRACK_STATUSES.map(s => `<option value="${s.id}">${esc(s.label)}</option>`).join("")}</select></label><button class="btn" type="submit">Add</button></form>`;
  return `<a href="/opportunities" data-route>← Opportunities</a><div class="plan-head"><div><h1>Application tracker</h1><p class="subtle">Every lab you save appears here. Change a status or note and it is saved at once, and other open tabs update. ${counts}.</p></div></div>`
    + `<div class="sheet-tools">${filter}<button class="btn" type="button" data-tracker-act="csv"${rows.length ? "" : " disabled"}>Download CSV</button></div>${table}`
    + `<section class="d-section"><h2>Add a lab that is not on the list</h2><p class="subtle">For a professor's own site or a group found elsewhere.</p>${add}</section>`
    + `<p class="source-note">Stored only in this browser and included when you export your plan. The CSV opens in Excel or Google Sheets. Emails with no reply after a week are marked Follow up.</p>`;
}

// A spreadsheet that opens a cell starting with = + - or @ as a formula can be made to run one, so those cells get a leading apostrophe.
const cell = value => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function trackerCsv(rows = []) {
  const head = ["Lab", "Field", "Status", "Last status change", "Days since change", "Follow up due", "Note", "Website"];
  const lines = rows.map(r => [r.title, r.field, r.statusLabel, r.updated, r.days ?? "", r.followUp ? "yes" : "", r.note, r.website].map(cell).join(","));
  return "﻿" + [head.map(cell).join(","), ...lines].join("\r\n") + "\r\n";
}
