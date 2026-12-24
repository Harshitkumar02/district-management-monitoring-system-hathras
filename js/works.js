import { api } from "./api.js";
import { day, depts } from "./seed-data.js";
import {
  $,
  $$,
  esc,
  icon,
  pill,
  heading,
  table,
  button,
  bindButtons,
  drawer,
  closeDrawer,
  photo,
  input,
  areaInput,
  select,
  photoField,
  bindPhotos,
  onSubmit,
  notice,
  busy,
  empty,
  fmtDate,
  fmtTime,
} from "./ui.js";
const stageTone = (s) =>
  s === "Closed" || s === "PMU Verified"
    ? "green"
    : s.includes("eturn")
      ? "red"
      : s === "DM Assigned" || s === "ATR Filed"
        ? "amber"
        : "teal";
const submit = (label) => `<button class="primary">${label} ${icon("arrow")}</button>`;
async function supportingDocument(form, previous = null) {
  const file = form.querySelector('[name="supportFile"]')?.files[0];
  if (!file) return previous;
  if (!file.name.toLowerCase().endsWith(".pdf") || file.size > 250 * 1024)
    throw new Error("Choose a PDF file up to 250 KB.");
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the PDF."));
    reader.readAsDataURL(new Blob([file], { type: "application/pdf" }));
  });
  return { name: file.name, data };
}
const progressFields = (w) =>
  input(
    "Completion (%)",
    "progress",
    w.progress ?? 0,
    'type="number" min="0" max="100" required',
  ) +
  areaInput("Progress, remaining tasks and delay reason", "reason", w.reason) +
  photoField("Site photo · before", "before", w.before) +
  photoField("Site photo · after (optional)", "after", w.after, "assets/drain-after.webp") +
  '<label>Supporting document · optional PDF, up to 250 KB<input type="file" name="supportFile" accept="application/pdf"></label>';
