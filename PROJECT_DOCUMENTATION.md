# District Management & Monitoring System Hathras

A static, six-role demonstration for the Office of the District Magistrate. It opens at officer sign-in. All accounts, attendance entries, work positions and site evidence are illustrative. The district proposal estimates 88 reporting offices. The district would confirm its office roster before a pilot.

## Present it locally

1. Extract the entire ZIP and open the folder containing `index.html`.
2. In a terminal in that folder, run `python -m http.server 8000 --bind 127.0.0.1`. On Windows with the Python launcher, `py -m http.server 8000 --bind 127.0.0.1` also works.
3. Open [the local portal](http://127.0.0.1:8000). ES modules require an HTTP origin. Keep the terminal open and press Ctrl+C when finished.
4. Expand **Demo Quick-Fill** and select **District Magistrate**. Use the sign-out icon next to the account in the navigation. On a phone or tablet, open the menu first.
5. Keep the same browser profile and origin as you change roles. Every role sees the results of the earlier steps. Admin → **Reset Demo Data** restores the opening operational figures.

There is no build step, npm install or remote authentication dependency. Leaflet, the login illustration and sample evidence ship locally. OpenStreetMap background tiles and Google Fonts use the network. With unavailable tiles, the map retains its pins, coordinate grid and site selector. A system sans-serif covers unavailable fonts. For testing on a separate phone, use an HTTPS deployment for camera and GPS permissions.

## Demo accounts

The six initial presentation accounts use the demonstration password `Hathras@Demo26`. Enter the six-digit code `246810` when the manual login prompts for it. Quick-Fill completes the same mock login in one click. The other 94 initial directory entries can be provisioned by setting a password.

| Role | Office ID | Example duty | Simulated OTP |
|---|---|---|---|
| District Magistrate | DM-001 | Inspect overdue cases, review the district and direct an officer | Yes |
| Nodal Officer | NO-024 | Mursan office updates, responsible-officer ATRs, inquiries and attendance | No |
| PMU Analyst | PMU-002 | Verify or return an update and prepare the district review brief | Yes |
| Field Executive | FE-001 | Capture inspections and mark attendance at the Mursan office | No |
| Designated Reviewer | RV-001 | Approve or return filed ATRs and inspect attendance evidence | Yes |
| Portal Administrator | AD-001 | Inspect the directory, view audit events and reset demo records | Yes |

The 100 accounts represent 20 district nodal offices, 68 other office leads, nine PMU members, one DM and two administrators. An existing office lead holds the reviewer duty. Block and ULB leads are office accounts within the 88. The assigned officer is the named owner on a work record. These duties account for the eight role descriptions in the deck and the six sign-in personas in the brief.

## Add an officer and give them access

1. Sign in as **Portal Administrator**, open **User directory**, and select **Add user**.
2. Enter the officer’s full name and a unique login ID (3–32 letters, digits or hyphens). Select one of the six roles, the reporting office and **Active** status.
3. Enter a password of 12–128 characters or choose **Generate password**. Record it for private handoff before selecting **Create user**. The directory shows the resulting login status.
4. Sign out. The officer enters that ID and password on the regular sign-in form. The assigned role controls the landing page and actions. Privileged roles also receive the existing demo OTP prompt.
5. Select **Manage** on any directory row to change the role, office, status or password. IDs stay fixed so ATR authorship and audit references survive changes. A blank password field keeps an existing credential. Provision a row marked **Needs password** by setting a password. **Disabled** blocks subsequent login. Admins need a different admin to disable or demote their own account.

Custom credentials use a per-account salt and PBKDF2 verifier via browser Web Crypto. Quick-Fill lists only original active presentation accounts that still use their original role and demonstration credentials. Custom accounts work within the same browser profile and origin. **Reset Demo Data** restores the initial directory and removes custom credentials. Account creation and changes appear in the audit log with actor, target, role, office and status. Password values are excluded.

## Five-minute meeting walkthrough

1. **DM.** Read the reporting position and the three overdue alerts. Select Mursan Block in the ranking filter. Open **MR-024** from the alert, inspect both photographs and the timeline, and give **NO-024** a direction and a new deadline. The overdue count decreases as soon as the assignment is saved.
2. **Nodal Officer.** Open MR-024 in the works register. Describe the action taken, add completion evidence and file the ATR. Open Public grievances to inspect the linked drain-cover inquiry. Closing an inquiry requires both before and after evidence.
3. **Designated Reviewer.** Open MR-024. Return it with a correction remark. Sign in again as the nodal officer, revise the report and refile. Use the reviewer account to approve it. Approval and closure create separate audit events in one transaction. In the opening fixture **SS-016** demonstrates the maker-checker block for an ATR filed by the current reviewer under a previous duty.
4. **DM.** Confirm that pending ATRs decreased and search the works register for the closed record. Open a site using a map marker or the site selector.
5. **PMU Analyst.** Open **MR-032** in the verification queue. Check its photo, record remarks and verify it. The DM can now assign that work. Returning an update instead makes it available to its nodal office for correction. The district review brief supports printing.
6. **Field Executive.** In Site inspections, turn on **Offline Mode**, choose MR-024, select **Use demo site**, record the location match and work status, enter observations and choose a sample photo or upload up to five. Save the draft, then turn Offline Mode off. A receipt replaces the draft indicator.
7. **Attendance.** Under the field or nodal account, choose the simulated 350 m location and take a live selfie or use the labelled sample. Check-in is blocked. Choose the 42 m location and submit again. The register gains one entry. Only an on-time result increments the on-time numerator. The dashboard’s checked-in count reflects every accepted arrival.
8. **Administrator.** Search for the work ID in the activity log. Reset the demo when the meeting ends. The reset retains the audit trail and signs the administrator into the fresh operational dataset.

## Slide-by-slide implementation map

| Slide | Source subject | Where to demonstrate it |
|---:|---|---|
| 1 | Integrated district management and monitoring | Branded officer sign-in and executive dashboard. The login illustration comes from the supplied deck. |
| 2 | Coverage, reporting offices and accounts | Seven rural blocks, nine ULBs, area filtering and the account directory. The office roster is an illustrative allocation. |
| 3 | Six reporting challenges and pilot targets | Unique work references, required fields, evidence checks, deadlines, assigned owners, geotagged visits and on-time reporting. Targets are pilot criteria. |
| 4 | Departmental update through ATR closure | Submit → verify → assign → file → approve → close. Both PMU and reviewer correction loops retain their decisions. |
| 5 | Portal roles and separation of duties | Six role-specific workspaces, office scoping and an author identity check on every ATR review. |
| 6 | Mursan data flow | MR-024 joins its work register, directions, site inspections, ATR versions and dated activity history. |
| 7 | Architecture and security controls | Browser UI, async adapter, dedicated storage, mock privileged login and restricted evidence views. The backend specification covers server enforcement, backup and restore. |
| 8 | DM dashboard | Six live KPIs, four department rankings, three overdue ATRs and the interactive GIS site map. |
| 9 | Office and field evidence | Completion percentage, delay notes, optional PDF, site images, location match, observed condition and draft receipts. |
| 10 | Works, tenders and complaints | Work-linked registers, approaching and delayed deadlines, named complaint officer, inquiry findings, before/after evidence and printable review records. |
| 11 | Three attendance options | The request combines the deck’s three pilot alternatives into one check-in. Device GPS, live camera and the office start time are demonstrated together. |
| 12 | 100 named accounts | Directory grouping, nine PMU positions and reviewer designation within existing headcount. |
| 13 | Eight-week pilot | Mursan and Hathras Nagar Palika records, timeliness, overdue alerts, approved closures and field receipts supply examples for the proposed 20-user pilot. Historical baseline comparison, visit scheduling and pilot acceptance need real records. |
| 14 | Indicative ₹3 lakh year-one budget | Planning context only. The deck allocates ₹2.10 lakh to development and ₹0.90 lakh to operations, including estimated GST. The demo makes no expenditure or procurement commitments. |
| 15 | Risks and responsible leads | Duplicate prevention, correction reasons, draft recovery, evidence permissions, guarded writes and a retained event history. |
| 16 | Approval for scoping | A runnable review prototype and a backend handoff. District-wide rollout, payments and household QR services remain future decisions in the proposal. |

## What the figures mean

- **Blocks and ULBs reporting** count distinct rural and urban areas with a report in the rolling seven-day due-date window, including today in India Standard Time. Repeated reports from one area count once.
- **On-time updates** start at 44/50 or 88%. The opening department rates are Basic Education 20/20, Health 9/10, Rural Development 8/10 and Public Works 7/10. Rates use the selected area’s records. A department without a denominator displays “No data.” Green starts at 90%, amber at 75%, and lower results use crimson.
- The mock records one reporting obligation per work and due date. Saving an edit for the same obligation retains the original timeliness result. A real backend should create obligations in advance to include missed reports. The spec includes the scheduling table for this purpose.
- **Pending ATRs** count assigned, filed and returned actions. Three of the opening eight are overdue. Expiry compares the action date with today in IST, so the due date itself is still within deadline.
- **Attendance** starts at 18 on time out of 20 scheduled staff. Seed records use the initialization date. One row per user per IST date is permitted. At 10:00:00 or earlier the result is On Time. Through 10:15:00 it is Late - Grace Period. Later arrivals are Pending Review. Missing, late or out-of-bound readings never automatically record an absence.
- **Open complaints** initially total six, including two awaiting review. Closing or archiving a complaint removes it from the open count.
- **Tender flags** use a three-calendar-day warning window, including the closing date. An open tender past its due date appears in red. The grace period and tender warning window are configurable policy choices for the pilot.

## Architecture and file inventory

| File | Responsibility |
|---|---|
| `index.html` | Entry point, fonts, local map library, styles, live status region, skip link and native detail dialog. |
| `css/variables.css` | Approved colours, typography, base elements and focus style. |
| `css/layout.css` | Sign-in composition, workspace shell, sidebar, KPI columns and panel layout. |
| `css/components.css` | Forms, tables, status pills, pins, evidence previews, timelines and drawers. |
| `css/responsive.css` | Breakpoints, touch controls, responsive tables, off-canvas navigation and print output. |
| `js/seed-data.js` | Roles, account IDs, office geography, IST dates and reproducible synthetic fixtures. |
| `js/store.js` | Versioned localStorage state, simulated latency, read/validate/commit and same-origin write locking. |
| `js/api.js` | Sole application data adapter. Implements session checks, role/office scope, validation, aggregates, workflow transitions, receipts and audit append. |
| `js/auth.js` | Manual login, password visibility, OTP challenge and the six one-click demo entries. |
| `js/router.js` | Hash routes, permitted navigation, default role landing page, session refresh and cleanup of cameras, maps and listeners. |
| `js/ui.js` | Shared escaping, accessible controls, notifications, forms, compressed thumbnails, image preview, timestamp stamping and GPS helpers. |
| `js/dashboard.js` | Executive KPIs, area ranking, overdue records, Leaflet map and printable PMU brief. |
| `js/works.js` | Work search and details, office updates, PDF attachments, tender and grievance registers, PMU queue, assignment and ATR decisions. |
| `js/attendance.js` | Time, GPS and selfie collection, simulated positions, file/sample fallback, staff history and reviewer evidence. |
| `js/inspections.js` | Site checklist, work reference, up to five photos, local drafts, network detection and sync receipts. |
| `js/admin.js` | Account creation, credential setup and replacement, role and office assignment, enable/disable controls, audit viewer and confirmed demo reset. |
| `assets/mark.svg` | Original civic-building navigation mark. |
| `assets/district-review.webp` | Local illustration from the supplied proposal, optimized for the sign-in screen. |
| `assets/drain-before.webp`, `assets/drain-after.webp` | Simulated evidence generated with built-in ImageGen. The prompt requested two matching documentary views of a rural Uttar Pradesh lane showing two missing drain slabs and the same lane after repair, with no people or lettering. |
| `vendor/leaflet.js`, `vendor/leaflet.css`, `vendor/images/`, `vendor/LICENSE` | Locally bundled Leaflet 1.9.4 distribution, map-control assets and license. The base layer carries OpenStreetMap attribution. |
| `PROJECT_DOCUMENTATION.md`, `API_BACKEND_SPEC.md` | Presentation/run guide and implementation contract. |

## Persistence, sync and access boundaries

Return to the same portal address in the same browser profile to resume exploring your saved demo, including your custom officer accounts and work records. Signing out ends the login session and keeps those records on the device. Other people using separate browser profiles or devices have separate demos. People sharing one profile share its demo database and see records according to their signed-in role.

Each successful database save refreshes a first-party cookie containing the local save timestamp. The sign-in screen displays it in IST. The cookie lasts 30 days from the last save, uses SameSite=Lax and the portal directory path, and sets Secure on HTTPS. Its expiry or deletion leaves the local database intact. The cookie carries no credentials, photos or record contents. Clearing site storage, closing a private browsing session, browser eviction or using **Reset Demo Data** can remove demo entries.

The first read initializes `hathras.dmpmu.demo.v1` for the current origin. All views read and mutate domain records through async API functions. The simulated store takes a fresh snapshot after approximately 90–190 ms of latency and commits each validated change in one write. Web Locks serialize same-origin tabs where supported. Row versions detect stale forms. The session expires after eight hours. Local sign-out clears the session across tabs. Another browser, port or device starts a separate demonstration.

Site uploads accept JPEG, PNG and WebP files up to 10 MB each. The browser decodes them and creates JPEG thumbnails within 600 × 600 pixels. Inspections associate the site point, observation time and GPS source with all their photos. The geotag is record metadata. Attendance records capture a timestamped image, capture source, point and computed distance. Work records optionally retain one PDF up to 250 KB. Local storage capacity varies by browser. A failed write leaves the prior state intact and displays an error.

The field form can run during a connection loss after it has loaded. **Save offline draft** persists the work ID, checklist, GPS point and thumbnails before reporting success. A saved draft survives refresh or browser restart on the same origin. Offline Mode is remembered per field user. With simulation off, reconnection or opening the field workspace retries outstanding drafts. A receipt is assigned only once per user and draft key. The demo issues local receipts. The backend adapter should retain each draft until a real server receipt arrives. The site does not include a service worker for first-time offline loading.

API role checks apply to reads and mutations. Nodal officers write their office’s registers and file ATRs assigned to them. Field staff work within their office scope. DMs and PMU analysts see district operations. Reviewers see the approval queue and may request supporting attendance evidence. General history rows omit selfies and raw coordinates. The admin can inspect event metadata. Audit events have no edit/delete operation. Reset appends a new demonstration cycle and preserves older events in the admin log.

Browser storage is under the operator’s control. The local password, OTP, device clock, geofence simulation and stored roles are demonstration facilities. A live deployment needs a trusted server for identity, authorization, independently reviewed evidence, server time and append-only auditing. Keep live employee photos and complaint data out of the local demo. See the backend specification for the migration contract.

## Static hosting

**Netlify.** Extract the ZIP. In the hosting dashboard choose a manual deploy and drop the folder that contains `index.html`, `css`, `js`, `assets` and `vendor`. Open the generated HTTPS URL and try an officer login. [Netlify deployment guide](https://docs.netlify.com/deploy/create-deploys/)

**Vercel.** Place the project folder in a Git repository, import it as a project and select the directory containing `index.html` as the Root Directory. Choose the **Other** framework preset, leave the build command empty, and use `.` as the output directory. Deploy and open the HTTPS URL. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build)

**GitHub Pages.** Commit the project contents at the root of a publishing branch. In Settings → Pages choose **Deploy from a branch**, select the branch and `/(root)`, then save. Open the published project URL. Relative asset paths and hash-based routes support the repository subpath. [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

These are deployment instructions. The supplied project runs locally, and no hosting account or public deployment is created by this package.

## Acceptance checks

The verification run used headless Chromium, a local HTTP origin and fresh synthetic records. It exercised the sign-in page, dashboard, registers, drawers, approval queues, field form, staff and reviewer attendance, admin directory, audit log and reset confirmation at **1440 × 900**, **820 × 1180**, **390 × 844** and **320 × 720** CSS pixels. Tables that exceed the available width scroll within their own regions. Desktop uses a sidebar. Tablet and mobile use a menu drawer. The field and attendance forms stack on phones.

The workflow checks covered the deck’s opening totals, privileged OTP prompt, area filter, clickable GIS markers, work registration, stale edits, duplicate IDs, office restrictions, PMU verification and returns, DM assignment, ATR correction/resubmission, self-approval denial, evidence-backed closure, tender and complaint mutations, and retained audit events. Attendance checks covered all cutoff boundaries, inside/outside results, duplicate prevention, camera capture using a simulated webcam and a browser-supplied GPS test position. Inspection checks covered draft recovery after reload and idempotent sync. Physical cameras, GPS accuracy at real office sites, multi-user server load and hosting-provider deployments need pilot testing.

The nine urban-body labels use the district directory. Office boundaries, staff positions and site pin locations in the demo are illustrative. [District Hathras local bodies](https://hathras.nic.in/local-bodies/)

