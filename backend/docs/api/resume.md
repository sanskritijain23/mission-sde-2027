# Resume Center

Real per-user data for the Resume Center: a resume profile/header,
0-100 score bundle, an ordered list of sections, a skills list, a set of
suggested improvements, and named/versioned resume artifacts (at most
one "Active" at a time). Every endpoint below requires
`Authorization: Bearer <accessToken>` and only ever operates on the
authenticated user's own resume content.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/resume` | Composed view: `profile` + `scores` + `sections` + `skills` + `improvements` + `versions` |
| PATCH | `/api/v1/resume/profile` | Partial update to profile fields; also replaces the skills list wholesale when `skills` is included |
| PATCH | `/api/v1/resume/scores` | Partial update to one or more of `overall` / `ats` / `impact` / `completeness` |
| POST | `/api/v1/resume/sections` | Create a section |
| PATCH | `/api/v1/resume/sections/:id` | Partial update |
| DELETE | `/api/v1/resume/sections/:id` | Delete a section |
| POST | `/api/v1/resume/improvements` | Add a suggested improvement |
| DELETE | `/api/v1/resume/improvements/:id` | Remove an improvement |
| POST | `/api/v1/resume/versions` | Create a resume version |
| PATCH | `/api/v1/resume/versions/:id` | Partial update; setting `status: "Active"` deactivates the previous Active version |
| DELETE | `/api/v1/resume/versions/:id` | Delete a version |

## Normalization and derived values

Resume content is stored as proper relations (`ResumeProfile`,
`ResumeScore`, `ResumeSection`, `ResumeSkill`, `ResumeImprovement`,
`ResumeVersion` — see `prisma/schema.prisma`), not one large JSON blob.

Two fields in the `profile` response are **derived, not stored**:

- **`resumeVersion`** — the `version` string of whichever `ResumeVersion`
  currently has `status: "Active"` (or `null` if none does). There is no
  `resumeVersion` column on `ResumeProfile`, so this can never drift out
  of sync with the actual active version.
- **`lastUpdated`** — an ISO timestamp taken directly from
  `ResumeProfile.updatedAt` (a real, Prisma-managed `@updatedAt` column),
  not a separately stored display string.

Both are reconstructed in `models/mappers/resume.mapper.js`.

## GET /api/v1/resume

```json
{
  "success": true,
  "data": {
    "profile": {
      "fullName": "Sanskriti Sharma",
      "headline": "Software Engineer — Backend & Systems",
      "email": "demo@missionsde.dev",
      "phone": "+91 98765 43210",
      "location": "Bengaluru, India",
      "linkedinUrl": "https://linkedin.com/in/demo",
      "githubUrl": "https://github.com/demo",
      "portfolioUrl": "https://demo.dev",
      "summary": "Backend-leaning software engineer...",
      "resumeVersion": "v1.2",
      "lastUpdated": "2026-08-10T09:00:00.000Z"
    },
    "scores": { "overall": 78, "ats": 82, "impact": 70, "completeness": 85 },
    "sections": [
      { "id": "uuid", "name": "Summary", "status": "Complete", "score": 90, "order": 0 }
    ],
    "skills": ["React", "Node.js", "PostgreSQL"],
    "improvements": [
      { "id": "uuid", "text": "Quantify project impact with concrete metrics.", "createdAt": "..." }
    ],
    "versions": [
      { "id": "uuid", "name": "SDE — Backend Focus", "version": "v1.2", "status": "Active", "createdAt": "...", "updatedAt": "..." }
    ]
  },
  "meta": { "timestamp": "..." }
}
```

A user with no resume content yet still gets `200` with an empty/zeroed
shape (`scores` all `0`, arrays empty, `profile` fields `null`) — never a
`404`.

## PATCH /api/v1/resume/profile

Body (every field optional):

```json
{
  "fullName": "string, optional",
  "headline": "string, optional",
  "email": "string, optional",
  "phone": "string, optional",
  "location": "string, optional",
  "linkedinUrl": "string | null, optional",
  "githubUrl": "string | null, optional",
  "portfolioUrl": "string | null, optional",
  "summary": "string, optional",
  "skills": ["string", "..."]
}
```

`skills`, when included (even as `[]`), **wholly replaces** the user's
skill list — this is a full-replace field, not a per-skill CRUD
endpoint, mirroring how `tech` works on Project Lab. Omitting `skills`
entirely leaves the existing list untouched. Duplicate skill names in
the array are silently de-duplicated. Returns the full composed
`GET /api/v1/resume` shape.

## PATCH /api/v1/resume/scores

Body: any of `{ "overall": 0-100, "ats": 0-100, "impact": 0-100, "completeness": 0-100 }`
— at least one field is required. Values outside `0-100` →
`400 VALIDATION_ERROR` (enforced by both the Zod schema and
`ResumeService`, so a future non-HTTP caller is protected too).

## POST /api/v1/resume/sections

Body:

```json
{
  "name": "string, required, unique per user",
  "status": "Complete | Needs Improvement | Pending, default Pending",
  "score": "0-100, default 0"
}
```

- **Duplicate name** for the same user → `409 CONFLICT`.
- New sections are appended to the end of the user's existing order.
- Returns `201` with the created section.

## PATCH /api/v1/resume/sections/:id

Same body as create, but every field optional, plus an optional
`order` (integer ≥ 0) to reposition the section. Renaming into a name
that collides with another of the user's sections → `409 CONFLICT`.

## DELETE /api/v1/resume/sections/:id

```json
{ "success": true, "data": { "deleted": true }, "meta": { "timestamp": "..." } }
```

## POST /api/v1/resume/improvements

Body: `{ "text": "string, required" }`. Returns `201` with the created
improvement (`{ id, text, createdAt }`). No PATCH endpoint —
improvements are add/remove only, listed newest first.

## DELETE /api/v1/resume/improvements/:id

Same `{ deleted: true }` shape as section delete.

## POST /api/v1/resume/versions

Body:

```json
{
  "name": "string, required, unique per user",
  "version": "string, required",
  "status": "Active | Draft | Archived, default Draft"
}
```

- **Duplicate name** for the same user → `409 CONFLICT`.
- Creating a version with `status: "Active"` deactivates (sets to
  `Draft`) any version that was previously Active for this user, in the
  same database transaction — at most one Active version, always.

## PATCH /api/v1/resume/versions/:id

Same body as create, every field optional. Setting `status: "Active"`
runs the same deactivate-then-activate transaction as create. Renaming
into a name that collides with another of the user's versions →
`409 CONFLICT`.

## DELETE /api/v1/resume/versions/:id

Same `{ deleted: true }` shape as section delete.

## Errors common to all `:id` routes

A resume section/improvement/version id that doesn't exist, or belongs
to a different user, always returns `404 NOT_FOUND` — never a `403`, so
existence of another user's resume content is never leaked.