async function done(ctx, message) {
  closeDrawer();
  notice(message);
  await ctx.refresh();
}
function workRows(root, rows, ctx) {
  root.innerHTML = table(
    ["Work ID / title", "Reporting area", "Completion", "Workflow stage", ""],
    rows.map((w) => [
      `<span class="ref">${esc(w.id)}</span><b class="celltitle">${esc(w.title)}</b>`,
      esc(w.area),
      `<div class="progress"><span style="width:${Number(w.progress)}%"></span></div>${w.progress}%`,
      pill(w.stage, stageTone(w.stage)),
      button("Open", w.id, "textbtn"),
    ]),
  );
  bindButtons(root, (id) => openWork(id, ctx));
}
export async function worksView(root, ctx) {
  const rows = await api.works();
  const write = ctx.user.role === "nodal";
  root.innerHTML =
    heading(
      "District operations",
      "Works register",
      "Track each site, its evidence and the officer responsible.",
      write ? '<button class="primary" id="newwork">Register work +</button>' : "",
    ) +
    `<section class="panel"><div class="panelhead"><h2>Work records <small>${rows.length}</small></h2><label class="search"><span class="sr">Search work records</span><input type="search" id="worksearch" placeholder="Search ID, area or title"></label></div><div id="worktable"></div></section>`;
  const filter = () => {
    const q = $("#worksearch", root).value.toLowerCase();
    workRows(
      $("#worktable", root),
      rows.filter((w) => (w.id + " " + w.title + " " + w.area).toLowerCase().includes(q)),
      ctx,
    );
  };
  filter();
  $("#worksearch", root).oninput = filter;
  if (write)
    $("#newwork", root).onclick = () => {
      const d = drawer(
        "Register work",
        "Works register",
        `<form>${input("Unique work ID", "id", "", "required placeholder='MR-042'")}${input("Work title", "title", "", "required maxlength=120")}${select("Department", "department", depts)}${input("Reporting deadline", "updateDue", day(), 'type="date" required')}${progressFields({})}${submit("Submit for verification")}</form>`,
      );
      bindPhotos(d);
      onSubmit($("form", d), async (p) => {
        p.document = await supportingDocument($("form", d));
        delete p.supportFile;
        await api.createWork(p);
        await done(ctx, "Work registered and sent to the PMU.");
      });
    };
}
export async function queueView(root, ctx) {
  const review = ctx.user.role === "reviewer",
    rows = (await api.works()).filter((w) => w.stage === (review ? "ATR Filed" : "Submitted"));
  root.innerHTML =
    heading(
      review ? "Independent review" : "Project management unit",
      review ? "ATR approval queue" : "Work verification queue",
      review
        ? "Check the filed report and evidence before deciding each action."
        : "Check work IDs, site evidence and progress before DM assignment.",
    ) +
    `<section class="panel"><div class="panelhead"><h2>Awaiting ${review ? "review" : "verification"} <small>${rows.length}</small></h2></div><div class="queues"></div></section>`;
  workRows($(".queues", root), rows, ctx);
}
function actionForm(w, ctx, atrs, officers) {
  const role = ctx.user.role;
  if (role === "dm" && ["DM Assigned", "PMU Verified", "Returned"].includes(w.stage))
    return `<section class="actionbox"><h3>Assign officer &amp; set deadline</h3><form data-task="assign">${select(
      "Assigned officer",
      "owner",
      officers.map((u) => [u.id, u.name + " · " + u.id]),
      w.owner,
    )}${input("Action deadline", "deadline", w.deadline >= day() ? w.deadline : day(3), 'type="date" min="' + day() + '" required')}${areaInput("Direction to officer", "direction")}${submit("Save assignment")}</form></section>`;
  if (role === "pmu" && w.stage === "Submitted")
    return `<section class="actionbox"><h3>Verify work update</h3><form data-task="verify">${select(
      "Decision",
      "decision",
      [
        ["verify", "Verify submission"],
        ["return", "Return for correction"],
      ],
    )}${areaInput("Analyst remarks", "remarks")}${submit("Record verification")}</form></section>`;
  if (
    role === "nodal" &&
    w.owner === ctx.user.id &&
    ["DM Assigned", "Returned"].includes(w.stage)
  )
    return `<section class="actionbox"><h3>File Action Taken Report</h3><form data-task="atr">${areaInput("Action taken and remaining issues", "report")}${photoField("Completion evidence", "photo", "", "assets/drain-after.webp")}${submit("Submit ATR")}</form></section>`;
  if (role === "reviewer" && w.stage === "ATR Filed") {
    const latest = atrs.at(-1);
    if (latest?.maker === ctx.user.id)
      return '<p class="callout">You filed this ATR. A different designated reviewer must decide it.</p>';
    return `<section class="actionbox"><h3>Reviewer decision</h3><form data-task="review">${select(
      "Decision",
      "decision",
      [
        ["approve", "Approve ATR"],
        ["return", "Return for Correction"],
      ],
    )}${areaInput("Review remarks", "remarks")}${submit("Record decision")}</form></section>`;
  }
  if (
    role === "nodal" &&
    w.office === ctx.user.office &&
    ["Submitted", "PMU Verified", "Update returned"].includes(w.stage)
  )
    return `<details class="actionbox"><summary>Update work progress</summary><form data-task="update">${progressFields(w)}${submit("Submit updated work")}</form></details>${w.stage !== "PMU Verified" ? '<button type="button" id="archive" class="textbtn danger">Archive work</button>' : ""}`;
  return "";
}
export async function openWork(id, ctx) {
  const { work: w, history, atrs, inspections, officers } = await api.detail(id);
  if (!ctx.alive()) return;
  const coords = w.lat.toFixed(4) + ", " + w.lng.toFixed(4);
  const d = drawer(
    w.title,
    w.id + " / " + w.area,
    `<div class="detailmeta">${pill(w.stage, stageTone(w.stage))}<span>${esc(w.department)}</span></div><dl class="facts"><div><dt>Completion</dt><dd>${w.progress}%</dd></div><div><dt>Assigned officer</dt><dd>${esc(w.owner || "Awaiting direction")}</dd></div><div><dt>Action deadline</dt><dd>${fmtDate(w.deadline)}</dd></div><div><dt>GPS pin</dt><dd><a href="https://www.openstreetmap.org/?mlat=${w.lat}&amp;mlon=${w.lng}#map=16/${w.lat}/${w.lng}" target="_blank" rel="noopener">${coords} ↗</a></dd></div></dl><h3>Site evidence</h3><p>${esc(w.reason)}</p><div class="photos">${photo(w.before, "Before · site record")}${photo(w.after, "After · site record")}</div>${!w.before && !w.after ? empty("No work photos attached.") : ""}
 ${w.document ? '<a class="secondary" download="' + esc(w.document.name) + '" href="' + esc(w.document.data) + '">Download ' + esc(w.document.name) + "</a>" : ""}
 ${inspections.map((i) => `<details><summary>Inspection · ${fmtDate(i.created)}</summary><p>${esc(i.notes)} · ${esc(i.status)} · ${i.matches ? "Location matched" : "Location mismatch"}</p><p>${i.lat.toFixed(5)}, ${i.lng.toFixed(5)} · ${esc(i.mode)}</p><div class="photos">${i.photos.map((s) => photo(s, "Geotagged site photo")).join("")}</div></details>`).join("")}
 ${atrs.map((a) => `<section class="report"><h3>Action Taken Report</h3><small>${esc(a.maker)} · ${fmtDate(a.created)} · ${esc(a.status)}</small><p>${esc(a.report)}</p>${photo(a.photo, "Filed evidence")}${a.remarks ? "<p><b>Review remarks</b> " + esc(a.remarks) + "</p>" : ""}</section>`).join("")}${atrs.length ? '<button class="secondary" id="printatr">Print action record</button>' : ""}
 ${actionForm(w, ctx, atrs, officers)}<h3>Activity timeline</h3><ol class="timeline">${history
   .slice()
   .reverse()
   .map(
     (e) =>
       `<li><b>${esc(e.action)}</b><small>${fmtDate(e.time)} · ${fmtTime(e.time)} · ${esc(e.actor)}</small><p>${esc(e.note)}</p></li>`,
   )
   .join("")}</ol>`,
  );
  bindPhotos(d);
  if ($("#printatr", d))
    $("#printatr", d).onclick = (e) =>
      busy(e.currentTarget, async () => {
        await api.recordPrint(w.id);
        window.print();
      });
  const form = $("form", d);
  if (form)
    onSubmit(form, async (p) => {
      p.version = w.version;
      if (form.dataset.task === "update") {
        p.document = await supportingDocument(form, w.document);
        delete p.supportFile;
      }
      const tasks = {
        verify: () => api.verify(id, p),
        assign: () => api.assign(id, p),
        atr: () => api.submitATR(id, p),
        review: () => api.reviewATR(atrs.at(-1).id, p),
        update: () => api.updateWork(id, p),
      };
      await tasks[form.dataset.task]();
      await done(ctx, "Decision saved to the activity log.");
    });
  const archive = $("#archive", d);
  if (archive)
    archive.onclick = () =>
      busy(archive, async () => {
        if (confirm("Archive " + id + " from the register?")) {
          await api.archiveWork(id, w.version);
          await done(ctx, "Work archived.");
        }
      });
}
export async function registerView(root, ctx, type) {
  const c = type === "complaints",
    title = c ? "Public grievances" : "Tenders",
    noun = c ? "complaint" : "tender",
    writable = ctx.user.role === "nodal";
  const [rows, works] = await Promise.all([api.records(type), api.works()]);
  root.innerHTML =
    heading(
      "District operations",
      title,
      c
        ? "Follow each complaint from inquiry to evidence-backed closure."
        : "Monitor notice conditions, closing dates and outstanding responses.",
      writable ? `<button id="newrecord" class="primary">Log ${noun} +</button>` : "",
    ) +
    `<section class="panel"><div class="panelhead"><h2>${c ? "Complaint inquiries" : "Tender notices"} <small>${rows.length}</small></h2></div>${table(
      ["Reference / title", "Work ID", c ? "Officer" : "Deadline", "Position", ""],
      rows.map((r) => {
        const days = (Date.parse(r.deadline) - Date.parse(day())) / 86400000;
        const flag =
          r.status === "Closed"
            ? "Closed"
            : c
              ? r.status
              : days < 0
                ? "Delayed"
                : days <= 3
                  ? "Approaching"
                  : "Open";
        return [
          `<span class="ref">${esc(r.id)}</span><b class="celltitle">${esc(r.title)}</b>`,
          esc(r.work),
          c ? esc(r.owner) : fmtDate(r.deadline),
          pill(
            flag,
            flag === "Delayed"
              ? "red"
              : ["Approaching", "Awaiting review"].includes(flag)
                ? "amber"
                : "teal",
          ),
          button("Open", r.id, "textbtn"),
        ];
      }),
    )}</section>`;
  async function edit(id) {
    const r = id
      ? await api.record(type, id)
      : { status: "Open", work: works.find((w) => w.office === ctx.user.office)?.id };
    if (!ctx.alive()) return;
    const canEdit = writable && works.find((w) => w.id === r.work)?.office === ctx.user.office;
    const fields = c
      ? input("Responsible officer ID", "owner", r.owner || ctx.user.id, "required") +
        areaInput("Inquiry findings and action", "notes", r.notes) +
        photoField("Before photo", "before", r.before) +
        photoField("After photo", "after", r.after, "assets/drain-after.webp")
      : areaInput("Notice conditions and rules", "rules", r.rules) +
        input("Closing date", "deadline", r.deadline || day(10), 'type="date" required');
    const body = canEdit
      ? `<form>${
          id
            ? input("Work ID", "work", r.work, "readonly")
            : select(
                "Linked work ID",
                "work",
                works
                  .filter((w) => w.office === ctx.user.office)
                  .map((w) => [w.id, w.id + " · " + w.title]),
                r.work,
              )
        }${input(c ? "Complaint subject" : "Tender notice", "title", r.title, "required maxlength=120")}${fields}${select("Status", "status", c ? ["Open", "Awaiting review", "Closed"] : ["Open", "Closed"], r.status)}${submit("Save " + noun)}</form>${id ? '<button id="archive" class="textbtn danger">Archive record</button>' : ""}`
      : `<h3>${esc(r.title)}</h3><p>${esc(r.work)} · ${esc(r.status)}</p><p>${esc(c ? r.notes : r.rules)}</p><p>${c ? "Officer · " + esc(r.owner) : "Deadline · " + fmtDate(r.deadline)}</p><div class="photos">${photo(r.before, "Before inquiry")}${photo(r.after, "After action")}</div>`;
    const d = drawer(id ? r.title : "Log " + noun, id || title, body);
    if (canEdit) {
      bindPhotos(d);
      onSubmit($("form", d), async (p) => {
        await api.saveRecord(type, id, { ...p, version: r.version });
        await done(ctx, "Register updated.");
      });
      const b = $("#archive", d);
      if (b)
        b.onclick = () =>
          busy(b, async () => {
            if (confirm("Archive this record?")) {
              await api.archiveRecord(type, id, r.version);
              await done(ctx, "Record archived.");
            }
          });
    }
  }
  bindButtons(root, edit);
  if (writable)
    $("#newrecord", root).onclick = () => busy($("#newrecord", root), () => edit(null));
}
