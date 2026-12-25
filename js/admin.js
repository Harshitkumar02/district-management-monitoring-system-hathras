import { api } from "./api.js";
import { roles } from "./seed-data.js";
import {
  $,
  esc,
  heading,
  select,
  input,
  onSubmit,
  button,
  bindButtons,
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
      "Manage officer logins, roles and reporting offices.",
      '<div class="buttons"><button type="button" class="primary" id="add-user">Add user</button><button type="button" class="secondary" id="reset">Reset Demo Data</button></div>',
    ) +
    `<section class="panel"><div class="panelhead"><div><h2>${users.length} accounts · ${offices.length} reporting offices</h2><p>${users.filter((u) => u.active && u.loginReady).length} enabled logins · ${users.filter((u) => !u.active).length} disabled accounts</p></div></div><div class="padded"><label>Find an account or office<input type="search" id="usersearch" placeholder="Name, office, role or ID"></label></div><div id="directory"></div></section>`;
  const draw = () => {
    const q = $("#usersearch", root).value.toLowerCase();
    $("#directory", root).innerHTML = table(
      ["Account", "Name / duty", "Role", "Office", "Login status", "Actions"],
      users
        .map((u) => [
          u.id,
          u.name,
          roles[u.role],
          offices.find((o) => o.id === u.office)?.name || u.office,
          u.active ? (u.loginReady ? "Enabled" : "Needs password") : "Disabled",
        ])
        .filter((row) => row.join(" ").toLowerCase().includes(q))
        .map((row) => [
          ...row.slice(0, 4).map(esc),
          pill(row[4], row[4] === "Enabled" ? "green" : "amber"),
          button("Manage", row[0], "textbtn"),
        ]),
    );
    bindButtons($("#directory", root), (id) => manage(users.find((u) => u.id === id)));
  };
  function manage(user) {
    const d = drawer(
      user ? "Manage user" : "Add user",
      user?.id ?? "Portal administration",
      `<form id="account-form">
    ${input("Login ID", "id", user?.id ?? "", user ? "readonly" : "required maxlength=32 minlength=3 placeholder='OFF-101'")}
    ${input("Full name", "name", user?.name ?? "", "required maxlength=100")}
    ${select("Portal role", "role", Object.entries(roles), user?.role ?? "nodal")}
    ${select(
      "Reporting office",
      "office",
      offices.map((o) => [o.id, o.name + " · " + o.id]),
      user?.office ?? offices[0].id,
    )}
    ${select(
      "Account status",
      "active",
      [
        ["yes", "Active"],
        ["no", "Disabled"],
      ],
      user?.active === false ? "no" : "yes",
    )}
    <label>${user?.loginReady ? "New password (leave blank to keep current)" : "Set login password"}<input type="password" name="password" minlength="12" maxlength="128" autocomplete="new-password" ${user ? "" : "required"}></label>
    <small>Use 12–128 characters. Give the officer their login ID and password privately.</small>
    <div class="buttons"><button type="button" class="secondary" id="generate-password">Generate password</button><button type="button" class="textbtn" id="show-password">Show password</button></div>
    <button class="primary">${user ? "Save account" : "Create user"}</button></form>`,
    );
    const form = $("#account-form", d),
      field = form.elements.password,
      show = $("#show-password", d);
    function reveal(visible) {
      field.type = visible ? "text" : "password";
      show.textContent = visible ? "Hide password" : "Show password";
    }
    show.onclick = () => reveal(field.type === "password");
    $("#generate-password", d).onclick = () => {
      field.value = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      reveal(true);
    };
    onSubmit(form, async (data) => {
      await api.saveAccount(user?.id ?? null, {
        ...data,
        active: data.active === "yes",
        version: user?.version ?? 0,
      });
      closeDrawer();
      notice(user ? "Account updated." : "Account created.");
      await ctx.refresh();
    });
  }
  $("#add-user", root).onclick = () => manage();
  draw();
  $("#usersearch", root).oninput = draw;
  $("#reset", root).onclick = () => {
    const d = drawer(
      "Reset demo data?",
      "Portal administration",
      '<p>This restores opening work records and removes added accounts and custom passwords, and clears new check-ins, uploads, inspections and drafts from this browser. Audit events are retained.</p><div class="buttons"><button id="cancel" class="secondary">Cancel</button><button class="primary" id="confirmreset">Reset demo data</button></div>',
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
