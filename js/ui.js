export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
export const fmtDate = (v) =>
  v
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }).format(new Date(v))
    : "—";
export const fmtTime = (v) =>
  new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(v));
export const tone = (n) =>
  n == null ? "neutral" : n >= 90 ? "green" : n >= 75 ? "amber" : "red";
export const pill = (s, t = "neutral") => `<span class="pill ${t}"><i></i>${esc(s)}</span>`;
const shapes = {
  dashboard: "M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z",
  works: "M3 7h6l2 2h10v11H3z M3 7V4h7l2 3h8v2",
  tenders: "M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7m-7 4h5",
  complaints: "M3 4h18v13H9l-5 4v-4H3z M7 8h10m-10 4h7",
  attendance: "M20 11v9H3V5h14 M7 2v6m7-6v6 M8 14l3 3 9-10",
  queue: "M4 4h15v6M4 4v17h9 M7 8h8m-8 4h5m1 4 3 3 5-6",
  map: "M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15m6-12v15",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0z M12 6v6l4 2",
  users:
    "M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0z M2 21v-3c0-6 16-6 16 0v3 M17 4q6 2 2 7m0 3q4 1 3 6",
  block: "M3 21h18 M5 21V9l7-6 7 6v12 M9 12h1m4 0h1m-6 4h1m4 0h1",
  city: "M3 21h18 M5 21V7h6v14m0-18h7v18m-4-14h1m-1 4h1m-1 4h1",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  chevron: "m9 5 7 7-7 7",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3",
  menu: "M3 5h18M3 12h18M3 19h18",
  logout: "M11 4H4v16h7m2-13 5 5-5 5m-5-5h12",
  audit: "M5 3h14v18H5z M9 8h6m-6 4h6m-6 4h4",
  inspections: "M3 8h5l2-3h4l2 3h5v12H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  shield: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8 11l3 3 5-6",
  brief: "M3 7h18v14H3z M8 7V3h8v4 M3 12q9 5 18 0",
  alert: "m12 3 10 17H2z M12 9v4m0 3v1",
  eye: "M2 12q10-14 20 0-10 14-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  close: "m5 5 14 14m0-14L5 19",
  down: "m5 9 7 7 7-7",
  key: "M13 10a5 5 0 1 1-6-6 5 5 0 0 1 6 6z M12 12l8 8m-4-4 3-3",
  check: "m3 12 6 6L21 5",
  print: "M6 8V3h12v5 M6 17H3V9h18v8h-3 M6 14h12v7H6z",
};
export const icon = (name) =>
  `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[name] || shapes.works}"/></svg>`;
export const brand = () =>
  '<img class="brand-mark" src="assets/mark.svg" alt=""><span class="brandtype">DM–PMU Hathras<small>District administration</small></span>';
export function notice(msg, error = false) {
  const dialog = $("#drawer");
  const el = $("#notice");
  if (dialog.open) dialog.append(el);
  else document.body.append(el);
  el.textContent = msg;
  el.className = error ? "show error" : "show";
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => (el.className = ""), 5200);
}
export function heading(kicker, title, subtitle, action = "") {
  return `<header class="pagehead"><div><div class="eyebrow"><i></i>${esc(kicker)}</div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${action}</header>`;
}
export const empty = (msg) => `<p class="empty">${esc(msg)}</p>`;
export const options = (items, value = "") =>
  items
    .map((x) => {
      const [v, n] = Array.isArray(x) ? x : [x, x];
      return `<option value="${esc(v)}" ${v === value ? "selected" : ""}>${esc(n)}</option>`;
    })
    .join("");
