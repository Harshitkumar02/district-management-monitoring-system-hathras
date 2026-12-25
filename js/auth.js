import { api } from "./api.js";
import { $, $$, brand, icon, esc, onSubmit, busy } from "./ui.js";
export async function loginView(root, onLogin) {
  const [accounts, saved] = await Promise.all([api.demoAccounts(), api.lastLocalSave()]);
  const savedLabel = saved ? "Last local save: " + new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata"
  }).format(saved) + " IST." : "";
  root.innerHTML = `<div class="login"><header class="loginbar"><div class="brand">${brand()}</div><div class="mastoffice">Office of the District Magistrate</div><span class="environment"><i></i> Demo environment</span></header>
 <main class="loginbody" id="main"><section class="loginposter"><img class="posterart" src="assets/district-review.webp" alt="Illustration of district officers reviewing site reports"><div class="postertext"><div class="eyebrow"><i></i> District administration</div><h1>District Management<br>&amp; Monitoring System <em>Hathras</em></h1><div class="posterstats"><div><strong>07</strong><span>Rural blocks</span></div><div><strong>09</strong><span>Urban local bodies</span></div><div><strong>88</strong><span>Reporting offices*</span></div></div></div></section>
 <section class="loginform"><div class="logininner"><div class="loginicon">${icon("lock")}</div><p class="eyebrow">Officer access</p><h2>Sign in to the portal</h2><p class="intro">Use your office credentials to open your workspace.</p><form id="signin"><label>Username / Office ID<input name="id" autocomplete="username" placeholder="Enter your office ID" required></label><label>Password<span class="password"><input name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required><button type="button" class="eye" aria-label="Show password">${icon("eye")}</button></span></label><div id="otp"></div><p class="security">${icon("shield")} Privileged accounts use a simulated second factor.</p><button class="primary wide">Sign in ${icon("arrow")}</button></form>
 <details class="quick"><summary>${icon("key")} Demo Quick-Fill ${icon("down")}</summary><p>Choose a role to sign in instantly.</p><div class="quickgrid">${accounts.map((a) => `<button type="button" data-account="${a.id}">${esc(a.label)} ${icon("chevron")}</button>`).join("")}</div></details><p class="local-save-note">Your demo entries stay in this browser after sign-out. ${esc(savedLabel)}</p></div></section></main>
 <footer class="loginfoot"><span>DM–PMU Hathras | Office of the District Magistrate</span><span>*Proposed office coverage · Illustrative records</span></footer></div>`;
  const form = $("#signin", root);
  $(".eye", form).onclick = (e) => {
    const f = form.elements.password;
    f.type = f.type === "password" ? "text" : "password";
    e.currentTarget.setAttribute(
      "aria-label",
      f.type === "text" ? "Hide password" : "Show password",
    );
  };
  onSubmit(form, async (data) => {
    const r = await api.login(data);
    if (r.requiresOtp) {
      $("#otp", form).innerHTML =
        '<label>Demo one-time code<input name="otp" inputmode="numeric" autocomplete="one-time-code" required maxlength="6" placeholder="246810"></label><small>Presentation code: 246810</small>';
      form.elements.otp.focus();
    } else await onLogin();
  });
  $$("[data-account]", root).forEach(
    (b) =>
      (b.onclick = () =>
        busy(b, async () => {
          form.elements.id.value = b.dataset.account;
          form.elements.password.value = "Hathras@Demo26";
          await api.login({
            id: b.dataset.account,
            password: form.elements.password.value,
            otp: "246810",
          });
          await onLogin();
        })),
  );
}
