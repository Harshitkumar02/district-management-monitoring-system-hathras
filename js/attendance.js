import { api, distanceMetres } from "./api.js";
import { day } from "./seed-data.js";
import {
  $,
  esc,
  icon,
  heading,
  pill,
  table,
  button,
  bindButtons,
  drawer,
  photo,
  fmtDate,
  fmtTime,
  select,
  onSubmit,
  notice,
  busy,
  timestamped,
  filePhoto,
  capturePosition,
} from "./ui.js";
function samplePortrait() {
  const c = document.createElement("canvas");
  c.width = 400;
  c.height = 300;
  const g = c.getContext("2d");
  g.fillStyle = "#deedeb";
  g.fillRect(0, 0, 400, 300);
  g.fillStyle = "#587b7d";
  g.beginPath();
  g.arc(200, 104, 42, 0, 2 * Math.PI);
  g.fill();
  g.beginPath();
  g.ellipse(200, 240, 85, 79, 0, 0, 2 * Math.PI);
  g.fill();
  g.fillStyle = "#0f2537";
  g.font = "bold 14px sans-serif";
  g.fillText("DEMO SAMPLE", 16, 24);
  return c;
}
export async function attendanceView(root, ctx) {
  const { office, rows, clock } = await api.attendance(),
    staff = ["nodal", "field"].includes(ctx.user.role),
    reviewer = ctx.user.role === "reviewer";
  if (!ctx.alive()) return;
  const checked = rows.some((r) => r.user === ctx.user.id && r.date === day());
  root.innerHTML =
    heading(
      "Attendance register",
      staff ? "Staff check-in" : "Attendance overview",
      staff
        ? "Record your arrival at the assigned office."
        : "Review time-based check-in results across designated offices.",
    ) +
    (staff
      ? `<section class="panel"><div class="panelhead"><div><h2>${esc(office.name)}</h2><p>${fmtDate(day())} · India Standard Time</p></div>${pill(checked ? "Checked in" : "Check-in open", checked ? "green" : "teal")}</div>${
          checked
            ? '<p class="padded">Your attendance is recorded for today.</p>'
            : `<form class="padded" id="checkin"><div class="checksteps"><div><h3>${icon("clock")} Arrival time</h3><strong class="bigtime">${fmtTime(Date.now())}</strong><p>On time through 10:00 AM · Grace through 10:15 AM</p>${pill(clock, clock === "On Time" ? "green" : "amber")}</div><div><h3>${icon("pin")} Office boundary</h3>${select(
                "Location method",
                "mode",
                [
                  ["GPS", "Device GPS"],
                  ["Demo inside", "Demo Mode · Inside office (42m)"],
                  ["Demo outside", "Demo Mode · Outside boundary (350m)"],
                ],
              )}<button type="button" class="secondary" id="gps">Capture location</button><p id="geostate">Approved radius · ${office.radius} m</p></div><div><h3>${icon("inspections")} Selfie evidence</h3><div class="capture"><video hidden playsinline muted autoplay></video><div id="selfieprev"></div></div><div class="buttons"><button type="button" class="secondary" id="camera">Start camera</button><button type="button" class="secondary" id="snap" hidden>Take selfie</button></div><label>Upload fallback<input type="file" id="selfiefile" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="textbtn" id="sampleselfie">Use demo sample</button></div></div><button class="primary">Mark attendance ${icon("check")}</button></form>`
        }</section>`
      : "") +
    `<section class="panel"><div class="panelhead"><h2>Attendance history <small>${rows.length}</small></h2></div>${table(
      ["Staff / office", "Date", "Check-in", "Status", ...(reviewer ? ["Evidence"] : [])],
      rows
        .slice()
        .sort((a, b) => b.time.localeCompare(a.time))
        .map((r) => [
          esc(r.user) + " · " + esc(r.office),
          fmtDate(r.date),
          fmtTime(r.time),
          pill(r.status, r.status === "On Time" ? "green" : "amber"),
          ...(reviewer ? [button("Inspect", r.id, "textbtn")] : []),
        ]),
    )}</section>`;
  if (reviewer)
    bindButtons(root, async (id) => {
      const a = await api.attendanceEvidence(id);
      if (ctx.alive())
        drawer(
          "Attendance evidence",
          a.user,
          `<h3>${esc(a.status)}</h3><p>${fmtDate(a.time)} · ${fmtTime(a.time)} IST</p><p>${a.distance} m from office · ${esc(a.mode)}<br>${a.lat.toFixed(5)}, ${a.lng.toFixed(5)}</p>${photo(a.selfie, "Selfie · " + a.source) || "<p>Opening fixture has no selfie.</p>"}`,
        );
    });
  if (!staff || checked) return;
  let stream,
    point = null,
    selfie = "",
    source = "";
  const form = $("#checkin", root),
    v = $("video", root);
  const stop = () => {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    v.srcObject = null;
    v.hidden = true;
    $("#snap", root).hidden = true;
  };
  ctx.onCleanup(stop);
  const stamp = () =>
    ctx.user.id + " · " + fmtDate(Date.now()) + " " + fmtTime(Date.now()) + " IST";
  const preview = (src, kind) => {
    selfie = src;
    source = kind;
    $("#selfieprev", root).innerHTML = photo(src, kind + " · " + fmtTime(Date.now()));
    stop();
  };
  function showGeo() {
    const m = form.elements.mode.value;
    const distance =
      m === "GPS"
        ? point
          ? distanceMetres(office.lat, office.lng, point.lat, point.lng)
          : null
        : m === "Demo inside"
          ? 42
          : 350;
    $("#geostate", root).textContent =
      distance == null
        ? "Capture GPS to check the " + office.radius + " m boundary."
        : distance +
          " m / " +
          office.radius +
          " m · " +
          (distance <= office.radius ? "Inside office" : "Outside boundary");
    $("#gps", root).hidden = m !== "GPS";
  }
  form.elements.mode.onchange = () => {
    point = null;
    showGeo();
  };
  $("#gps", root).onclick = (e) =>
    busy(e.currentTarget, async () => {
      point = await capturePosition();
      showGeo();
    });
  $("#camera", root).onclick = (e) =>
    busy(e.currentTarget, async () => {
      stop();
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error("Camera unavailable. Use a file or the demo sample.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        if (!ctx.alive()) {
          stop();
          return;
        }
        v.srcObject = stream;
        v.hidden = false;
        await v.play();
        $("#snap", root).hidden = false;
      } catch {
        stop();
        throw new Error("Camera access failed. Use a file or the demo sample.");
      }
    });
  $("#snap", root).onclick = (e) =>
    busy(e.currentTarget, () => {
      if (!v.videoWidth) throw new Error("Camera is starting. Try again.");
      preview(timestamped(v, stamp()), "Live camera");
    });
  $("#sampleselfie", root).onclick = () =>
    preview(timestamped(samplePortrait(), stamp()), "Demo sample");
  $("#selfiefile", root).onchange = (e) =>
    busy(e.currentTarget, async () =>
      preview(await filePhoto(e.target.files[0], stamp()), "Uploaded file"),
    );
  onSubmit(form, async (data) => {
    if (!selfie) throw new Error("Capture a selfie, upload a photo or select the demo sample.");
    if (data.mode === "GPS" && !point) point = await capturePosition();
    const r = await api.markAttendance({ ...point, mode: data.mode, selfie, source });
    notice("Attendance recorded · " + r.status);
    await ctx.refresh();
  });
}
