// All names, positions, geographic points and performance records are demonstration fixtures.
export const roles = {
  dm: "District Magistrate",
  nodal: "Nodal Officer",
  pmu: "PMU Analyst",
  field: "Field Executive",
  reviewer: "Designated Reviewer",
  admin: "Portal Administrator",
};
export const demoIds = {
  dm: "DM-001",
  nodal: "NO-024",
  pmu: "PMU-002",
  field: "FE-001",
  reviewer: "RV-001",
  admin: "AD-001",
};
export const areas = [
  "Mursan Block",
  "Hathras Block",
  "Sadabad Block",
  "Sahpau Block",
  "Sikandra Rao Block",
  "Hasayan Block",
  "Sasni Block",
  "Hathras Nagar Palika",
  "Sikandra Rao Nagar Palika",
  "Sadabad Nagar Panchayat",
  "Sahpau Nagar Panchayat",
  "Mursan Nagar Panchayat",
  "Hathras Nagar Panchayat",
  "Sasni Nagar Panchayat",
  "Mendu Nagar Panchayat",
  "Purdilnagar Nagar Panchayat",
];
export const depts = ["Basic Education", "Health", "Rural Development", "Public Works"];
export const points = [
  [27.577, 77.941],
  [27.61, 78.064],
  [27.437, 78.039],
  [27.381, 78.146],
  [27.69, 78.382],
  [27.601, 78.25],
  [27.703, 78.084],
  [27.596, 78.048],
  [27.683, 78.375],
  [27.432, 78.035],
  [27.374, 78.138],
  [27.572, 77.938],
  [27.598, 78.245],
  [27.7, 78.078],
  [27.6, 78.102],
  [27.65, 78.18],
];
export function day(offset = 0, instant = Date.now()) {
  return new Date(instant + offset * 86400000 + 19800000).toISOString().slice(0, 10);
}
export function seed() {
  const offices = Array.from({ length: 88 }, (_, i) => ({
    id: "O" + String(i + 1).padStart(2, "0"),
    name:
      i < 16
        ? areas[i] + " office"
        : i < 20
          ? depts[i - 16] + " nodal office"
          : "Reporting office " + (i + 1),
    group: i < 20 ? "District nodal" : "Office lead",
    area: areas[i % 16],
    lat: points[i % 16][0],
    lng: points[i % 16][1],
    radius: 100 + (i % 3) * 50,
  }));
  const users = offices.map((o, i) => ({
    id: i === 0 ? "NO-024" : i === 1 ? "RV-001" : "OF-" + String(i + 1).padStart(3, "0"),
    name: i === 0 ? "Ananya Singh" : i === 1 ? "Ravi Sharma" : "Office lead " + (i + 1),
    role: i === 1 ? "reviewer" : "nodal",
    office: o.id,
    group: o.group,
    active: true,
    scheduled: (i >= 2 && i < 20) || i === 0,
  }));
  const pmuDuties = [
    "Project director",
    "MIS analyst",
    "Data analyst",
    "IT executive",
    "Technical executive",
    "Field coordinator",
    "Field coordinator",
    "Field executive",
    "Field executive",
  ];
  pmuDuties.forEach((d, i) =>
    users.push({
      id: i === 7 ? "FE-001" : "PMU-" + String(i + 1).padStart(3, "0"),
      name: i === 1 ? "Ira Verma" : i === 7 ? "Aman Kumar" : d + " " + (i + 1),
      role: i >= 7 ? "field" : "pmu",
      office: "O01",
      group: "PMU",
      active: true,
      scheduled: i === 7,
      duty: d,
    }),
  );
  users.push(
    ...[
      ["DM-001", "District Magistrate", "dm"],
      ["AD-001", "Portal Administrator", "admin"],
      ["AD-002", "Alternate Administrator", "admin"],
    ].map(([id, name, role]) => ({
      id,
      name,
      role,
      office: "O17",
      group: role === "dm" ? "District Magistrate" : "Administration",
      active: true,
      scheduled: false,
    })),
  );
  const titles = [
    "Drain cover repair",
    "Water point check",
    "School wall repair",
    "Lane drain cover replacement",
    "Clinic roof maintenance",
    "Community toilet repair",
    "Classroom painting",
    "Streetlight restoration",
    "Ward drain cleaning",
    "Water tank inspection",
    "Pavement resurfacing",
    "Drain outlet clearing",
    "Hand pump repair",
    "School gate renewal",
    "Ward lane repair",
    "Road culvert inspection",
  ];
  const codes = [
    "MR-024",
    "HT-018",
    "SA-011",
    "SP-014",
    "SR-021",
    "HY-012",
    "SS-016",
    "HN-031",
    "SN-008",
    "SB-019",
    "SU-022",
    "MU-026",
    "HU-013",
    "SU-034",
    "MN-015",
    "UL-009",
  ];
  const stages = [
    "DM Assigned",
    "DM Assigned",
    "DM Assigned",
    "ATR Filed",
    "DM Assigned",
    "Returned",
    "ATR Filed",
    "DM Assigned",
    "PMU Verified",
    "Submitted",
    "Submitted",
    "PMU Verified",
    "Submitted",
    "Closed",
    "PMU Verified",
    "Submitted",
  ];
  const works = titles.map((title, i) => ({
    id: codes[i],
    title,
    office: offices[i].id,
    area: areas[i],
    department: depts[[2, 1, 0, 3][i % 4]],
    lat: points[i][0],
    lng: points[i][1],
    stage: stages[i],
    progress: i === 0 ? 80 : stages[i] === "Closed" ? 100 : 55 + (i % 9) * 5,
    reason:
      i === 0
        ? "Two drain covers required replacement."
        : "Site team coordinating the remaining work.",
    before: i === 0 ? "assets/drain-before.webp" : "",
    after: i === 0 ? "assets/drain-after.webp" : "",
    owner: i < 8 || i === 13 ? users[i === 1 ? 0 : i].id : "",
    deadline: i < 8 ? day(i < 3 ? i - 3 : 2 + i) : "",
    updateDue: day(2),
    updated: new Date().toISOString(),
    version: 1,
  }));
  works.push({
    ...works[0],
    id: "MR-032",
    title: "Village lane drainage",
    stage: "Submitted",
    progress: 60,
    owner: "",
    deadline: "",
    before: "assets/drain-before.webp",
    after: "",
  });
  const reports = Array.from({ length: 50 }, (_, i) => {
    const group = i < 20 ? 0 : i < 30 ? 1 : i < 40 ? 2 : 3;
    const batch = i - [0, 20, 30, 40][group];
    const pool = works.slice(0, 16).filter((w) => w.department === depts[group]);
    const w = pool[batch % pool.length],
      due = day(-1 - Math.floor(batch / pool.length));
    const onTime = ![29, 38, 39, 47, 48, 49].includes(i);
    return {
      id: "UP-" + (100 + i),
      work: w.id,
      area: w.area,
      department: w.department,
      due,
      onTime,
      date: onTime ? due : day(1, Date.parse(due)),
    };
  });
  const atrs = [3, 5, 6, 13].map((n, i) => ({
    id: "ATR-" + (100 + i),
    work: works[n].id,
    maker: n === 6 ? "RV-001" : works[n].owner,
    report: "Site team completed the recorded items and attached the completion note.",
    photo: n === 3 ? "assets/drain-after.webp" : "",
    status: works[n].stage,
    remarks: n === 5 ? "Add a dated site photograph." : "",
    created: new Date().toISOString(),
  }));
  const complaints = Array.from({ length: 6 }, (_, i) => ({
    id: "GR-" + (201 + i),
    work: works[i].id,
    title: [
      "Missing drain covers",
      "Low water pressure",
      "Damaged boundary wall",
      "Roadside debris",
      "Clinic roof seepage",
      "Toilet water supply",
    ][i],
    owner: users[i === 1 ? 0 : i].id,
    notes:
      i === 0
        ? "Two missing covers recorded at the lane entrance."
        : "Office inquiry in progress.",
    status: i < 2 ? "Awaiting review" : "Open",
    before: works[i].before,
    after: works[i].after,
    version: 1,
  }));
  const tenders = [0, 2, 7].map((n, i) => ({
    id: "TN-" + (110 + i),
    work: works[n].id,
    title: ["Drain slab supply", "Boundary wall materials", "Ward lighting maintenance"][i],
    rules: "Ten-day response period. Technical inspection required.",
    deadline: day([2, -1, 8][i]),
    status: "Open",
    version: 1,
  }));
  const attendance = users
    .filter((u) => u.scheduled && !["NO-024", "FE-001"].includes(u.id))
    .map((u, i) => ({
      id: "ATT-" + i,
      user: u.id,
      office: u.office,
      date: day(),
      time: day() + "T09:" + String(20 + i).padStart(2, "0") + ":00+05:30",
      status: "On Time",
      distance: 42,
      lat: offices[i].lat,
      lng: offices[i].lng,
      mode: "Demo inside",
      selfie: "",
      source: "Seed",
    }));
  const audit = [];
  for (const w of works) {
    const events = ["Submitted"];
    if (w.stage !== "Submitted") events.push("PMU Verified");
    if (w.owner) events.push("DM Assigned");
    if (["ATR Filed", "Returned", "Closed"].includes(w.stage)) events.push("ATR Filed");
    if (w.stage === "Returned") events.push("Returned");
    if (w.stage === "Closed") events.push("Reviewer Approved", "Closed");
    events.forEach((action, i) =>
      audit.push({
        id: "EV-" + (audit.length + 1),
        entity: w.id,
        action,
        actor: [
          "Office lead",
          "PMU-002",
          "DM-001",
          atrs.find((a) => a.work === w.id)?.maker || w.owner,
          "RV-001",
          "RV-001",
        ][i],
        time: day(-9 + i) + "T05:00:00Z",
        note: "Illustrative opening record.",
      }),
    );
  }
  return {
    schema: 1,
    session: null,
    offices,
    users,
    works,
    reports,
    atrs,
    complaints,
    tenders,
    attendance,
    inspections: [],
    audit,
  };
}
