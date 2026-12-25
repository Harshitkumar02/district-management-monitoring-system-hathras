# API backend handoff

**District Management & Monitoring System Hathras · proposed REST contract v1**

This specification replaces the mock in `js/api.js`. The ZIP contains the browser implementation. The routes below describe the server to build. Each operation defines the caller, scope, input, status, response and allowed application errors. All JSON examples give complete field sets for the illustrated case. Identifiers, times, values and collection lengths vary. Only location, camera and file inputs originate from the device.

## Integration rules

- Serve the UI and `/api/v1` over HTTPS. Resolve the API base independently of the static site’s deployment directory. Preserve the public methods and return types exported from `js/api.js`. Translate transport DTOs, private media URLs and local drafts inside that adapter.
- Use an HttpOnly, Secure, SameSite session cookie. Verify Origin and use CSRF protection for cookie-authenticated writes. Validate the session, account status, role assignments, office scope and row version on the server on every request. A hidden button supplies no authorization.
- JSON requests use `application/json`. Responses use JSON except the authorized media byte stream. List responses are arrays unless an operation declares an object. Empty lists are `[]`. For larger deployments the server may paginate lists using a next-page HTTP Link header. The adapter follows links to produce the arrays the current views expect.
- Use ISO 8601 UTC instants and ISO calendar dates. Interpret deadlines, reporting dates and check-in days in `Asia/Kolkata`. Determine attendance time, geofence and deadline validity on the server. Store immutable history and evidence references with each submitted version.
- Most updates require the displayed integer `version`; workflow decisions compare the work version. DELETE uses a quoted strong `If-Match` version header. Update and compare the row version atomically. Archive business records to preserve references. Use an idempotency key for creates, media ingestion and ATR decisions when retrying requests after a lost response.
- A work photo field on a read object is a session-protected media URL or an empty string. Writes use upload IDs. Resolve both inside the adapter. Map an optional PDF on read to `{name,data:downloadUrl}`. Local uploads are compressed data URLs. Decode them into blobs for HTTP upload. Keep original images privately on a live system if district retention policy requires them.
- In production remove demo Quick-Fill, fixed passwords/codes, sample-image shortcuts, simulated positions and the reset route. Maintain privileged MFA using an established identity provider and audited authentication library. Restrict media retrieval to the record and its purpose. Use server-side private storage and expiring access where appropriate.
- For attendance evidence an authorized reviewer is the reviewer duty with explicit attendance-review scope. A DM receives aggregate or summary rows. A staff member can see their own status. General audit entries never embed selfies, raw GPS, complaint submissions or media bytes.
- The mock maintains one active session per browser origin. Let the server issue and invalidate independent authenticated sessions on deployment. Restore the existing login view when `GET /auth/me` returns 401.

### Mapping the client

| Client API method | Server integration |
|---|---|
| lastLocalSave | Device-local timestamp from the first-party demo cookie. No HTTP endpoint. Keep this marker independent of the authentication session. |
| demoAccounts | Demo-only list of six public presentation IDs. Remove in live mode. |
| login, me, logout | Auth routes. **login** handles either the challenge or the authenticated user. |
| getDashboardSummary, rankings, pins | District aggregate and coordinate endpoints. Reuse summary and rankings for the PMU brief. |
| works, detail, createWork, updateWork, archiveWork | Works collection and detail resource; the detail aggregates the activity, ATRs, inspected photos and eligible officers. |
| verify, assign, submitATR, reviewATR | Dedicated guarded transitions. |
| records, record, saveRecord, archiveRecord | Tenders or complaints collection/item, selected by the register argument. |
| attendance, attendanceEvidence, markAttendance | Roster/history projection, separately authorized evidence, and combined check-in. |
| inspections, submitInspection, syncInspections | List server receipts and merge with the local outbox. For each unsent draft, upload its attachments, then POST an inspection using the original draft key. Commit the receipt locally after server acknowledgement. |
| fieldMode, setFieldMode | Device preference for the demo offline toggle. Keep in the local adapter. No server endpoint is necessary. |
| directory, saveAccount, audit, reset | Administration endpoints. Reset is limited to an isolated demo tenant. |
| recordPrint | Audit the print request before opening the browser print dialog. The record confirms the request, independent of the printer outcome. |

### Wire types and invariants

IDs are opaque strings except canonical work references, which match `^[A-Z]{2,6}-[0-9]{2,8}$` after uppercasing. Dates are `YYYY-MM-DD`. Progress is an integer from 0 to 100. Coordinates are finite decimal degrees in [-90,90] and [-180,180]. Office radius is 100–200 metres. Work, complaint and tender titles are 1–120 trimmed characters. Narrative fields are 1–1000 unless optional. Each login identity has its own stable user ID across duty changes. A submitted ATR stores that ID as maker; changing an officer’s role cannot invalidate the maker-checker check.

Use the status vocabulary from the client. Work stages are Submitted, Update returned, PMU Verified, DM Assigned, ATR Filed, Returned and Closed. Reviewer Approved is recorded as an intermediate audited decision within the closure transaction. A negative PMU decision requires updated evidence and resubmission by the owning office. A returned ATR retains the assignment, existing due date and all prior report versions.

### Common errors

Each endpoint lists its error codes. Their exact JSON bodies are defined below. All protected endpoints may also return the listed common session, access and service errors. For an out-of-scope item, return the same 404 as an unknown ID. Log the internal reason privately. These stable error objects are suitable for adapter tests.

