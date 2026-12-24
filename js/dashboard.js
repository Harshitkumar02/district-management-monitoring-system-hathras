import { api } from "./api.js";
import { areas, day } from "./seed-data.js";
import {
  $,
  $$,
  esc,
  icon,
  heading,
  pill,
  tone,
  options,
  fmtDate,
  empty,
  bindButtons,
  busy,
} from "./ui.js";
import { openWork } from "./works.js";
function metrics(s) {
  const data = [
    ["block", "Blocks reporting", s.blocks + "/7", "Rural development blocks", "teal"],
    ["city", "ULBs reporting", s.ulbs + "/9", "Urban local bodies", "teal"],
    [
      "clock",
      "On-time updates",
      s.rate == null ? "—" : s.rate + "%",
      s.onTime + " of " + s.due + " updates",
      tone(s.rate),
    ],
    [
      "queue",
      "Pending ATRs",
      s.pending,
      s.overdue.length + " overdue",
      s.overdue.length ? "red" : "green",
    ],
    [
      "attendance",
      "Today’s attendance",
      s.attendance + "/" + s.scheduled,
      "On time · " + s.checkedIn + " checked in",
      "teal",
    ],
    ["complaints", "Open complaints", s.complaints, s.inquiry + " awaiting review", "amber"],
  ];
  return `<div class="metrics">${data.map(([i, label, value, n, t]) => `<article class="metric"><div class="metricicon ${t}">${icon(i)}</div><p>${label}</p><strong>${esc(value)}</strong><small>${esc(n)}</small></article>`).join("")}</div>`;
}
function rankRows(rows) {
  return `<div class="ranktable" role="table" aria-label="Department performance ranking"><div class="rankrow ranklabels" role="row"><span role="columnheader">Rank</span><span role="columnheader">Department</span><span role="columnheader">On time</span></div>${rows.map((r, i) => `<div class="rankrow" role="row"><span class="ranknum" role="cell">${String(i + 1).padStart(2, "0")}</span><span role="cell">${esc(r.department)}<small>${r.on} of ${r.total} updates</small></span><span role="cell">${pill(r.rate == null ? "No data" : r.rate + "%", tone(r.rate))}</span></div>`).join("")}</div>`;
}
export async function dashboard(root, ctx) {
  const [s, r, pins] = await Promise.all([
    api.getDashboardSummary(),
    api.rankings(),
    api.pins(),
  ]);
  if (!ctx.alive()) return;
  root.innerHTML =
    heading(
      "District Magistrate’s office",
      "Command dashboard",
      "District reporting, pending directions and field activity at a glance.",
      `<span class="datechip">${icon("attendance")}${fmtDate(day())} · IST</span>`,
    ) +
    metrics(s) +
    `<div class="split"><section class="panel"><div class="panelhead"><div><h2>Department performance</h2><p>On-time updates over the last seven days</p></div><select id="area" aria-label="Filter rankings by area">${options([["", "All areas"], ...areas])}</select></div><div id="ranks">${rankRows(r)}</div><div class="legend"><span><i class="green"></i> ≥90%</span><span><i class="amber"></i> 75–89%</span><span><i class="red"></i> &lt;75%</span></div></section><section class="panel"><div class="panelhead"><div><h2>Overdue ATR alerts</h2><p>Actions requiring district follow-up</p></div>${pill(s.overdue.length + " overdue", "red")}</div><div class="alerts">${s.overdue.map((w) => `<button data-id="${esc(w.id)}"><span class="alerticon">${icon("clock")}</span><span class="alertbody"><small>${esc(w.id)} · ${esc(w.area)}</small><strong>${esc(w.title)}</strong></span><span class="late">${Math.round((Date.parse(day()) - Date.parse(w.deadline)) / 86400000)}d late</span>${icon("chevron")}</button>`).join("") || empty("All assigned actions are within their deadlines.")}</div><a class="panelaction" href="#works">Open works register ${icon("arrow")}</a></section></div>
 <section class="panel mapcard"><div class="panelhead"><div><h2>GIS site map</h2><p>Hathras district · Illustrative site coordinates</p></div><span class="datechip">${icon("pin")}${pins.length} sites</span></div><div id="gis" aria-label="Interactive district site map"></div><div class="mapfoot"><div class="legend"><span><i class="red"></i>Overdue</span><span><i class="teal"></i>Active</span><span><i class="green"></i>Closed</span></div><label class="sr" for="map-select">Open a work site</label><select id="map-select">${options([["", "Open a site…"], ...pins.map((p) => [p.id, p.id + " · " + p.title])])}</select></div><p class="mapstatus" hidden></p></section>`;
  bindButtons($(".alerts", root), (id) => openWork(id, ctx));
  $("#area", root).onchange = async (e) => {
    const value = e.target.value,
      rows = await api.rankings(value);
    if ($("#area", root)?.value === value) $("#ranks", root).innerHTML = rankRows(rows);
  };
  $("#map-select", root).onchange = (e) => {
    if (e.target.value) openWork(e.target.value, ctx);
    e.target.value = "";
  };
  if (!window.L) return;
  const map = L.map($("#gis", root), { scrollWheelZoom: false });
  ctx.onCleanup(() => map.remove());
  const layer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map);
  layer.on("tileerror", () => {
    const msg = $(".mapstatus", root);
    if (msg) {
      msg.hidden = false;
      msg.textContent =
        "Some base tiles are unavailable. Site pins and the site selector remain available.";
    }
  });
  const coords = [];
  pins.forEach((p) => {
    coords.push([p.lat, p.lng]);
    const color = p.overdue ? "red" : p.stage === "Closed" ? "green" : "teal";
    const marker = L.marker([p.lat, p.lng], {
      title: p.id + " · " + p.title,
      icon: L.divIcon({
        className: "sitepin " + color,
        html: "<span></span>",
        iconSize: [19, 19],
        iconAnchor: [9, 9],
      }),
    }).addTo(map);
    marker.bindTooltip(esc(p.id));
    marker.on("click", () => openWork(p.id, ctx));
  });
  if (coords.length) map.fitBounds(coords, { padding: [30, 30], maxZoom: 13 });
  else map.setView([27.6, 78.06], 10);
}
export async function brief(root) {
  const [s, r] = await Promise.all([api.getDashboardSummary(), api.rankings()]);
  root.innerHTML =
    heading(
      "Project management unit",
      "District review brief",
      "Seven-day reporting position for the district review meeting.",
      '<button type="button" class="secondary" id="printbrief">Print brief</button>',
    ) +
    metrics(s) +
    `<section class="panel"><div class="panelhead"><div><h2>Exceptions for review</h2><p>${fmtDate(day())} · District-wide</p></div></div><div class="padded"><p>${s.overdue.length} of ${s.pending} open actions are past deadline. ${s.inquiry} complaints await review.</p>${s.overdue.map((w) => `<p><b>${esc(w.id)}</b> · ${esc(w.title)} · Due ${fmtDate(w.deadline)}</p>`).join("")}</div></section><section class="panel"><div class="panelhead"><h2>Department timeliness</h2></div>${rankRows(r)}</section>`;
  $("#printbrief", root).onclick = (e) =>
    busy(e.currentTarget, async () => {
      await api.recordPrint("DISTRICT-BRIEF");
      window.print();
    });
}
