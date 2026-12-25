import { transaction, lastSavedHere } from "./store.js";
import { seed, roles, demoIds, areas, depts, day } from "./seed-data.js";

const now = () => new Date().toISOString();
const uid = (prefix) => prefix + "-" + crypto.randomUUID();
const fail = (message) => {
  throw new Error(message);
};
function requireValue(test, message) {
  if (!test) fail(message);
}
function textValue(value, label, max = 1000) {
  const s = String(value ?? "").trim();
  requireValue(s.length && s.length <= max, "Enter a valid " + label + ".");
  return s;
}
function dateValue(s) {
  requireValue(
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
      !Number.isNaN(Date.parse(s)) &&
      new Date(s).toISOString().startsWith(s),
    "Choose a valid date.",
  );
  return s;
}
function imageValue(s, required = false) {
  s = s || "";
  requireValue(
    (!required && !s) ||
      /^assets\/drain-(before|after)\.webp$/.test(s) ||
      (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) && s.length < 210000),
    "Choose a JPEG, PNG or WebP photo, or use the demo sample.",
  );
  return s;
}
function checkPoint(lat, lng) {
  requireValue(
    Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180,
    "Capture a valid location.",
  );
}
function current(db) {
  const s = db.session;
  return s && s.expires > Date.now() ? db.users.find((u) => u.id === s.user && u.active) : null;
}
function allowed(roleList, fn, write = false) {
  return transaction((db) => {
    const u = current(db);
    requireValue(u, "Sign in to continue.");
    requireValue(roleList.includes(u.role), "This account does not have access.");
    return fn(db, u);
  }, write);
}
function event(db, u, entity, action, note = "") {
  db.audit.push({ id: uid("EV"), entity, actor: u.id, action, note, time: now() });
}
function visible(w, u) {
  return (
    ["dm", "pmu", "reviewer"].includes(u.role) || w.office === u.office || w.owner === u.id
  );
}
function work(db, u, id) {
  const w = db.works.find((x) => x.id === id && !x.archived);
  requireValue(w && visible(w, u), "Work is unavailable to this office.");
  return w;
}
function version(row, v) {
  requireValue(row.version === Number(v), "This record changed. Reopen it and try again.");
}
function transition(db, u, w, stage, note) {
  w.stage = stage;
  w.updated = now();
  w.version++;
  event(db, u, w.id, stage, note);
}
function stageIn(w, permitted) {
  requireValue(permitted.includes(w.stage), "This action is unavailable at the current stage.");
}
function list(db, u) {
  return db.works.filter((w) => !w.archived && visible(w, u));
}
const readers = ["dm", "nodal", "pmu", "field", "reviewer"];
const pending = (w) => ["DM Assigned", "ATR Filed", "Returned"].includes(w.stage);
function activeReports(db) {
  return db.reports.filter((r) => r.due >= day(-6) && r.due <= day());
}
function logReport(db, w) {
  const existing = db.reports.find((r) => r.work === w.id && r.due === w.updateDue);
  if (existing) return;
  db.reports.push({
    id: uid("UP"),
    work: w.id,
    area: w.area,
    department: w.department,
    due: w.updateDue,
    date: day(),
    onTime: day() <= w.updateDue,
  });
}
function ranking(db, area) {
  const rows = activeReports(db).filter((r) => !area || r.area === area);
  return depts
    .map((department) => {
      const d = rows.filter((r) => r.department === department);
      const on = d.filter((r) => r.onTime).length;
      return {
        department,
        on,
        total: d.length,
        rate: d.length ? Math.round((100 * on) / d.length) : null,
      };
    })
    .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));
}
export function distanceMetres(a, b, c, d) {
  const rad = (n) => (n * Math.PI) / 180;
  const h =
    Math.sin(rad(c - a) / 2) ** 2 +
    Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return Math.round(12742000 * Math.asin(Math.min(1, Math.sqrt(h))));
}
export function checkinTime(instant) {
  const t = new Date(instant + 19800000);
  const seconds = t.getUTCHours() * 3600 + t.getUTCMinutes() * 60 + t.getUTCSeconds();
  return seconds <= 36000
    ? "On Time"
    : seconds <= 36900
      ? "Late - Grace Period"
      : "Pending Review";
}
function summary(db) {
  const r = activeReports(db),
    covered = new Set(r.map((x) => x.area)),
    open = db.works.filter((w) => !w.archived && pending(w)),
    ots = r.filter((x) => x.onTime).length;
  const a = db.attendance.filter((x) => x.date === day()),
    c = db.complaints.filter((x) => !x.archived && x.status !== "Closed");
  return {
    blocks: areas.slice(0, 7).filter((x) => covered.has(x)).length,
    ulbs: areas.slice(7).filter((x) => covered.has(x)).length,
    onTime: ots,
    due: r.length,
    rate: r.length ? Math.round((ots * 100) / r.length) : null,
    pending: open.length,
    overdue: open
      .filter((w) => w.deadline < day())
      .sort((a, b) => a.deadline.localeCompare(b.deadline)),
    attendance: a.filter((x) => x.status === "On Time").length,
    checkedIn: a.length,
    scheduled: db.users.filter((u) => u.active && u.scheduled).length,
    complaints: c.length,
    inquiry: c.filter((x) => x.status === "Awaiting review").length,
  };
}
function scopedRecord(db, u, type, id) {
  const row = db[type].find((r) => r.id === id && !r.archived);
  requireValue(row, "Record unavailable.");
  work(db, u, row.work);
  return row;
}
function recordData(db, u, type, p) {
  const w = work(db, u, p.work);
  requireValue(w.office === u.office, "This record belongs to another office.");
  const base = { work: w.id, title: textValue(p.title, "title", 120) };
  if (type === "tenders") {
    requireValue(["Open", "Closed"].includes(p.status), "Choose a tender status.");
    return {
      ...base,
      rules: textValue(p.rules, "tender rules"),
      deadline: dateValue(p.deadline),
      status: p.status,
    };
  }
  requireValue(
    ["Open", "Awaiting review", "Closed"].includes(p.status),
    "Choose an inquiry status.",
  );
  requireValue(
    db.users.some(
      (x) =>
        x.active &&
        x.role === "nodal" &&
        (x.office === w.office || x.id === w.owner) &&
        x.id === p.owner,
    ),
    "Choose an officer for this work.",
  );
  return {
    ...base,
    owner: p.owner,
    notes: textValue(p.notes, "inquiry findings"),
    status: p.status,
    before: imageValue(p.before, p.status === "Closed"),
    after: imageValue(p.after, p.status === "Closed"),
  };
}
function recordType(t) {
  requireValue(["tenders", "complaints"].includes(t), "Unknown register.");
  return t;
}
function documentValue(doc) {
  if (!doc) return null;
  const name = textValue(doc.name, "document filename", 120);
  requireValue(
    name.toLowerCase().endsWith(".pdf") &&
      typeof doc.data === "string" &&
      doc.data.length <= 350000 &&
      /^data:application\/pdf;base64,JVBERi0[A-Za-z0-9+/=]+$/.test(doc.data),
    "Choose a PDF up to 250 KB.",
  );
  return { name, data: doc.data };
}
function updateFields(p) {
  const progress = Number(p.progress);
  requireValue(
    p.progress !== "" && Number.isInteger(progress) && progress >= 0 && progress <= 100,
    "Completion must be between 0 and 100.",
  );
  return {
    progress,
    reason: textValue(p.reason, "progress or delay note"),
    before: imageValue(p.before, true),
    after: imageValue(p.after),
    document: documentValue(p.document),
  };
}
async function passwordRecord(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    key,
    256,
  );
  return { salt: Array.from(salt), hash: btoa(String.fromCharCode(...new Uint8Array(bits))) };
}
function legacyLogin(user) {
  return demoIds[user.role] === user.id;
}
export const api = {
  async lastLocalSave() {
    return lastSavedHere();
  },
  async demoAccounts() {
    return transaction((db) =>
      db.users
        .filter((u) => u.active && legacyLogin(u) && !db.credentials?.[u.id])
        .map((u) => ({ id: u.id, role: u.role, label: roles[u.role] })),
    );
  },
  async login({ id, password, otp }) {
    const loginId = String(id).trim().toUpperCase();
    const credential = await transaction((db) => db.credentials?.[loginId]);
    const candidate =
      credential && (await passwordRecord(password, new Uint8Array(credential.salt)));
    return transaction((db) => {
      const u = db.users.find((x) => x.id === loginId && x.active);
      const stored = db.credentials?.[loginId];
      const valid = stored
        ? candidate?.hash === stored.hash
        : u && legacyLogin(u) && password === "Hathras@Demo26";
      requireValue(u && valid, "Office ID or password was not accepted.");
      if (["dm", "pmu", "admin", "reviewer"].includes(u.role) && otp !== "246810") {
        if (otp) fail("The demo OTP is 246810.");
        return { requiresOtp: true };
      }
      db.session = { user: u.id, expires: Date.now() + 8 * 3600000 };
      event(db, u, u.id, "Signed in");
      return { user: u };
    }, true);
  },
  async me() {
    return transaction((db) => current(db));
  },
  async logout() {
    return transaction((db) => {
      const u = current(db);
      if (u) event(db, u, u.id, "Signed out");
      db.session = null;
      return { ok: true };
    }, true);
  },
  async getDashboardSummary() {
    return allowed(["dm", "pmu"], (db) => summary(db));
  },
  async rankings(area = "") {
    return allowed(["dm", "pmu"], (db) => ranking(db, area));
  },
  async pins() {
    return allowed(["dm"], (db) =>
      db.works
        .filter((w) => !w.archived)
        .map(({ id, title, area, stage, lat, lng, deadline }) => ({
          id,
          title,
          area,
          stage,
          lat,
          lng,
          overdue: !!deadline && deadline < day() && stage !== "Closed",
        })),
    );
  },
  async works() {
    return allowed(readers, list);
  },
  async detail(id) {
    return allowed(readers, (db, u) => {
      const w = work(db, u, id);
      return {
        work: w,
        history: db.audit.slice(db.auditOffset || 0).filter((e) => e.entity === id),
        atrs: db.atrs.filter((a) => a.work === id),
        inspections: db.inspections.filter((i) => i.work === id && i.receipt),
        officers: db.users
          .filter(
            (n) =>
              n.active &&
              n.role === "nodal" &&
              (u.role === "dm" || n.office === w.office || n.id === w.owner),
          )
          .map(({ id, name, office }) => ({ id, name, office })),
      };
    });
  },
  async createWork(p) {
    return allowed(
      ["nodal"],
      (db, u) => {
        const id = textValue(p.id, "work ID", 24).toUpperCase();
        requireValue(/^[A-Z]{2,6}-[0-9]{2,8}$/.test(id), "Use a work ID such as MR-042.");
        requireValue(!db.works.some((w) => w.id === id), "That work ID already exists.");
        const o = db.offices.find((x) => x.id === u.office);
        requireValue(depts.includes(p.department), "Choose a department.");
        const w = {
          id,
          title: textValue(p.title, "title", 120),
          department: p.department,
          area: o.area,
          office: o.id,
          lat: o.lat,
          lng: o.lng,
          stage: "Submitted",
          owner: "",
          deadline: "",
          updateDue: dateValue(p.updateDue),
          updated: now(),
          version: 1,
          ...updateFields(p),
        };
        db.works.push(w);
        logReport(db, w);
        event(db, u, id, "Submitted", w.reason);
        return w;
      },
      true,
    );
  },
  async updateWork(id, p) {
    return allowed(
      ["nodal"],
      (db, u) => {
        const w = work(db, u, id);
        requireValue(w.office === u.office, "Another office owns this record.");
        version(w, p.version);
        stageIn(w, ["Submitted", "Update returned", "PMU Verified"]);
        Object.assign(w, updateFields(p));
        transition(db, u, w, "Submitted", w.reason);
        logReport(db, w);
        return w;
      },
      true,
    );
  },
  async archiveWork(id, v) {
    return allowed(
      ["nodal"],
      (db, u) => {
        const w = work(db, u, id);
        version(w, v);
        stageIn(w, ["Submitted", "Update returned"]);
        requireValue(
          w.office === u.office &&
            !db.inspections.some((i) => i.work === id) &&
            !["complaints", "tenders"].some((t) =>
              db[t].some((r) => r.work === id && !r.archived),
            ),
          "Resolve linked records first.",
        );
        w.archived = true;
        event(db, u, id, "Work archived");
        return { ok: true };
      },
      true,
    );
  },
  async verify(id, p) {
    return allowed(
      ["pmu"],
      (db, u) => {
        const w = work(db, u, id);
        version(w, p.version);
        stageIn(w, ["Submitted"]);
        requireValue(["verify", "return"].includes(p.decision), "Choose a decision.");
        const note = textValue(p.remarks, "verification remarks");
        if (p.decision === "verify")
          requireValue(
            w.before || w.after || db.inspections.some((i) => i.work === id && i.receipt),
            "Site evidence is required before verification.",
          );
        transition(
          db,
          u,
          w,
          p.decision === "verify" ? "PMU Verified" : "Update returned",
          note,
        );
        return w;
      },
      true,
    );
  },
  async assign(id, p) {
    return allowed(
      ["dm"],
      (db, u) => {
        const w = work(db, u, id);
        version(w, p.version);
        stageIn(w, ["PMU Verified", "DM Assigned", "Returned"]);
        requireValue(
          db.users.some((n) => n.id === p.owner && n.active && n.role === "nodal"),
          "Choose an eligible officer.",
        );
        const deadline = dateValue(p.deadline);
        requireValue(deadline >= day(), "Set today or a future deadline.");
        w.owner = p.owner;
        w.deadline = deadline;
        transition(
          db,
          u,
          w,
          "DM Assigned",
          p.owner + " · Due " + deadline + " · " + textValue(p.direction, "direction"),
        );
        return w;
      },
      true,
    );
  },
  async submitATR(id, p) {
    return allowed(
      ["nodal"],
      (db, u) => {
        const w = work(db, u, id);
        version(w, p.version);
        stageIn(w, ["DM Assigned", "Returned"]);
        requireValue(w.owner === u.id, "Only the assigned officer can file this ATR.");
        const a = {
          id: uid("ATR"),
          work: id,
          maker: u.id,
          report: textValue(p.report, "action taken"),
          photo: imageValue(p.photo, true),
          status: "ATR Filed",
          remarks: "",
          created: now(),
        };
        db.atrs.push(a);
        w.after = a.photo;
        transition(db, u, w, "ATR Filed", a.report);
        return a;
      },
      true,
    );
  },
  async reviewATR(atrId, p) {
    return allowed(
      ["reviewer"],
      (db, u) => {
        const a = db.atrs.find((x) => x.id === atrId);
        requireValue(a && a.status === "ATR Filed", "This ATR is unavailable.");
        requireValue(a.maker !== u.id, "A different reviewer must decide an ATR you filed.");
        const w = work(db, u, a.work);
        version(w, p.version);
        stageIn(w, ["ATR Filed"]);
        requireValue(["approve", "return"].includes(p.decision), "Choose a review decision.");
        if (p.decision === "approve") imageValue(a.photo, true);
        a.remarks = textValue(p.remarks, "review remarks");
        a.status = p.decision === "approve" ? "Reviewer Approved" : "Returned";
        transition(db, u, w, a.status, a.remarks);
        if (p.decision === "approve") transition(db, u, w, "Closed", "Approved ATR " + a.id);
        return w;
      },
      true,
    );
  },
  async records(type) {
    return allowed(["dm", "pmu", "nodal"], (db, u) =>
      db[recordType(type)].filter(
        (r) => !r.archived && list(db, u).some((w) => w.id === r.work),
      ),
    );
  },
  async record(type, id) {
    return allowed(["dm", "pmu", "nodal"], (db, u) =>
      scopedRecord(db, u, recordType(type), id),
    );
  },
  async saveRecord(type, id, p) {
    return allowed(
      ["nodal"],
      (db, u) => {
        recordType(type);
        const r = id
          ? scopedRecord(db, u, type, id)
          : { id: uid(type === "tenders" ? "TN" : "GR"), version: 0 };
        if (id) {
          version(r, p.version);
          requireValue(
            work(db, u, r.work).office === u.office && p.work === r.work,
            "Work linkage is fixed.",
          );
        }
        Object.assign(r, recordData(db, u, type, p));
        r.version++;
        if (!id) db[type].push(r);
        event(db, u, r.work, (id ? "Updated " : "Created ") + type, r.id + " · " + r.status);
        return r;
      },
      true,
    );
  },
  async archiveRecord(type, id, v) {
    return allowed(
      ["nodal"],
      (db, u) => {
        const r = scopedRecord(db, u, recordType(type), id);
        requireValue(work(db, u, r.work).office === u.office, "Office access required.");
        version(r, v);
        r.archived = true;
        event(db, u, r.work, "Archived " + type, id);
        return { ok: true };
      },
      true,
    );
  },
  async attendance() {
    return allowed(["dm", "nodal", "field", "reviewer"], (db, u) => {
      const rows = db.attendance.filter(
        (a) => ["dm", "reviewer"].includes(u.role) || a.user === u.id,
      );
      return {
        office: db.offices.find((o) => o.id === u.office),
        rows: rows.map(({ id, user, office, date, time, status, distance }) => ({
          id,
          user,
          office,
          date,
          time,
          status,
          distance: u.role === "reviewer" ? distance : undefined,
        })),
        clock: checkinTime(Date.now()),
      };
    });
  },
  async attendanceEvidence(id) {
    return allowed(["reviewer"], (db) => {
      const row = db.attendance.find((a) => a.id === id);
      requireValue(row, "Entry unavailable.");
      return row;
    });
  },
  async markAttendance(p) {
    return allowed(
      ["nodal", "field"],
      (db, u) => {
        requireValue(u.scheduled, "This account is outside the check-in roster.");
        requireValue(
          !db.attendance.some((a) => a.user === u.id && a.date === day()),
          "You have already checked in today.",
        );
        const o = db.offices.find((x) => x.id === u.office);
        requireValue(
          ["GPS", "Demo inside", "Demo outside"].includes(p.mode),
          "Select a location method.",
        );
        const lat =
            p.mode === "GPS" ? p.lat : o.lat + (p.mode === "Demo inside" ? 42 : 350) / 111195,
          lng = p.mode === "GPS" ? p.lng : o.lng;
        checkPoint(lat, lng);
        const distance = distanceMetres(o.lat, o.lng, lat, lng);
        requireValue(
          distance <= o.radius,
          "Outside the office boundary. Check-in was not recorded.",
        );
        requireValue(
          ["Live camera", "Uploaded file", "Demo sample"].includes(p.source),
          "Capture a selfie.",
        );
        const time = now();
        const row = {
          id: uid("ATT"),
          user: u.id,
          office: u.office,
          date: day(),
          time,
          status: checkinTime(Date.parse(time)),
          distance,
          lat,
          lng,
          mode: p.mode,
          selfie: imageValue(p.selfie, true),
          source: p.source,
        };
        db.attendance.push(row);
        event(db, u, row.id, "Attendance recorded", row.status);
        return { id: row.id, status: row.status, time };
      },
      true,
    );
  },
  async fieldMode() {
    return allowed(["field"], (db, u) => ({ offline: !!db.fieldModes?.[u.id] }));
  },
  async setFieldMode(offline) {
    return allowed(
      ["field"],
      (db, u) => {
        db.fieldModes ??= {};
        db.fieldModes[u.id] = !!offline;
        return { offline: !!offline };
      },
      true,
    );
  },
  async recordPrint(entity) {
    return allowed(
      ["pmu", "dm", "nodal", "reviewer"],
      (db, u) => {
        if (entity === "DISTRICT-BRIEF") requireValue(u.role === "pmu", "PMU access required.");
        else work(db, u, entity);
        event(db, u, entity, "Print requested");
        return { ok: true };
      },
      true,
    );
  },
  async inspections() {
    return allowed(["field"], (db, u) => db.inspections.filter((i) => i.user === u.id));
  },
  async submitInspection(p) {
    return allowed(
      ["field"],
      (db, u) => {
        const w = work(db, u, p.work);
        const key = textValue(p.key, "draft ID", 80);
        const existing = db.inspections.find((i) => i.user === u.id && i.key === key);
        if (existing) return existing;
        checkPoint(p.lat, p.lng);
        requireValue(
          ["GPS", "Demo site"].includes(p.mode) && typeof p.matches === "boolean",
          "Complete the location check.",
        );
        requireValue(
          ["Pending", "In progress", "Complete"].includes(p.status),
          "Choose work status.",
        );
        requireValue(
          Array.isArray(p.photos) && p.photos.length >= 1 && p.photos.length <= 5,
          "Attach one to five photos.",
        );
        const item = {
          key,
          work: w.id,
          user: u.id,
          created: now(),
          lat: p.lat,
          lng: p.lng,
          mode: p.mode,
          matches: p.matches,
          status: p.status,
          notes: textValue(p.notes, "site observations"),
          photos: p.photos.map((s) => imageValue(s, true)),
          receipt: p.offline ? null : uid("RCPT"),
        };
        db.inspections.push(item);
        event(
          db,
          u,
          w.id,
          item.receipt ? "Inspection received" : "Inspection draft saved",
          item.receipt || key,
        );
        return item;
      },
      true,
    );
  },
  async syncInspections() {
    return allowed(
      ["field"],
      (db, u) => {
        const rows = db.inspections.filter((i) => i.user === u.id && !i.receipt);
        for (const i of rows) {
          work(db, u, i.work);
          i.receipt = uid("RCPT");
          event(db, u, i.work, "Inspection received", i.receipt);
        }
        return rows;
      },
      true,
    );
  },
  async saveAccount(existingId, p) {
    const actor = await allowed(["admin"], (_db, u) => u.id);
    const password = p.password ?? "";
    requireValue(
      typeof password === "string" &&
        (!password || (password.length >= 12 && password.length <= 128)),
      "Use a password of 12 to 128 characters.",
    );
    const credential = password ? await passwordRecord(password) : null;
    return allowed(
      ["admin"],
      (db, u) => {
        requireValue(actor === u.id, "Session changed. Reopen the form.");
        const id = textValue(existingId ?? p.id, "login ID", 32).toUpperCase();
        requireValue(
          /^[A-Z0-9][A-Z0-9-]{2,31}$/.test(id),
          "Use 3–32 letters, digits or hyphens for the login ID.",
        );
        const target = db.users.find((row) => row.id === id);
        if (existingId) {
          requireValue(target, "Account unavailable.");
          requireValue(
            (target.version ?? 0) === p.version,
            "Account changed. Reopen the form.",
          );
        } else requireValue(!target, "This login ID already exists.");
        requireValue(Object.hasOwn(roles, p.role), "Choose a valid role.");
        const office = db.offices.find((o) => o.id === p.office);
        requireValue(office, "Choose an existing office.");
        requireValue(typeof p.active === "boolean", "Choose an account status.");
        requireValue(
          u.id !== id || (p.active && p.role === "admin"),
          "Use another administrator to change your own access.",
        );
        const hasLogin =
          target && (db.credentials?.[id] || (legacyLogin(target) && target.role === p.role));
        requireValue(
          credential || hasLogin || (target && !p.active),
          "Set a password to enable this login.",
        );
        const name = textValue(p.name, "display name", 100);
        const group =
          { dm: "District Magistrate", admin: "Administration", pmu: "PMU", field: "PMU" }[
            p.role
          ] ?? office.group;
        const account = {
          ...target,
          id,
          name,
          role: p.role,
          office: office.id,
          group,
          active: p.active,
          scheduled:
            ["field", "nodal"].includes(p.role) &&
            (target?.role === p.role ? target.scheduled : true),
          version: (target?.version ?? 0) + 1,
        };
        if (target?.role !== p.role) delete account.duty;
        if (target) Object.assign(target, account);
        else db.users.push(account);
        if (credential) {
          db.credentials ??= {};
          db.credentials[id] = credential;
        }
        event(
          db,
          u,
          id,
          existingId ? "Account updated" : "Account created",
          roles[p.role] +
            " · " +
            office.id +
            " · " +
            (p.active ? "Active" : "Disabled") +
            (credential ? " · Password set" : ""),
        );
        return account;
      },
      true,
    );
  },
  async directory() {
    return allowed(["admin"], (db) => ({
      users: db.users.map((u) => ({
        ...u,
        loginReady: Boolean(db.credentials?.[u.id] || legacyLogin(u)),
      })),
      offices: db.offices,
    }));
  },
  async audit() {
    return allowed(["admin"], (db) => db.audit.slice().reverse());
  },
  async reset() {
    return allowed(
      ["admin"],
      (db, u) => {
        const history = db.audit,
          session = db.session,
          fresh = seed();
        const offset = history.length;
        fresh.audit.forEach((e) => (e.id = uid("EV")));
        Object.assign(db, fresh, {
          session: fresh.users.some((a) => a.id === u.id && a.role === "admin")
            ? session
            : null,
          credentials: {},
          fieldModes: {},
          auditOffset: offset,
          audit: history.concat(fresh.audit),
        });
        event(
          db,
          u,
          "DEMO",
          "Demo data reset",
          "Operational records restored to their starting values.",
        );
        return { ok: true };
      },
      true,
    );
  },
};
