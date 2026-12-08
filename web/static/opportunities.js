// Opportunities page markup. Plain functions with no DOM access, so they can be tested in Node.

const esc = (v = "") => String(v ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
const external = (url, label) => /^https?:\/\//.test(url || "") ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>` : "";

// Labs that publish a way in; the rest are counted, never guessed at.
export function joinListHtml(labs = []) {
  const open = labs.filter(lab => lab.join);
  const rest = labs.length - open.length;
  const rows = open.map(lab => `<div class="data-row lab-row"><span><strong><a href="/labs/${encodeURIComponent(lab.id)}" data-route>${esc(lab.name)}</a></strong><small>${esc(lab.join.note)} Checked ${esc(lab.join.last_verified_at)}.</small></span>${external(lab.join.url, "How to join ↗")}</div>`).join("");
  const others = rest ? `<p class="source-note">${rest} other lab${rest === 1 ? " has" : "s have"} no join page recorded here. <a href="/discover/labs" data-route>See all labs</a>.</p>` : "";
  return `<section class="d-section"><h2>Join a lab</h2>${rows}${others}</section>`;
}

export function routesHtml(routes = []) {
  if (!routes.length) return "";
  return `<section class="d-section"><h2>Other ways in</h2>${routes.map(r => `<div class="data-row lab-row"><span><strong>${esc(r.title)}</strong><small>${esc(r.summary)}</small></span>${external(r.url, "Open ↗")}</div>`).join("")}</section>`;
}

export function eventTime(event) {
  return new Date(event.starts_at).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", ...(event.all_day ? {} : { hour: "numeric", minute: "2-digit" }) });
}

export function eventsHtml(data, term) {
  const rows = (data?.results || []).map(e => `<div class="data-row lab-row"><span><strong>${external(e.url, e.title)}</strong><small>${esc(eventTime(e))}${e.location ? ` · ${esc(e.location)}` : ""}</small></span></div>`).join("");
  const note = !data || data.status === "unavailable" ? "Live events are unavailable right now."
    : data.status === "stale" ? "The calendar could not be reached, so this list may be out of date."
      : rows ? "" : "No upcoming events match.";
  return `<section class="d-section"><h2>Events matching “${esc(term)}”</h2>${rows}${note ? `<p class="source-note">${note}</p>` : ""}<p class="source-note">From ${external("https://today.wisc.edu/", "today.wisc.edu ↗")}</p></section>`;
}
