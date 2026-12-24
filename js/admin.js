import { api } from "./api.js";
import { roles } from "./seed-data.js";
import {
  $,
  esc,
  heading,
  table,
  pill,
  fmtDate,
  fmtTime,
  drawer,
  closeDrawer,
  busy,
  notice,
} from "./ui.js";
export async function adminView(root, ctx) {
  const { users, offices } = await api.directory();
  root.innerHTML =
    heading(
      "Portal administration",
      "User & role directory",
      "Named accounts and office coverage for the proposed district rollout.",
      '<button type="button" class="secondary" id="reset">Reset Demo Data</button>',
    ) +
    `<section class="panel"><div class="panelhead"><div><h2>${users.length} accounts · ${offices.length} reporting offices</h2><p>20 nodal offices · 68 other offices · 9 PMU members · 1 DM · 2 administrators</p></div></div><div class="padded"><label>Find an account or office<input type="search" id="usersearch" placeholder="Name, office, role or ID"></label></div><div id="directory"></div></section>`;
  const draw = () => {
    const q = $("#usersearch", root).value.toLowerCase();
    $("#directory", root).innerHTML = table(
      ["Account", "Name / duty", "Role", "Office", "Status"],
      users
        .map((u) => [
          u.id,
          u.name,
          roles[u.role],
          offices.find((o) => o.id === u.office)?.name || u.office,
          u.active ? "Active" : "Disabled",
        ])
        .filter((row) => row.join(" ").toLowerCase().includes(q))
        .map((row) => [...row.slice(0, 4).map(esc), pill(row[4], "green")]),
    );
  };
  draw();
  $("#usersearch", root).oninput = draw;
  $("#reset", root).onclick = () => {
    const d = drawer(
      "Reset demo data?",
      "Portal administration",
      '<p>This restores opening work records and removes new check-ins, uploads, inspections and drafts from this browser. Audit events are retained.</p><div class="buttons"><button id="cancel" class="secondary">Cancel</button><button class="primary" id="confirmreset">Reset demo data</button></div>',
    );
    $("#cancel", d).onclick = closeDrawer;
    $("#confirmreset", d).onclick = (e) =>
      busy(e.currentTarget, async () => {
        await api.reset();
        closeDrawer();
        notice("Demo records restored.");
        await ctx.refresh();
      });
  };
}
export async function auditView(root) {
  const rows = await api.audit();
  root.innerHTML =
    heading(
      "Portal administration",
      "Activity log",
      "Chronological record of sign-ins, submissions and decisions.",
    ) +
    `<section class="panel"><div class="panelhead"><h2>Audit entries <small>${rows.length}</small></h2><input type="search" id="auditsearch" aria-label="Filter audit events" placeholder="Search ID, action or actor"></div><div id="events"></div></section>`;
  const draw = () => {
    const q = $("#auditsearch", root).value.toLowerCase();
    $("#events", root).innerHTML = table(
      ["Recorded (IST)", "Actor", "Reference", "Action", "Remarks"],
      rows
        .filter((e) => (e.actor + " " + e.action + " " + e.entity).toLowerCase().includes(q))
        .map((e) => [
          fmtDate(e.time) + " · " + fmtTime(e.time),
          esc(e.actor),
          esc(e.entity),
          esc(e.action),
          esc(e.note) || "—",
        ]),
    );
  };
  draw();
  $("#auditsearch", root).oninput = draw;
}
