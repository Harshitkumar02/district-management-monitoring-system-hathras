import { api } from "./api.js";
import {
  $,
  esc,
  icon,
  heading,
  pill,
  select,
  areaInput,
  photo,
  fmtDate,
  fmtTime,
  onSubmit,
  notice,
  busy,
  filePhoto,
  capturePosition,
  empty,
} from "./ui.js";
export async function inspectionsView(root, ctx) {
  const [works, setting] = await Promise.all([api.works(), api.fieldMode()]);
  if (!ctx.alive()) return;
  root.innerHTML =
    heading(
      "Field operations",
      "Site inspections",
      "Capture the work reference, location and photographic evidence.",
    ) +
    `<section class="panel"><div class="panelhead"><div><h2>Inspection report</h2><p>Site evidence stays linked to its work ID.</p></div><label class="toggle"><input id="offline" type="checkbox"> Offline Mode</label></div><form class="padded" id="inspection"><div class="formgrid">${select(
      "Work ID",
      "work",
      works.map((w) => [w.id, w.id + " · " + w.title]),
    )}${select("Observed work status", "status", ["In progress", "Pending", "Complete"])}</div><div class="locationbox"><h3>${icon("pin")} Inspection location</h3><div class="buttons"><button class="secondary" type="button" id="readgps">Capture device GPS</button><button type="button" class="textbtn" id="simgps">Use demo site</button></div><p id="coordinates">Location pending</p></div>${select(
      "Location matches work ID",
      "matches",
      [
        ["", "Select an observation"],
        ["yes", "Yes, location matches"],
        ["no", "No, location differs"],
      ],
    )}${areaInput("Site observations", "notes")}<label>Geotagged photos · 1 to 5<input id="photos" type="file" multiple accept="image/jpeg,image/png,image/webp"></label><button type="button" class="textbtn" id="sample">Use sample site photo</button><div id="photolist" class="photos"></div><button class="primary" id="send">Submit inspection ${icon("arrow")}</button></form></section><section class="panel"><div class="panelhead"><h2>Drafts &amp; receipts</h2><button type="button" class="secondary" id="sync">Sync drafts</button></div><div id="receipts" class="padded"></div></section>`;
  let point = null,
    mode = "",
    photos = [],
    key = crypto.randomUUID();
  const form = $("#inspection", root),
    offline = $("#offline", root);
  offline.checked = setting.offline;
  const updateMode = () => {
    $("#send", root).textContent =
      offline.checked || !navigator.onLine ? "Save offline draft" : "Submit inspection";
    $("#sync", root).disabled = offline.checked || !navigator.onLine;
  };
  const history = async () => {
    const items = await api.inspections();
    $("#receipts", root).innerHTML =
      items
        .slice()
        .reverse()
        .map(
          (i) =>
            `<div class="receipt"><div><b>${esc(i.work)} · ${esc(i.status)}</b><small>${fmtDate(i.created)} · ${fmtTime(i.created)} · ${i.photos.length} photo(s)</small><code>${esc(i.receipt || i.key)}</code></div>${pill(i.receipt ? "Received" : "Local draft", i.receipt ? "green" : "amber")}</div>`,
        )
        .join("") || empty("Your inspection drafts and sync receipts will appear here.");
  };
  const sync = async () => {
    if (offline.checked || !navigator.onLine) return;
    const rows = await api.syncInspections();
    await history();
    if (rows.length) notice(rows.length + " inspection(s) synced with receipts.");
  };
  const online = () => {
    updateMode();
    busy(null, sync);
  };
  window.addEventListener("online", online);
  window.addEventListener("offline", updateMode);
  ctx.onCleanup(() => {
    window.removeEventListener("online", online);
    window.removeEventListener("offline", updateMode);
  });
  offline.onchange = () =>
    busy(offline, async () => {
      await api.setFieldMode(offline.checked);
      updateMode();
      if (!offline.checked) await sync();
    });
  $("#sync", root).onclick = (e) => busy(e.currentTarget, sync);
  const displayPoint = () =>
    ($("#coordinates", root).textContent = point
      ? point.lat.toFixed(5) + ", " + point.lng.toFixed(5) + " · " + mode
      : "Location pending");
  form.elements.work.onchange = () => {
    point = null;
    photos = [];
    $("#photolist", root).innerHTML = "";
    displayPoint();
  };
  $("#readgps", root).onclick = (e) =>
    busy(e.currentTarget, async () => {
      point = await capturePosition();
      mode = "GPS";
      displayPoint();
    });
  $("#simgps", root).onclick = () => {
    const w = works.find((w) => w.id === form.elements.work.value);
    point = { lat: w.lat, lng: w.lng };
    mode = "Demo site";
    displayPoint();
  };
  const preview = () => {
    $("#photolist", root).innerHTML = photos
      .map((s, i) => photo(s, "Site photo " + (i + 1)))
      .join("");
  };
  $("#photos", root).onchange = (e) =>
    busy(e.currentTarget, async () => {
      const files = [...e.target.files];
      if (files.length > 5) throw new Error("Choose at most five site photos.");
      photos = await Promise.all(files.map((f) => filePhoto(f)));
      preview();
    });
  $("#sample", root).onclick = () => {
    photos = ["assets/drain-before.webp"];
    preview();
  };
  onSubmit(form, async (data) => {
    if (!point || !data.matches)
      throw new Error("Capture a location and complete the location check.");
    const draft = offline.checked || !navigator.onLine;
    const i = await api.submitInspection({
      ...data,
      ...point,
      key,
      mode,
      matches: data.matches === "yes",
      photos,
      offline: draft,
    });
    notice(i.receipt ? "Inspection received." : "Draft saved on this device.");
    key = crypto.randomUUID();
    point = null;
    photos = [];
    form.reset();
    preview();
    displayPoint();
    await history();
  });
  updateMode();
  await history();
  if (!offline.checked && navigator.onLine) await sync();
}
