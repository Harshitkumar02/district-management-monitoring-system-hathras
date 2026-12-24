import { api } from "./api.js";
import { roles } from "./seed-data.js";
import { $, $$, brand, icon, esc, fmtDate, notice, closeDrawer, busy } from "./ui.js";
import { loginView } from "./auth.js";
import { dashboard, brief } from "./dashboard.js";
import { worksView, registerView, queueView } from "./works.js";
import { attendanceView } from "./attendance.js";
import { inspectionsView } from "./inspections.js";
import { adminView, auditView } from "./admin.js";
const pages = {
  dashboard: ["Command dashboard", "dashboard", ["dm"], dashboard],
  works: ["Works register", "works", ["dm", "nodal", "pmu"], worksView],
  tenders: [
    "Tenders",
    "tenders",
    ["dm", "nodal", "pmu"],
    (r, c) => registerView(r, c, "tenders"),
  ],
  complaints: [
    "Public grievances",
    "complaints",
    ["dm", "nodal", "pmu"],
    (r, c) => registerView(r, c, "complaints"),
  ],
  verify: ["Verification queue", "queue", ["pmu"], queueView],
  review: ["ATR review queue", "queue", ["reviewer"], queueView],
  brief: ["District review brief", "brief", ["pmu"], brief],
  inspections: ["Site inspections", "inspections", ["field"], inspectionsView],
  attendance: [
    "Attendance",
    "attendance",
    ["dm", "field", "nodal", "reviewer"],
    attendanceView,
  ],
  admin: ["User directory", "users", ["admin"], adminView],
  audit: ["Activity log", "audit", ["admin"], auditView],
};
const landing = {
  dm: "dashboard",
  nodal: "works",
  pmu: "verify",
  reviewer: "review",
  field: "inspections",
  admin: "admin",
};
let generation = 0,
  cleanup,
  activeUser;
async function render() {
  const token = ++generation;
  cleanup?.();
  cleanup = null;
  closeDrawer();
  const root = $("#app"),
    u = await api.me();
  if (token !== generation) return;
  activeUser = u?.id;
  if (!u) {
    await loginView(root, async () => {
      history.replaceState(null, "", location.pathname + location.search);
      await render();
    });
    return;
  }
  const available = Object.entries(pages).filter(([, p]) => p[2].includes(u.role));
  let route = location.hash.slice(1);
  if (!available.some(([key]) => key === route)) {
    route = landing[u.role];
    history.replaceState(null, "", "#" + route);
  }
  const [name, ico, , view] = pages[route];
  root.innerHTML = `<div class="workspace"><aside id="side"><a class="brand sidebrand" href="#${landing[u.role]}">${brand()}</a><div class="sidelabel">Workspace</div><nav aria-label="Workspace">${available.map(([key, [title, i]]) => `<a href="#${key}" ${key === route ? 'aria-current="page"' : ""}>${icon(i)}${title}</a>`).join("")}</nav><div class="sidefoot"><span class="avatar">${esc(u.role.slice(0, 2).toUpperCase())}</span><div><strong>${esc(roles[u.role])}</strong><small>${esc(u.id)}</small></div><button type="button" class="iconbtn" id="logout" title="Sign out" aria-label="Sign out">${icon("logout")}</button></div></aside><button class="scrim" aria-label="Close navigation"></button><div class="workspacebody"><header class="topbar"><button class="iconbtn menubtn" aria-label="Open navigation" aria-controls="side" aria-expanded="false">${icon("menu")}</button><span class="officebadge">DM–PMU Hathras <b>|</b> Office of the District Magistrate</span><span class="environment"><i></i> Demo environment</span></header><main id="main" tabindex="-1"><div class="loading">Loading ${esc(name.toLowerCase())}…</div></main><footer class="workfoot"><span>District Management &amp; Monitoring System Hathras</span><span>Illustrative district records</span></footer></div></div>`;
  const side = $("#side"),
    trigger = $(".menubtn");
  function menu(open) {
    $(".workspacebody").inert = open;
    document.body.classList.toggle("navopen", open);
    trigger.setAttribute("aria-expanded", String(open));
    if (open) $("nav a", side)?.focus();
    else if (matchMedia("(max-width:1020px)").matches) trigger.focus();
  }
  document.body.classList.remove("navopen");
  trigger.onclick = () => menu(true);
  $(".scrim").onclick = () => menu(false);
  $("nav", side).onclick = () => menu(false);
  $("#logout").onclick = (e) =>
    busy(e.currentTarget, async () => {
      await api.logout();
      history.replaceState(null, "", location.pathname + location.search);
      await render();
    });
  document.onkeydown = (e) => {
    if (e.key === "Tab" && document.body.classList.contains("navopen")) {
      const stops = $$("a,button", side),
        first = stops[0],
        last = stops.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    if (e.key === "Escape" && document.body.classList.contains("navopen")) menu(false);
  };
  const main = $("#main");
  const context = {
    user: u,
    route,
    refresh: render,
    alive: () => generation === token,
    onCleanup: (fn) => {
      if (generation === token) cleanup = fn;
      else fn();
    },
  };
  await view(main, context);
}
function start() {
  render().catch((e) => {
    notice(e.message, true);
    const loading = $(".loading");
    if (loading) loading.textContent = "Unable to open the workspace. Refresh to retry.";
  });
}
window.addEventListener("hashchange", start);
window.addEventListener("storage", async (e) => {
  if (e.key === "hathras.dmpmu.demo.v1" && (await api.me())?.id !== activeUser) start();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) start();
});
setInterval(async () => {
  if (activeUser && !(await api.me())) start();
}, 60000);
start();