export const input = (label, name, value = "", attrs = "") =>
  `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
export const areaInput = (label, name, value = "") =>
  `<label>${label}<textarea name="${name}" rows="3" required maxlength="1000">${esc(value)}</textarea></label>`;
export const select = (label, name, opts, value = "") =>
  `<label>${label}<select name="${name}">${options(opts, value)}</select></label>`;
export const table = (heads, rows) =>
  rows.length
    ? `<div class="tablewrap" tabindex="0"><table><thead><tr>${heads.map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>${rows.map((c) => "<tr>" + c.map((v) => "<td>" + v + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`
    : empty("No records match this view.");
export const button = (s, id, cls = "secondary") =>
  `<button type="button" class="${cls}" data-id="${esc(id)}">${esc(s)}</button>`;
export function closeDrawer() {
  const d = $("#drawer");
  if (d.open) d.close();
}
$("#drawer").addEventListener("close", () => {
  const status = $("#notice");
  if (status && $("#drawer").contains(status)) document.body.append(status);
});
export function drawer(title, sub, body) {
  const d = $("#drawer");
  const status = $("#notice");
  if (status && d.contains(status)) document.body.append(status);
  d.innerHTML = `<header class="drawerhead"><div><small>${esc(sub)}</small><h2 id="dialog-title">${esc(title)}</h2></div><button type="button" class="iconbtn" aria-label="Close detail">${icon("close")}</button></header><div class="drawerbody">${body}</div>`;
  $(".iconbtn", d).onclick = closeDrawer;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  return d;
}
export async function busy(el, action) {
  if (el?.disabled) return;
  const original = el?.disabled;
  if (el) el.disabled = true;
  try {
    return await action();
  } catch (e) {
    notice(e.message, true);
  } finally {
    if (el) el.disabled = original;
  }
}
export function onSubmit(form, fn) {
  form.onsubmit = (e) => {
    e.preventDefault();
    busy(e.submitter, () => fn(Object.fromEntries(new FormData(form)), e.submitter));
  };
}
export const photo = (src, label) =>
  src
    ? `<figure><img src="${esc(src)}" alt="${esc(label)}" loading="lazy"><figcaption>${esc(label)}</figcaption></figure>`
    : "";
export function bindButtons(root, fn) {
  $$("button[data-id]", root).forEach(
    (b) => (b.onclick = () => busy(b, () => fn(b.dataset.id))),
  );
}
export async function capturePosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation)
      return reject(new Error("Location is unavailable. Use the demo location."));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () =>
        reject(
          new Error("Location could not be captured. Allow GPS or use the demo location."),
        ),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  });
}
export function timestamped(source, stamp = "") {
  let width = Math.min(600, source.videoWidth || source.naturalWidth || source.width);
  let height = Math.round(
    (width * (source.videoHeight || source.naturalHeight || source.height)) /
      (source.videoWidth || source.naturalWidth || source.width),
  );
  const factor = Math.min(1, 600 / height);
  width = Math.max(1, Math.round(factor * width));
  height = Math.max(1, Math.round(factor * height));
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  ctx.drawImage(source, 0, 0, width, height);
  if (stamp) {
    ctx.fillStyle = "#0f2537dd";
    ctx.fillRect(0, height - 25, width, 25);
    ctx.fillStyle = "white";
    ctx.font = "12px sans-serif";
    ctx.fillText(stamp, 9, height - 9, width - 18);
  }
  return c.toDataURL("image/jpeg", 0.67);
}
export async function filePhoto(file, stamp = "") {
  if (
    !file ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Choose a JPG, PNG or WebP up to 10 MB.");
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    return timestamped(im, stamp);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function photoField(label, name, initial = "", sample = "assets/drain-before.webp") {
  return `<div class="photofield" data-photo="${name}"><label>${esc(label)}<input type="file" accept="image/jpeg,image/png,image/webp"></label><input type="hidden" name="${name}" value="${esc(initial)}"><button type="button" class="textbtn sample" data-sample="${esc(sample)}">Use sample photo</button><div class="preview">${photo(initial, label)}</div></div>`;
}
export function bindPhotos(root) {
  $$(".photofield", root).forEach((el) => {
    const field = $("input[type=hidden]", el),
      upload = $("input[type=file]", el);
    const apply = (src) => {
      field.value = src;
      $(".preview", el).innerHTML = photo(src, "Evidence preview");
    };
    $(".sample", el).onclick = (e) => apply(e.currentTarget.dataset.sample);
    upload.onchange = () => busy(upload, async () => apply(await filePhoto(upload.files[0])));
  });
}