| HTTP | Code | Exact response |
|---:|---|---|
| 401 | AUTH_REQUIRED | `{"error":{"code":"AUTH_REQUIRED","message":"Sign in to continue."}}` |
| 403 | FORBIDDEN | `{"error":{"code":"FORBIDDEN","message":"This account does not have permission."}}` |
| 404 | NOT_FOUND | `{"error":{"code":"NOT_FOUND","message":"Record unavailable."}}` |
| 422 | INVALID_INPUT | `{"error":{"code":"INVALID_INPUT","message":"The submitted fields are invalid."}}` |
| 401 | BAD_CREDENTIALS | `{"error":{"code":"BAD_CREDENTIALS","message":"Office ID or password was not accepted."}}` |
| 401 | OTP_INVALID | `{"error":{"code":"OTP_INVALID","message":"The one-time code was not accepted."}}` |
| 429 | RATE_LIMIT | `{"error":{"code":"RATE_LIMIT","message":"Too many attempts. Try again later."}}` |
| 409 | CONFLICT | `{"error":{"code":"CONFLICT","message":"The record changed. Reload and try again."}}` |
| 409 | DUPLICATE | `{"error":{"code":"DUPLICATE","message":"This reference already exists."}}` |
| 409 | INVALID_STAGE | `{"error":{"code":"INVALID_STAGE","message":"This action is unavailable at the current stage."}}` |
| 403 | SELF_REVIEW | `{"error":{"code":"SELF_REVIEW","message":"A different reviewer must decide this ATR."}}` |
| 422 | EVIDENCE_REQUIRED | `{"error":{"code":"EVIDENCE_REQUIRED","message":"Required evidence is missing."}}` |
| 422 | OUTSIDE_BOUNDARY | `{"error":{"code":"OUTSIDE_BOUNDARY","message":"Check-in is outside the assigned office boundary."}}` |
| 409 | ALREADY_CHECKED_IN | `{"error":{"code":"ALREADY_CHECKED_IN","message":"This user already checked in today."}}` |
| 413 | TOO_LARGE | `{"error":{"code":"TOO_LARGE","message":"The attachment exceeds its size limit."}}` |
| 415 | MEDIA_TYPE | `{"error":{"code":"MEDIA_TYPE","message":"The attachment type is unsupported."}}` |
| 409 | LINKED_RECORDS | `{"error":{"code":"LINKED_RECORDS","message":"This record has linked activity."}}` |
| 503 | UNAVAILABLE | `{"error":{"code":"UNAVAILABLE","message":"The service is temporarily unavailable."}}` |
| 400 | BAD_JSON | `{"error":{"code":"BAD_JSON","message":"The request body could not be parsed."}}` |
| 409 | IDEMPOTENCY_CONFLICT | `{"error":{"code":"IDEMPOTENCY_CONFLICT","message":"This key was already used for a different request."}}` |

Malformed JSON or multipart syntax on a body-bearing route returns 400 BAD_JSON. Any route may return 503 UNAVAILABLE. A failed mutation must leave business records, attachment ownership and audit events consistent.


### POST `/api/v1/auth/login`

**Caller and scope.** Public sign-in.

**Request.**
```json
{
  "id": "DM-001",
  "password": "example-password"
}
```
Second request with the challenge cookie:
```json
{
  "id": "DM-001",
  "password": "example-password",
  "otp": "123456"
}
```

**Success · HTTP 200.**
```json
{
  "requiresOtp": true
}
```

**Errors.** 401 BAD_CREDENTIALS, 401 OTP_INVALID, 429 RATE_LIMIT, 422 INVALID_INPUT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

For an ordinary account, or following successful MFA, return HTTP 200 with `{"user":User}` in the exact shape below and set the session cookie. A privileged first step issues a short-lived, one-use challenge cookie scoped to login. Bind it to the validated user and expire it after five minutes. An expired challenge restarts sign-in. The real code is supplied by the configured identity provider.

Authenticated response example:
```json
{
  "user": {
    "id": "DM-001",
    "name": "District Magistrate",
    "role": "dm",
    "office": "O17",
    "group": "District Magistrate",
    "active": true,
    "scheduled": false
  }
}
```

### GET `/api/v1/auth/me`

**Caller and scope.** Any authenticated account, own session.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "id": "NO-024",
  "name": "Ananya Singh",
  "role": "nodal",
  "office": "O01",
  "group": "District nodal",
  "active": true,
  "scheduled": true
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Adapter returns null for an expired or missing session (401). PMU roster entries may additionally carry their duty label.

### POST `/api/v1/auth/logout`

**Caller and scope.** Any authenticated account, own session.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "ok": true
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Invalidate the session and clear the cookie. An expired-cookie retry may return 200 with the same body.

### GET `/api/v1/dashboard/summary`

**Caller and scope.** DM or PMU analyst.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "blocks": 7,
  "ulbs": 9,
  "onTime": 44,
  "due": 50,
  "rate": 88,
  "pending": 8,
  "overdue": [
    {
      "id": "MR-024",
      "title": "Drain cover repair",
      "office": "O01",
      "area": "Mursan Block",
      "department": "Rural Development",
      "lat": 27.577,
      "lng": 77.941,
      "stage": "DM Assigned",
      "progress": 80,
      "reason": "Two covers require replacement.",
      "before": "/api/v1/media/M-01",
      "after": "",
      "owner": "NO-024",
      "deadline": "2026-12-21",
      "updateDue": "2026-12-24",
      "updated": "2026-12-24T04:18:00Z",
      "version": 3,
      "document": null
    },
    {
      "id": "HT-018",
      "title": "Water point check",
      "office": "O02",
      "area": "Hathras Block",
      "department": "Health",
      "lat": 27.61,
      "lng": 78.064,
      "stage": "DM Assigned",
      "progress": 80,
      "reason": "Check the water point.",
      "before": "",
      "after": "",
      "owner": "NO-024",
      "deadline": "2026-12-22",
      "updateDue": "2026-12-24",
      "updated": "2026-12-24T04:18:00Z",
      "version": 3,
      "document": null
    },
    {
      "id": "SA-011",
      "title": "School wall repair",
      "office": "O03",
      "area": "Sadabad Block",
      "department": "Basic Education",
      "lat": 27.437,
      "lng": 78.039,
      "stage": "DM Assigned",
      "progress": 80,
      "reason": "Repair damaged wall.",
      "before": "",
      "after": "",
      "owner": "OF-003",
      "deadline": "2026-12-23",
      "updateDue": "2026-12-24",
      "updated": "2026-12-24T04:18:00Z",
      "version": 3,
      "document": null
    }
  ],
  "attendance": 18,
  "checkedIn": 18,
  "scheduled": 20,
  "complaints": 6,
  "inquiry": 2
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Reporting uses obligations due during the current IST day and the preceding six days. Distinct reporting areas require a submitted report. Count punctual first submissions against all obligations due. Round rates to whole percentages, or return null when no reports are due. Attendance counts today’s on-time admissions, all admissions and roster size. Include unresolved complaints and the subset awaiting review. Overdue actions are pending with deadline earlier than today; order oldest deadline first.

### GET `/api/v1/dashboard/rankings`

**Caller and scope.** DM or PMU analyst.

**Request.**
No request body.

**Success · HTTP 200.**
```json
[
  {
    "department": "Basic Education",
    "on": 20,
    "total": 20,
    "rate": 100
  },
  {
    "department": "Health",
    "on": 9,
    "total": 10,
    "rate": 90
  },
  {
    "department": "Rural Development",
    "on": 8,
    "total": 10,
    "rate": 80
  },
  {
    "department": "Public Works",
    "on": 7,
    "total": 10,
    "rate": 70
  }
]
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Optional query `?area=Mursan%20Block` restricts numerator and denominator to one area. Order descending by rate, no-data departments last. Use rate=null for total=0.

### GET `/api/v1/gis/pins`

**Caller and scope.** DM only.

**Request.**
No request body.

**Success · HTTP 200.**
```json
[
  {
    "id": "MR-024",
    "title": "Drain cover repair",
    "area": "Mursan Block",
    "stage": "DM Assigned",
    "lat": 27.577,
    "lng": 77.941,
    "overdue": true
  }
]
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Return one pin per active work. Exclude attendance points and complaint text. Coordinates represent work sites.

### GET `/api/v1/works`

**Caller and scope.** DM, PMU or designated reviewer at district scope. Nodal and field users are limited to their office or a work assigned to them.

**Request.**
No request body.

**Success · HTTP 200.**
```json
[
  {
    "id": "MR-024",
    "title": "Drain cover repair",
    "office": "O01",
    "area": "Mursan Block",
    "department": "Rural Development",
    "lat": 27.577,
    "lng": 77.941,
    "stage": "DM Assigned",
    "progress": 80,
    "reason": "Two covers require replacement.",
    "before": "/api/v1/media/M-01",
    "after": "",
    "owner": "NO-024",
    "deadline": "2026-12-21",
    "updateDue": "2026-12-24",
    "updated": "2026-12-24T04:18:00Z",
    "version": 3,
    "document": null
  }
]
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Exclude archived rows. The PMU and reviewer queues filter these results by Submitted and ATR Filed respectively.

### GET `/api/v1/works/:id`

**Caller and scope.** DM, PMU or designated reviewer at district scope. Nodal and field users are limited to their office or a work assigned to them.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "work": {
    "id": "MR-024",
    "title": "Drain cover repair",
    "office": "O01",
    "area": "Mursan Block",
    "department": "Rural Development",
    "lat": 27.577,
    "lng": 77.941,
    "stage": "DM Assigned",
    "progress": 80,
    "reason": "Two covers require replacement.",
    "before": "/api/v1/media/M-01",
    "after": "",
    "owner": "NO-024",
    "deadline": "2026-12-21",
    "updateDue": "2026-12-24",
    "updated": "2026-12-24T04:18:00Z",
    "version": 3,
    "document": null
  },
  "history": [
    {
      "id": "EV-01",
      "entity": "MR-024",
      "actor": "DM-001",
      "action": "DM Assigned",
      "note": "Repair the missing drain covers.",
      "time": "2026-12-24T04:18:00Z"
    }
  ],
  "atrs": [],
  "inspections": [
    {
      "key": "visit-42",
      "work": "MR-024",
      "user": "FE-001",
      "created": "2026-12-24T04:18:00Z",
      "lat": 27.5772,
      "lng": 77.941,
      "mode": "GPS",
      "matches": true,
      "status": "In progress",
      "notes": "One slab in place.",
      "photos": [
        "/api/v1/media/M-01"
      ],
      "receipt": "RCPT-42"
    }
  ],
  "officers": [
    {
      "id": "NO-024",
      "name": "Ananya Singh",
      "office": "O01"
    }
  ]
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

The work detail contains chronological events, ATR revisions, received inspections and eligible nodal officers. Unreceived device drafts are visible only to their field author locally. The DM sees all eligible active nodal officers; other callers receive only the relevant office/assignee subset.

### POST `/api/v1/works`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
```json
{
  "id": "MR-024",
  "title": "Drain cover repair",
  "department": "Rural Development",
  "updateDue": "2026-12-24",
  "progress": 80,
  "reason": "Two covers require replacement.",
  "before": "M-01",
  "after": "",
  "document": null
}
```

**Success · HTTP 201.**
```json
{
  "id": "MR-024",
  "title": "Drain cover repair",
  "office": "O01",
  "area": "Mursan Block",
  "department": "Rural Development",
  "lat": 27.577,
  "lng": 77.941,
  "stage": "Submitted",
  "progress": 80,
  "reason": "Two covers require replacement.",
  "before": "/api/v1/media/M-01",
  "after": "",
  "owner": "",
  "deadline": "",
  "updateDue": "2026-12-24",
  "updated": "2026-12-24T04:18:00Z",
  "version": 1,
  "document": null
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 409 DUPLICATE, 422 EVIDENCE_REQUIRED, 404 NOT_FOUND, 409 IDEMPOTENCY_CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Derive office, area and initial site point from the user’s assigned office. Confirm media ownership and purpose. Reserve canonical work references, including archived ones. Audit submission and record the first report for its obligation in the same commit. For a PDF send `"document":{"name":"inspection.pdf","assetId":"M-04"}`.

### PATCH `/api/v1/works/:id`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
```json
{
  "version": 3,
  "progress": 80,
  "reason": "Two covers require replacement.",
  "before": "M-01",
  "after": "",
  "document": null
}
```

**Success · HTTP 200.**
```json
{
  "id": "MR-024",
  "title": "Drain cover repair",
  "office": "O01",
  "area": "Mursan Block",
  "department": "Rural Development",
  "lat": 27.577,
  "lng": 77.941,
  "stage": "Submitted",
  "progress": 80,
  "reason": "Two covers require replacement.",
  "before": "/api/v1/media/M-01",
  "after": "",
  "owner": "",
  "deadline": "",
  "updateDue": "2026-12-24",
  "updated": "2026-12-24T04:18:00Z",
  "version": 4,
  "document": null
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 CONFLICT, 409 INVALID_STAGE, 422 EVIDENCE_REQUIRED, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Only Submitted, Update returned and PMU Verified accept progress edits. The edited version re-enters Submitted. Preserve the earlier work revision and its original punctuality.

### DELETE `/api/v1/works/:id`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
No request body.
Required header: `If-Match: "3"`.

**Success · HTTP 200.**
```json
{
  "ok": true
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT, 409 INVALID_STAGE, 409 LINKED_RECORDS, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Archive only Submitted or Update returned items without linked active tenders, complaints or inspection submissions. Preserve work ID and history.

### GET `/api/v1/tenders`

**Caller and scope.** DM and PMU at district scope, or nodal officer within owned/assigned work scope.

**Request.**
No request body.

**Success · HTTP 200.**
```json
[
  {
    "id": "TN-110",
    "work": "MR-024",
    "title": "Drain slab supply",
    "rules": "Respond within ten days.",
    "deadline": "2026-12-26",
    "status": "Open",
    "version": 1
  }
]
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Return unarchived records whose work is visible to the account.

### GET `/api/v1/tenders/:id`

**Caller and scope.** DM and PMU at district scope, or nodal officer within owned/assigned work scope.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "id": "TN-110",
  "work": "MR-024",
  "title": "Drain slab supply",
  "rules": "Respond within ten days.",
  "deadline": "2026-12-26",
  "status": "Open",
  "version": 1
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

### POST `/api/v1/tenders`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
```json
{
  "work": "MR-024",
  "title": "Drain slab supply",
  "rules": "Respond within ten days.",
  "deadline": "2026-12-26",
  "status": "Open"
}
```

**Success · HTTP 201.**
```json
{
  "id": "TN-110",
  "work": "MR-024",
  "title": "Drain slab supply",
  "rules": "Respond within ten days.",
  "deadline": "2026-12-26",
  "status": "Open",
  "version": 1
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 IDEMPOTENCY_CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Tender status is Open or Closed. Store notice conditions and the closing date.

### PATCH `/api/v1/tenders/:id`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
```json
{
  "work": "MR-024",
  "title": "Drain slab supply",
  "rules": "Respond within ten days.",
  "deadline": "2026-12-26",
  "status": "Open",
  "version": 1
}
```

**Success · HTTP 200.**
```json
{
  "id": "TN-110",
  "work": "MR-024",
  "title": "Drain slab supply",
  "rules": "Respond within ten days.",
  "deadline": "2026-12-26",
  "status": "Open",
  "version": 2
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Require the original work reference. Tender status is Open or Closed. Store notice conditions and the closing date.

### DELETE `/api/v1/tenders/:id`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
No request body.
Required header: `If-Match: "1"`.

**Success · HTTP 200.**
```json
{
  "ok": true
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Soft-archive and append an audit event against the work reference.

### GET `/api/v1/complaints`

**Caller and scope.** DM and PMU at district scope, or nodal officer within owned/assigned work scope.

**Request.**
No request body.

**Success · HTTP 200.**
```json
[
  {
    "id": "GR-201",
    "work": "MR-024",
    "title": "Missing drain covers",
    "owner": "NO-024",
    "notes": "Office inspected the lane.",
    "status": "Open",
    "before": "/api/v1/media/M-01",
    "after": "",
    "version": 1
  }
]
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Return unarchived records whose work is visible to the account.

### GET `/api/v1/complaints/:id`

**Caller and scope.** DM and PMU at district scope, or nodal officer within owned/assigned work scope.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "id": "GR-201",
  "work": "MR-024",
  "title": "Missing drain covers",
  "owner": "NO-024",
  "notes": "Office inspected the lane.",
  "status": "Open",
  "before": "/api/v1/media/M-01",
  "after": "",
  "version": 1
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

### POST `/api/v1/complaints`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
```json
{
  "work": "MR-024",
  "title": "Missing drain covers",
  "owner": "NO-024",
  "notes": "Office inspected the lane.",
  "status": "Open",
  "before": "M-01",
  "after": ""
}
```

**Success · HTTP 201.**
```json
{
  "id": "GR-201",
  "work": "MR-024",
  "title": "Missing drain covers",
  "owner": "NO-024",
  "notes": "Office inspected the lane.",
  "status": "Open",
  "before": "/api/v1/media/M-01",
  "after": "",
  "version": 1
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 IDEMPOTENCY_CONFLICT, 422 EVIDENCE_REQUIRED, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Complaint status is Open, Awaiting review or Closed. Validate owner against the eligible work officers. Closure requires both before and after media and inquiry findings.

### PATCH `/api/v1/complaints/:id`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
```json
{
  "work": "MR-024",
  "title": "Missing drain covers",
  "owner": "NO-024",
  "notes": "Office inspected the lane.",
  "status": "Open",
  "before": "M-01",
  "after": "",
  "version": 1
}
```

**Success · HTTP 200.**
```json
{
  "id": "GR-201",
  "work": "MR-024",
  "title": "Missing drain covers",
  "owner": "NO-024",
  "notes": "Office inspected the lane.",
  "status": "Open",
  "before": "/api/v1/media/M-01",
  "after": "",
  "version": 2
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 CONFLICT, 422 EVIDENCE_REQUIRED, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Require the original work reference. Complaint status is Open, Awaiting review or Closed. Validate owner against the eligible work officers. Closure requires both before and after media and inquiry findings.

### DELETE `/api/v1/complaints/:id`

**Caller and scope.** Nodal officer of the owning office.

**Request.**
No request body.
Required header: `If-Match: "1"`.

**Success · HTTP 200.**
```json
{
  "ok": true
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Soft-archive and append an audit event against the work reference.

### POST `/api/v1/works/:id/verify`

**Caller and scope.** PMU analyst.

**Request.**
```json
{
  "version": 1,
  "decision": "verify",
  "remarks": "ID, date and photo checked."
}
```

**Success · HTTP 200.**
```json
{
  "id": "MR-024",
  "title": "Drain cover repair",
  "office": "O01",
  "area": "Mursan Block",
  "department": "Rural Development",
  "lat": 27.577,
  "lng": 77.941,
  "stage": "PMU Verified",
  "progress": 80,
  "reason": "Two covers require replacement.",
  "before": "/api/v1/media/M-01",
  "after": "",
  "owner": "",
  "deadline": "",
  "updateDue": "2026-12-24",
  "updated": "2026-12-24T04:18:00Z",
  "version": 2,
  "document": null
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 CONFLICT, 409 INVALID_STAGE, 422 EVIDENCE_REQUIRED, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Accept decision verify or return on Submitted only. Verification requires a work photo or a received inspection with evidence. Return writes Update returned and retains the analyst’s reason.

### POST `/api/v1/works/:id/assign`

**Caller and scope.** District Magistrate.

**Request.**
```json
{
  "version": 2,
  "owner": "NO-024",
  "deadline": "2026-12-28",
  "direction": "Fit both covers and file the completion report."
}
```

**Success · HTTP 200.**
```json
{
  "id": "MR-024",
  "title": "Drain cover repair",
  "office": "O01",
  "area": "Mursan Block",
  "department": "Rural Development",
  "lat": 27.577,
  "lng": 77.941,
  "stage": "DM Assigned",
  "progress": 80,
  "reason": "Two covers require replacement.",
  "before": "/api/v1/media/M-01",
  "after": "",
  "owner": "NO-024",
  "deadline": "2026-12-28",
  "updateDue": "2026-12-24",
  "updated": "2026-12-24T04:18:00Z",
  "version": 3,
  "document": null
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 CONFLICT, 409 INVALID_STAGE, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Require PMU Verified, DM Assigned or Returned. Check that the assignee is active and has nodal/assigned-officer duty. Require a current or future IST deadline. Preserve earlier assignments.

### POST `/api/v1/works/:id/atr`

**Caller and scope.** Active nodal officer whose stable ID matches the current assignment.

**Request.**
```json
{
  "version": 3,
  "report": "Both covers installed.",
  "photo": "M-02"
}
```

**Success · HTTP 201.**
```json
{
  "id": "ATR-01",
  "work": "MR-024",
  "maker": "NO-024",
  "report": "Both covers installed.",
  "photo": "/api/v1/media/M-02",
  "status": "ATR Filed",
  "remarks": "",
  "created": "2026-12-24T04:18:00Z"
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 CONFLICT, 409 INVALID_STAGE, 422 EVIDENCE_REQUIRED, 409 IDEMPOTENCY_CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Accept DM Assigned or Returned. Snapshot the current assignment, work version, reporting user and evidence into a new ATR row. Move work to ATR Filed. Never overwrite a returned report.

### PATCH `/api/v1/atrs/:id/review`

**Caller and scope.** Designated reviewer with a different stable user ID from the ATR maker.

**Request.**
```json
{
  "version": 4,
  "decision": "approve",
  "remarks": "Completion photo and scope accepted."
}
```

**Success · HTTP 200.**
```json
{
  "id": "MR-024",
  "title": "Drain cover repair",
  "office": "O01",
  "area": "Mursan Block",
  "department": "Rural Development",
  "lat": 27.577,
  "lng": 77.941,
  "stage": "Closed",
  "progress": 80,
  "reason": "Two covers require replacement.",
  "before": "/api/v1/media/M-01",
  "after": "/api/v1/media/M-02",
  "owner": "NO-024",
  "deadline": "2026-12-21",
  "updateDue": "2026-12-24",
  "updated": "2026-12-24T04:18:00Z",
  "version": 6,
  "document": null
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 409 CONFLICT, 409 INVALID_STAGE, 403 SELF_REVIEW, 422 EVIDENCE_REQUIRED, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Accept approve or return. Require current ATR Filed state on the selected ATR and its work. On approval require supporting evidence and append Reviewer Approved and Closed atomically. On return append Returned, retain the deadline, make remarks visible to the maker and enable a new ATR revision.

## Private uploads and field receipts


### POST `/api/v1/media`

**Caller and scope.** Nodal officer for office work/complaints or assigned ATRs. Field executive for an authorized site inspection. Scheduled nodal/field account for its own attendance evidence.

**Request.**
Content-Type: multipart/form-data. No JSON body. Each part is required unless its conditional rule says otherwise.

| Part | Type | Rule | Example |
|---|---|---|---|
| file | binary | One JPEG, PNG or WebP up to 10 MiB before normalization, or one PDF up to 250 KiB for work documentation | site.jpg |
| purpose | UTF-8 string | work-photo, work-document, atr-photo, complaint-photo, inspection-photo or attendance-selfie | inspection-photo |
| work | UTF-8 string | Required for evidence on an existing work; omit for a pending work create or attendance | MR-024 |
| clientKey | UTF-8 string | Stable upload ID per user and file, also used to recover a lost response | visit-42-photo-1 |


**Success · HTTP 201.**
```json
{
  "assetId": "M-01",
  "contentType": "image/jpeg",
  "bytes": 28940,
  "purpose": "inspection-photo",
  "url": "/api/v1/media/M-01"
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 413 TOO_LARGE, 415 MEDIA_TYPE, 409 IDEMPOTENCY_CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Check file signatures and decoded image dimensions, normalize photos, scan PDFs, and keep unlinked uploads private to their creator. Bind the asset to the authorized record during the business transaction. Recovery retries with the same clientKey and identical bytes return HTTP 200 and the original object; different bytes or purpose return 409. Remove unlinked uploads after a policy-defined retention period.

### GET `/api/v1/media/:id`

**Caller and scope.** Authorized reader of the linked work, ATR or complaint. Attendance selfies require designated attendance-review access. Unlinked staging objects belong to the uploader.

**Request.**
No request body.

**Success · HTTP 200.**
Binary body, with declared `Content-Type: image/jpeg`, `image/png`, `image/webp` or `application/pdf`. Use `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` and an attachment disposition for PDF documents.

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Verify business-record linkage on every read. Return JSON errors through the common envelope. This is the sole non-JSON success response.

### GET `/api/v1/inspections`

**Caller and scope.** Field executive, own submissions only.

**Request.**
No request body.

**Success · HTTP 200.**
```json
[
  {
    "key": "visit-42",
    "work": "MR-024",
    "user": "FE-001",
    "created": "2026-12-24T04:18:00Z",
    "lat": 27.5772,
    "lng": 77.941,
    "mode": "GPS",
    "matches": true,
    "status": "In progress",
    "notes": "One slab in place.",
    "photos": [
      "/api/v1/media/M-01"
    ],
    "receipt": "RCPT-42"
  }
]
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Returns acknowledged server records. The adapter merges unsent device drafts by (user, key). District readers see received evidence through authorized work detail.

### POST `/api/v1/inspections`

**Caller and scope.** Field executive assigned to the reporting office/site.

**Request.**
```json
{
  "key": "visit-42",
  "work": "MR-024",
  "lat": 27.5772,
  "lng": 77.941,
  "mode": "GPS",
  "matches": true,
  "status": "In progress",
  "notes": "One slab in place.",
  "photos": [
    "M-01"
  ]
}
```
Alternative multipart request: send `metadata` (application/json) containing exactly the above fields except `photos`, plus one to five repeated `photos` binary JPG/PNG/WebP parts (10 MiB each). Stage files privately and commit all links together. Accepted statuses are Pending, In progress and Complete. Production accepts GPS mode. Demo site is restricted to the demo tenant.

**Success · HTTP 201.**
```json
{
  "key": "visit-42",
  "work": "MR-024",
  "user": "FE-001",
  "created": "2026-12-24T04:18:00Z",
  "lat": 27.5772,
  "lng": 77.941,
  "mode": "GPS",
  "matches": true,
  "status": "In progress",
  "notes": "One slab in place.",
  "photos": [
    "/api/v1/media/M-01"
  ],
  "receipt": "RCPT-42"
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 422 EVIDENCE_REQUIRED, 413 TOO_LARGE, 415 MEDIA_TYPE, 409 IDEMPOTENCY_CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Accept one through five authorized photos. A false location match is a valid observation. Store point and observed status with the submission’s photo links. Enforce unique (user_id, key); repeated identical submissions return HTTP 200 and the original receipt. A receipt confirms successful media and record commits. The adapter retries each saved draft independently. Never issue a receipt merely for placing a draft in the device outbox.

### GET `/api/v1/attendance/logs`

**Caller and scope.** DM or attendance reviewer for district rows; nodal and field accounts receive only their own rows.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "office": {
    "id": "O01",
    "name": "Mursan Block office",
    "group": "District nodal",
    "area": "Mursan Block",
    "lat": 27.577,
    "lng": 77.941,
    "radius": 100
  },
  "rows": [
    {
      "id": "ATT-24",
      "user": "NO-024",
      "office": "O01",
      "date": "2026-12-24",
      "time": "2026-12-24T04:18:00Z",
      "status": "On Time"
    }
  ],
  "clock": "On Time"
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Return check-in state at response time. Each attendance-reviewer summary row additionally includes numeric distance in metres. Staff and DM summaries omit distance, selfie, raw coordinates and source. For example the reviewer row is {"id":"ATT-24","user":"NO-024","office":"O01","date":"2026-12-24","time":"2026-12-24T04:18:00Z","status":"On Time","distance":42}. Use this endpoint for attendance history and check-in form context.

### GET `/api/v1/attendance/:id/evidence`

**Caller and scope.** Designated attendance reviewer only.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "id": "ATT-24",
  "user": "NO-024",
  "office": "O01",
  "date": "2026-12-24",
  "time": "2026-12-24T04:18:00Z",
  "status": "On Time",
  "distance": 42,
  "lat": 27.577378,
  "lng": 77.941,
  "mode": "GPS",
  "selfie": "/api/v1/media/M-03",
  "source": "Live camera"
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Return a protected media URL rather than embedded private bytes. Audit sensitive evidence access on the server.

### POST `/api/v1/attendance/check-in`

**Caller and scope.** Active, scheduled nodal officer or field executive, own attendance.

**Request.**
```json
{
  "mode": "GPS",
  "lat": 27.577378,
  "lng": 77.941,
  "source": "Live camera",
  "selfie": "M-03"
}
```
Alternative multipart request: send `metadata` (application/json) containing exactly `mode,lat,lng,source` and one `selfie` binary JPG/PNG/WebP part, up to 10 MiB. Optional `Idempotency-Key` retries of the same committed request return the original HTTP 200 receipt. A second independent request on that day returns 409 ALREADY_CHECKED_IN.

**Success · HTTP 201.**
```json
{
  "id": "ATT-24",
  "status": "On Time",
  "time": "2026-12-24T04:18:00Z"
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 422 OUTSIDE_BOUNDARY, 409 ALREADY_CHECKED_IN, 422 EVIDENCE_REQUIRED, 413 TOO_LARGE, 415 MEDIA_TYPE, 409 IDEMPOTENCY_CONFLICT, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

The authoritative timestamp is generated on the server. Derive the office and its radius from the active roster. Calculate great-circle distance from raw coordinates using Earth radius 6,371,000 m. Compare the distance in metres with the configured radius. Reject outside submissions and leave the register untouched. Store capture method, verification result, office point/radius snapshot and IST date. An on-time check-in is at or before 10:00:00, grace ends at 10:15:00, and later arrivals are Pending Review. Only a separately authorized attendance policy may accept the uploaded-file fallback. Production rejects simulated locations and demo samples.

### GET `/api/v1/admin/directory`

**Caller and scope.** Portal administrator.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "users": [
    {
      "id": "NO-024",
      "name": "Ananya Singh",
      "role": "nodal",
      "office": "O01",
      "group": "District nodal",
      "active": true,
      "scheduled": true
    }
  ],
  "offices": [
    {
      "id": "O01",
      "name": "Mursan Block office",
      "group": "District nodal",
      "area": "Mursan Block",
      "lat": 27.577,
      "lng": 77.941,
      "radius": 100
    }
  ]
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Each example array shows one item. The initial demo contains 100 users and 88 distinct reporting offices. PMU users also expose their duty label. Return loginReady (boolean) and version (integer, default 0 for seed rows) on directory accounts. Keep password hashes, second-factor secrets and sessions out of this response.

### POST `/api/v1/admin/users`

**Caller:** Portal Administrator. Map from `saveAccount(null, fields)`. Reserve the uppercase, unique login ID across active and disabled accounts. Validate office membership, role enum, status boolean and password length. Commit the user, office and role assignment, password verifier and audit event atomically.

**JSON request**
```json
{"id":"OFF-101","name":"Asha Singh","role":"field","office":"O01","active":true,"password":"Example-Only-101"}
```

**201 JSON success**
```json
{"id":"OFF-101","name":"Asha Singh","role":"field","office":"O01","active":true,"group":"PMU","scheduled":true,"version":1}
```

Errors use the exact common-error bodies above: 400 BAD_JSON, 401 AUTH_REQUIRED, 403 FORBIDDEN, 409 DUPLICATE, 422 INVALID_INPUT, 503 UNAVAILABLE.

### PATCH `/api/v1/admin/users/:id`

**Caller:** Portal Administrator. Map from `saveAccount(id, fields)`. The URL identifies the immutable user. Compare the row version, validate the proposed active role and office and reject self-deactivation or self-demotion. Preserve existing ATR maker IDs. In a server implementation invalidate affected sessions on password replacement, role/office changes and disable. Record an audit event without the submitted password.

**JSON request** (omit password or send an empty string to retain the existing credential)
```json
{"name":"Asha Singh","role":"reviewer","office":"O02","active":true,"version":1,"password":""}
```

**200 JSON success**
```json
{"id":"OFF-101","name":"Asha Singh","role":"reviewer","office":"O02","active":true,"group":"District nodal","scheduled":false,"version":2}
```

Errors use the exact common-error bodies above: 400 BAD_JSON, 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT, 422 INVALID_INPUT, 503 UNAVAILABLE. Hash passwords using an established authentication library; exclude password fields and verifiers from responses and logging.

### GET `/api/v1/admin/audit`

**Caller and scope.** Portal administrator.

**Request.**
No request body.

**Success · HTTP 200.**
```json
[
  {
    "id": "EV-01",
    "entity": "MR-024",
    "actor": "DM-001",
    "action": "DM Assigned",
    "note": "Repair the missing drain covers.",
    "time": "2026-12-24T04:18:00Z"
  }
]
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Return newest logged events first, using a server event sequence as a tie-break. Limit notes to decision metadata. User-entered operational remarks should be retained in the restricted business revision and referenced by ID if sensitive. The mock uses illustrative remarks. There is no audit edit or delete endpoint.

### POST `/api/v1/audit/print-requests`

**Caller and scope.** PMU for DISTRICT-BRIEF. DM, PMU, reviewer or nodal officer for a work record they may read.

**Request.**
```json
{
  "entity": "MR-024"
}
```

**Success · HTTP 201.**
```json
{
  "ok": true
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 422 INVALID_INPUT, 404 NOT_FOUND, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Append actor, entity and timestamp. A browser print request supplies no evidence of physical printing.

### POST `/api/v1/admin/demo/reset`

**Caller and scope.** Portal administrator in an isolated demo tenant only.

**Request.**
No request body.

**Success · HTTP 200.**
```json
{
  "ok": true
}
```

**Errors.** 401 AUTH_REQUIRED, 403 FORBIDDEN, 404 NOT_FOUND, 503 UNAVAILABLE. Use the corresponding exact JSON error body above.

Rebuild demo operational rows and media references in a new tenant data generation with one transaction. Retain immutable audit history, record the reset and preserve the current admin session. In a production tenant the route is unregistered (404).

## Recommended relational schema

Use PostgreSQL plus private object storage. The following is a logical implementation schema. All FKs reference the named primary key unless a compound key is shown. Use `timestamptz` for instants, `date` for IST calendar days, `numeric(9,6)` for geographic coordinates, integer percentages and metres, and UUIDs for internal IDs. Expose canonical strings such as MR-024 as stable business references. For multiple tenants, include tenant_id in keys, uniqueness constraints and joins, and apply tenant scope before role/office scope.

| Table | Columns, relationships and constraints |
|---|---|
| areas | id PK, code UNIQUE, name, kind (block/ULB), ulb_kind nullable. Distinct codes for block and municipal bodies sharing a place name. |
| departments | id PK, code UNIQUE, name UNIQUE. |
| offices | id PK, code UNIQUE, name, area_id FK areas, department_id FK departments nullable, group_name, centre_lat, centre_lng, radius_m CHECK 100..200, active. |
| users | id PK, office_login_id UNIQUE, display_name, office_id FK offices, account_group, pmu_duty nullable, active, external_identity_subject UNIQUE nullable, password_hash nullable, row_version integer default 0, created_at. Disable former credentials when duties move. |
| roles | id PK, code UNIQUE, label. Seed DM, nodal, PMU, field, reviewer and admin duties. |
| user_roles | user_id FK users, role_id FK roles, scope_office_id FK offices nullable, district_scope boolean, attendance_review boolean, valid_from, valid_until. PK (user_id,role_id,valid_from). Keep the role used in a decision on its event. |
| sessions | id PK, user_id FK users, token_digest UNIQUE, csrf_token_digest, issued_at, expires_at, last_seen_at, mfa_verified_at, revoked_at nullable. Store the opaque cookie separately in the browser. |
| mfa_challenges | id PK, user_id FK users, provider_reference, expires_at, attempts, consumed_at nullable. Use the identity provider for factor enrollment and validation. |
| works | id PK, work_ref UNIQUE, source_scheme_ref nullable, source_department_id FK departments, title, office_id FK offices, area_id FK areas, site_lat, site_lng, progress CHECK 0..100, delay_note, stage, owner_id FK users nullable, action_deadline nullable, update_due, row_version, archived_at nullable, created_at, updated_at. Reserve original references and enforce source uniqueness when present. |
| work_revisions | id PK, work_id FK works, version, author_id FK users, progress, note, before_media_id FK media nullable, after_media_id FK media nullable, document_media_id FK media nullable, stage, created_at. UNIQUE(work_id,version). Preserve earlier evidence when a new update arrives. |
| reporting_obligations | id PK, work_id FK works, reporting_office_id FK offices, department_id FK departments, area_id FK areas, due_on, first_received_at nullable, revision_id FK work_revisions nullable. UNIQUE(work_id,due_on). Insert anticipated reporting slots ahead of time. A missing receipt counts in the due denominator. Snapshot reporting area and department for historical ranking. |
| verifications | id PK, revision_id FK work_revisions, analyst_id FK users, decision, remarks, created_at. Require a submitted current revision. |
| assignments | id PK, work_id FK works, assigner_id FK users, assignee_id FK users, direction, due_on, assigned_at, superseded_at nullable. Keep one current assignment per work. |
| atrs | id PK, work_id FK works, assignment_id FK assignments, maker_id FK users, revision_no, report, evidence_media_id FK media, status, filed_at, previous_atr_id FK atrs nullable. UNIQUE(work_id,revision_no). A correction creates a new row. |
| atr_reviews | id PK, atr_id UNIQUE FK atrs, reviewer_id FK users, decision, remarks, decided_at. Use a transaction or trigger to enforce reviewer_id differs from the referenced ATR maker. |
| tenders | id PK, ref UNIQUE, work_id FK works, title, rules, closes_on, status, created_by FK users, row_version, created_at, updated_at, archived_at nullable. Derive overdue flags from status and current date. |
| complaints | id PK, ref UNIQUE, work_id FK works, owner_id FK users, subject, inquiry_findings, status, before_media_id FK media nullable, after_media_id FK media nullable, row_version, created_by FK users, created_at, updated_at, archived_at nullable. Validate closure evidence. |
| media | id PK, owner_id FK users, purpose, work_id FK works nullable, private_object_key UNIQUE, original_name, content_type, byte_count, integrity_digest, ingest_state, client_key, captured_at nullable, created_at, linked_at nullable, purge_after nullable. UNIQUE(owner_id,client_key). Resolve access through the linked record; isolated unlinked uploads expire. |
| inspections | id PK, client_key, work_id FK works, field_user_id FK users, lat, lng, location_source, location_matches boolean, observed_status, notes, captured_at, received_at, receipt_id UNIQUE. UNIQUE(field_user_id,client_key). Device drafts live in the local outbox. |
| inspection_photos | inspection_id FK inspections, ordinal CHECK 1..5, media_id FK media, lat, lng, captured_at. PK (inspection_id,ordinal). Enforce at least one photo at submission commit. |
| attendance_roster | user_id FK users, office_id FK offices, work_date, scheduled boolean, cutoff_local time, grace_end_local time, radius_m, centre_lat, centre_lng. PK (user_id,work_date). Snapshot daily schedule and policy. |
| attendance | id PK, user_id, work_date, office_id FK offices, received_at, lat, lng, location_source, distance_m, selfie_media_id FK media, capture_source, punctuality, policy_cutoff, policy_grace_end, applied_radius_m. FK (user_id,work_date) to attendance_roster. UNIQUE(user_id,work_date). Separate evidence access from general history projection. |
| audit_events | event_seq bigint generated PK, event_id UUID UNIQUE, generation_id, entity_kind, entity_ref, actor_id FK users nullable, actor_label_snapshot, role_snapshot, action, metadata jsonb, occurred_at, request_id. Insert only via a restricted procedure; protect from UPDATE/DELETE for application roles. |
| idempotency_keys | actor_id FK users, route, client_key, request_digest, response_status, response_body jsonb, expires_at. PK (actor_id,route,client_key). Persist the commit receipt within the transaction that changes business state. |
| demo_generations | id PK, tenant_id, created_by FK users nullable, started_at, replaced_at nullable. Limit synthetic resets to demo partitions. Keep historical event references resolvable across resets. |

Index active works by (office_id,stage), (owner_id,stage) and pending deadline. Index reporting obligations by (due_on,department_id,area_id), check-ins by (work_date,office_id), inspections by (work_id,received_at), tenders by (status,closes_on), complaints by (owner_id,status), and audit by (entity_ref,event_seq). Link the current work revision/media and the latest ATR in the detail projection. Scope rows before serializing a list or loading attachments.

## Transaction and deployment acceptance

1. **Assignments and decisions.** Open a database transaction, authenticate the active duty, lock the work/current ATR, compare row_version, validate evidence and stage, write the business revision and append audit events, then commit. Two reviewers deciding the same ATR concurrently must produce one decision. Approve and close in the same transaction. Increment versions consistently with each state change.
2. **Receipts and retries.** Upload files to private staging. Check idempotency/ownership, validate all attachments, commit inspection links, receipt and audit together. A lost-response retry returns the same receipt. An upload failure leaves the local draft intact. Reconcile orphaned staging objects asynchronously.
3. **Attendance.** Determine the roster day in IST and use authoritative server time. Compare the validated device reading with the assigned office boundary and atomically insert the day’s unique check-in. Keep outside-boundary attempts out of the attendance register. Route disputes, approved field duty and poor GPS accuracy to district review rather than automatically marking absence.
4. **Privacy, operations and recovery.** Agree on per-purpose retention periods, restrict reviewer access, log sensitive reads, redact operational logs and use encrypted daily backups in separate storage. Run a restore drill, approved security review and evidence-access test before loading real staff records. Keep simulation attributes segregated from live verified records.
5. **Pilot acceptance.** Use a 20-person subset across the proposed pilot offices. Compare like reporting cohorts for the last four weeks of the eight-week pilot with the preceding baseline. The proposed criteria are ≥90% on-time updates, ≥90% field reports received against scheduled visits, ≤10% overdue open actions at each weekly cutoff, and 100% of closures with an approved ATR. A measure with no eligible denominator remains pending. Add visit scheduling for the production field-report denominator. Exercise 20 concurrent sessions including uploads and exports before expansion.
6. **Adapter parity.** Run the same role and workflow checks against both adapters. Cover denied roles and offices, invalid stage, conflicting versions, duplicate business keys, maker-checker identity equality, outside GPS, cutoff boundaries, private media access, archive integrity and duplicate draft delivery.
