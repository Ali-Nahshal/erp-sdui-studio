# ERP SDUI Builder — Step-by-Step Mentor Plan

## Project summary (locked)

Build a full-stack **Server-Driven UI (SDUI) Form & Dashboard Builder** for ERP workflows.

- Admins compose screens in a visual editor.
- Layouts are stored as a **recursive JSON component tree** in SQL Server via ASP.NET Core Web API.
- Next.js (TypeScript) renders screens dynamically using a **Component Registry + Recursive Renderer**.
- Dynamic form submissions are stored as JSON payloads.

Source of truth for screens: **layout schema JSON** (not hardcoded React pages).

---

## Locked environment & workflow rules

### 1) Environment & monorepo setup

- **Monorepo folder name:** `erp-sdui-studio`
- **Structure:** single monorepo containing `/backend` and `/frontend` (plus a root `package.json` for running both concurrently).
- **Package manager:** `pnpm` (use pnpm for frontend and root tooling).
- **Backend runtime:** .NET 7 (`net7.0`) with EF Core `7.0.*` packages and standard **Controllers**.
- **Database:** local SQL Server, database `ErpSduiBuilderDb`  
  `Server=.;Database=ErpSduiBuilderDb;Trusted_Connection=True;TrustServerCertificate=True;`
  > **Deviation from the original plan (locked):** the plan specified `Server=.\SQLEXPRESS`, but
  > this machine has no `SQLEXPRESS` instance — only the default instance `MSSQLSERVER`
  > (SQL Server 2022, `DESKTOP-JHONPHE`), verified reachable via `sqlcmd -S .`. The original
  > string fails with `Error Locating Server/Instance Specified`.
- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS + Zod.
- **Architecture pattern:** Recursive Server-Driven UI (Component Registry + Recursive Tree Renderer).
- **Local dev ports (default):** frontend `http://localhost:3000`, backend ASP.NET defaults (`http://localhost:5000` / `https://localhost:5001`) unless scaffolded differently.

### 2) Strict "Mentor Mode" rules (IMPORTANT)

- The assistant will **NOT** write or edit project files for the user.
- The user builds the entire project by hand.
- Guidance is **one small step at a time**, starting from naming the monorepo folder, initializing Git, and scaffolding `/backend` and `/frontend`.
- For every step, the assistant will:
  1. Tell the user exactly what to do (exact CLI command to run or file to create).
  2. Explain **why** we are doing it and **what happens under the hood**.
  3. Wait for the user to confirm they finished and understood before giving the next step.
- No implementation changes will be made by the assistant; only guidance, explanations, and review feedback.

### 3) Persistent context rule

- Create a root `AGENTS.md` in the project during Milestone 0.
- `AGENTS.md` must summarize architecture, stack versions, and the strict Mentor Mode rules so future OpenCode sessions understand the project immediately.

### 4) Git workflow & protected `main` (locked)

- **Protected `main`:** Direct commits and direct pushes to `main` are forbidden once the initial setup commit is made.
- **Feature branch workflow:** All milestone work happens on feature branches (e.g. `feat/milestone-0-setup`, `feat/milestone-1-backend`) and lands on `main` only via Pull Request.
- **Local pre-commit guard (Milestone 0):** after the initial setup commit, install `.git/hooks/pre-commit`, which blocks `git commit` whenever `HEAD` is `main` (non-zero exit + message naming the current branch). Verify it by attempting a commit on `main` and confirming rejection.
- **GitHub branch protection + CI (Milestone 5):** configure branch protection rules on `main` that block direct pushes, require Pull Requests, and require passing GitHub Actions checks (implemented in Milestone 5 — see below).
- **Enforcement order:** the local hook is a convenience guard; GitHub branch protection is the real enforcement. Both are required.
- **Accepted MVP limits:** `.git/hooks/` is unversioned and local-only; `git commit --no-verify` bypasses the hook; nothing locally blocks `git push`. Optional later upgrade: move the script to `.githooks/pre-commit` and set `git config core.hooksPath .githooks` so it is committed and shared.

---

## Core contract (must stay consistent across backend/frontend)

### Recursive node shape (v1)

Every layout uses this structure:

```json
{
  "id": "node-root-1",
  "type": "Section",
  "props": {
    "title": "Customer Registration",
    "columns": 2
  },
  "children": [
    {
      "id": "node-field-1",
      "type": "TextInput",
      "props": {
        "name": "companyName",
        "label": "Company Name",
        "required": true,
        "placeholder": "Enter company name"
      }
    }
  ]
}
```

### Contract rules

- `id`: stable unique string (GUID recommended).
- `type`: must be a known component type.
- `props`: must match the component type's schema.
- `children`: optional array; only valid for container components.
- Unknown node types must be handled safely (reject on save / safe fallback in UI as appropriate).
- Frontend must **never trust raw DB JSON** without Zod validation.
- Backend must validate JSON structure on create/update (and validate submissions).

### MVP component types (locked for initial build)

- `Section` (container)
- `StatCard` (display)
- `TextInput` (field)
- `SelectInput` (field)
- `SubmitButton` (action)

> Note: `Grid` is mentioned in spec text; add after the MVP renderer is stable (same registry pattern), unless a real need appears earlier.

---

## Data model (SQL Server / EF Core)

### `LayoutDefinitions` (UI blueprints)

- `Id` (Guid, PK)
- `Slug` (string, unique index, e.g. `customer-onboarding`)
- `Title` (string)
- `Category` (string: `"Form"` | `"Dashboard"`)
- `SchemaJson` (nvarchar(max), recursive JSON node tree)
- `IsPublished` (bool)
- `CreatedAt` (DateTime)
- `UpdatedAt` (DateTime)

### `FormSubmissions` (form responses)

- `Id` (Guid, PK)
- `LayoutId` (Guid, FK -> `LayoutDefinitions.Id`)
- `PayloadJson` (nvarchar(max), key-value answers)
- `SubmittedAt` (DateTime)

### MVP submission payload shape

Flat object keyed by field `name`:

```json
{
  "companyName": "Acme",
  "industry": "Retail"
}
```

---

## API contract (ASP.NET Core Web API, Controllers)

- `GET /api/layouts` — list all saved forms and dashboards
- `GET /api/layouts/{slug}` — fetch a specific layout by slug
- `POST /api/layouts` — create a layout definition (with server-side JSON structure validation)
- `PUT /api/layouts/{id}` — update layout schema
- `POST /api/submissions/{slug}` — validate and save submission payload

### Backend quality rules

- Use DTOs (do not expose EF entities directly).
- Use service layer (no fat controllers).
- Return proper HTTP status codes (`200`, `201`, `400`, `404`, `409`, etc.).
- Validate schema JSON on write endpoints.
- Validate submission payload against the layout schema (required fields, known field names, basic type checks).

---

## Frontend routes (Next.js App Router)

- `/editor/[slug]` — client-side visual builder (split screen: structure/palette, preview, props inspector)
- `/view/[slug]` — SSR runtime that fetches layout from API, validates with Zod, renders dynamically, submits form data

### Frontend quality rules

- TypeScript strict mindset (no untrusted raw JSON).
- Zod runtime validation for API responses and node schema.
- `COMPONENT_MAP` maps `node.type` -> React component.
- `DynamicRenderer` validates, resolves components, renders recursively, and passes form state.
- Tree-edit helpers must be **pure and immutable** (`insertNode`, `updateNodeProps`, `deleteNode`, etc.).
- Use stable node IDs (never array index as identity).

---

## Recommended repo structure (target)

```text
erp-sdui-studio/
  backend/
    (ASP.NET Core Web API project)
      Controllers/
      Application/Services/
      Application/Validation/
      Contracts/
      Domain/Entities/
      Infrastructure/Data/
  frontend/
    src/
      app/
        editor/[slug]/page.tsx
        view/[slug]/page.tsx
      components/
        builder/
        erp/
      lib/
        schema/
        renderer/
        tree/
        api/
  .github/workflows/        (Milestone 5)
  AGENTS.md                 (created in Milestone 0)
  package.json              (root scripts, pnpm)
  pnpm-workspace.yaml       (if needed)
  .gitignore
  README.md
```

(Exact folder names may be adjusted slightly during scaffolding, but the separation of concerns must remain clear.)

---

## Milestone plan (with acceptance criteria)

## Milestone 0 — Repo setup & tooling foundation (mentor starts here)

**Goal:** clean monorepo, both apps scaffolded, local dev loop ready, persistent context documented.

### Steps

1. Create monorepo folder named `erp-sdui-studio` and enter it.
2. Initialize Git and confirm the default branch is `main` (`git branch -M main` if it is not).
3. Create root `.gitignore` (covers .NET, Node/Next.js, OS/editor files).
4. Create root `README.md` (run instructions) and root `package.json` (convenience scripts, pnpm).
5. Create root `AGENTS.md` (persistent context for future OpenCode sessions). It must include:
   - project purpose/architecture summary (Server-Driven UI, JSON component tree, registry + recursive renderer)
   - monorepo structure (`/backend`, `/frontend`)
   - locked stack versions/choices (.NET 7 / `net7.0`, EF Core `7.0.*`, ASP.NET Controllers, SQL Server Express connection string, Next.js App Router, TypeScript, Tailwind, Zod, pnpm)
   - API/routes summary and core node contract
   - strict Mentor Mode rules (assistant does NOT write/edit project files; one step at a time; explain why + under the hood; wait for confirmation)
   - locked Git workflow rules (protected `main`, feature branches + PRs, local pre-commit guard)
6. Make the **initial setup commit directly on `main`** — the one and only permitted direct commit to `main`. Keep it to repo-level docs/config only (no app code).
7. Install the local pre-commit guard at `.git/hooks/pre-commit` (saved with LF line endings, `#!/bin/sh`). Verify: a commit attempt on `main` must be rejected.
8. Create and switch to the milestone branch: `git switch -c feat/milestone-0-setup`. All remaining Milestone 0 work happens here — never on `main`.
9. Create `/backend` and `/frontend` folders.
10. Scaffold ASP.NET Core Web API (.NET 7, controllers) in `/backend`.
11. Scaffold Next.js (TypeScript, App Router, Tailwind) in `/frontend` using `pnpm`.
12. Confirm both apps run locally.
13. Commit on the feature branch and merge into `main` via Pull Request (manual review for now; CI becomes a required check in Milestone 5).

### Acceptance criteria

- Repo exists as `erp-sdui-studio` with clear `/backend` and `/frontend` separation.
- `dotnet run` works for backend.
- `pnpm dev` (or the chosen frontend script) works for frontend.
- Root `AGENTS.md` exists and accurately captures architecture + stack + Mentor Mode rules.
- Git tracks the project with a sensible `.gitignore`.
- `main` contains exactly one direct commit (the initial setup commit); every later change reached `main` through a Pull Request.
- `.git/hooks/pre-commit` exists and verifiably rejects commits while `HEAD` is `main` (tested once).
- `feat/milestone-0-setup` was merged into `main` via a Pull Request.

---

## Milestone 1 — Backend foundation (ASP.NET Core + EF Core + SQL Server)

**Goal:** reliable persistence + CRUD endpoints + server-side schema validation.

### Steps

1. Add EF Core 7 packages and configure SQL Server Express connection string.
2. Create domain entities: `LayoutDefinition`, `FormSubmission`.
3. Create `AppDbContext` and entity configuration (constraints, unique slug, FK, lengths).
4. Create initial migration and update database.
5. Create DTOs/contracts for layout create/update/list/detail.
6. Create layout service + schema validation service.
7. Implement `LayoutsController` endpoints:
   - `GET /api/layouts`
   - `GET /api/layouts/{slug}`
   - `POST /api/layouts`
   - `PUT /api/layouts/{id}`
8. Add proper status codes and error responses.
9. Seed or manually create one sample layout (spec example) for testing.

### Server-side schema validation (minimum)

- JSON is parseable.
- Root node has required fields (`id`, `type`, `props`).
- `type` is allowed.
- `children` is valid when present.
- Container/leaf rules are respected (e.g., `Section` may have children; field nodes generally do not).
- Field nodes that collect data must have valid `props.name`.

### Acceptance criteria

- DB `ErpSduiBuilderDb` is created with both tables.
- Can create/list/get/update layouts via API.
- Invalid schema JSON is rejected with clear `400` response.
- Sample `customer-onboarding` layout can be fetched by slug.

---

## Milestone 2 — Frontend dynamic renderer (safe runtime)

**Goal:** render stored schema JSON dynamically and safely.

### Steps

1. Define TypeScript types + Zod schemas for the node contract (discriminated union by `type`).
2. Build API client/helper for fetching layout by slug.
3. Build `COMPONENT_MAP` for MVP components.
4. Build `DynamicRenderer` (recursive, validates schema, resolves component).
5. Implement MVP ERP components:
   - `Section`
   - `StatCard`
   - `TextInput`
   - `SelectInput`
   - `SubmitButton`
6. Create `/view/[slug]` page (SSR fetch from backend).
7. Add safe error UI for invalid schema / unknown type / fetch failure.

### Acceptance criteria

- `/view/customer-onboarding` renders the seeded layout.
- Invalid DB JSON does not crash the app (controlled error state).
- Unknown node types are handled explicitly and safely.
- Component props are type-safe and validated.

---

## Milestone 3 — Live form submission flow

**Goal:** collect user input from dynamic form and persist submissions.

### Steps

1. Add form state management in runtime (`values`, `onChange`, submit handler).
2. Connect field components (`TextInput`, `SelectInput`) to form state by `props.name`.
3. Implement `POST /api/submissions/{slug}` in frontend.
4. Implement backend submission DTO/service/controller logic.
5. Validate submission payload on backend:
   - layout exists
   - required fields present
   - only expected keys (recommended)
   - basic value type checks
6. Save `FormSubmissions` row and return success response.
7. Show success/error feedback in `/view/[slug]`.

### Acceptance criteria

- Submitting a rendered form creates a row in `FormSubmissions`.
- Payload JSON contains submitted key-value answers.
- Missing required fields returns a clear `400` error.
- UI shows confirmation on success and error on failure.

---

## Milestone 4 — Visual editor (`/editor/[slug]`)

**Goal:** admins can create/edit layouts without writing JSON manually.

### Steps

1. Create editor page layout (split screen): tree/palette, canvas preview, props inspector.
2. Load layout by slug into local editor state.
3. Implement pure immutable tree helpers by `node.id`:
   - `insertNode`
   - `updateNodeProps`
   - `deleteNode`
   - (optional) `moveNode`
4. Add node creation with generated GUID IDs.
5. Wire props inspector to selected node.
6. Reuse `DynamicRenderer` for live preview.
7. Save changes via `PUT /api/layouts/{id}` (and support create flow if needed).
8. Handle loading/saving/error states.

### Acceptance criteria

- Admin can add, edit, and remove nodes visually.
- Changes persist to backend and appear in `/view/[slug]`.
- Tree updates are immutable and ID-based (no index-based mutation bugs).
- Editor prevents obviously invalid node props before save (basic UX validation).

---

## Milestone 5 — Testing & CI (Playwright + GitHub Actions)

**Goal:** automated confidence for the core SDUI flow and a green CI pipeline.

### Steps

1. Add Playwright to the frontend (pnpm) and initialize config.
2. Add E2E tests for the critical flow:
   - view a seeded layout (`/view/[slug]`)
   - render expected fields
   - submit form successfully
   - (optional) verify editor can edit and save a node
3. Add test data/setup strategy (seeded layout, local DB/test environment handling).
4. Add scripts for local E2E runs (including starting backend/frontend as needed).
5. Create GitHub Actions workflow in `.github/workflows/` that:
   - checks out code
   - sets up .NET 7 SDK
   - sets up Node + pnpm
   - restores/builds backend (`dotnet restore`, `dotnet build`)
   - installs/builds frontend (`pnpm install`, `pnpm build`)
   - installs Playwright browsers
   - runs Playwright tests
6. Make CI environment deterministic (env vars, DB strategy, ports).
7. Configure **GitHub branch protection rules on `main`**:
   - require a Pull Request before merging (≥1 approval, stale approvals dismissed)
   - require status checks to pass (`backend build`, `frontend build`, `playwright e2e`)
   - require branches to be up to date before merging
   - block force pushes and branch deletion
   - disable direct pushes (rules apply to administrators too)
8. Verify protection end to end: `git push origin main` must be rejected, and a PR with a failing CI run must show the merge button blocked.

### Acceptance criteria

- Playwright tests pass locally from a documented command.
- GitHub Actions workflow runs on push/PR (as configured).
- CI builds both .NET 7 backend and Next.js frontend.
- CI runs Playwright E2E tests and reports failures clearly.
- Direct push to `main` is rejected by GitHub branch protection (verified once).
- A PR with failing CI cannot be merged; a PR with green CI can.

---

## Cross-cutting concerns (implement as needed during milestones)

### Validation

- **Backend:** validate layout schema on create/update; validate submissions on submit.
- **Frontend:** Zod-validate all API/JSON data before rendering.

### Error handling

- Consistent API error shape (message + optional details/field errors).
- UI fallback states for fetch/validation/save failures.

### CORS / local dev

- Configure backend CORS to allow frontend local origin during development.
- Store frontend API base URL in env config (e.g. `.env.local`).

### Versioning / extensibility

- Keep schema versioning in mind (`v1` implicit for now).
- Adding a new component should only require:
  1. schema/type definition
  2. component implementation
  3. registry entry
  4. backend validation support (if needed)

### Security / scope (MVP)

- No auth/roles in MVP unless added later (spec mentions role-based context, but not required for initial build).
- No arbitrary code execution from schema.
- Only whitelisted component types and props.

---

## Suggested first vertical slice (recommended for confidence)

Before building the full editor, complete this thin end-to-end slice:

1. Backend can store and return one seeded `customer-onboarding` layout.
2. Frontend `/view/customer-onboarding` fetches it, validates it, and renders it.
3. Form submit posts to backend and stores a submission row.

This proves the architecture early (DB -> API -> Zod -> Renderer -> Submit -> DB).

---

## Definition of done (overall MVP)

- Monorepo runs locally (`backend` + `frontend`).
- Layouts are stored/retrieved as recursive JSON trees in SQL Server.
- Dynamic renderer supports MVP component types safely.
- Form submissions are validated and stored.
- Editor can modify layout JSON visually and persist changes.
- Playwright E2E + GitHub Actions CI are in place (Milestone 5).
- Code follows the locked rules: clean backend layering, strict frontend validation, immutable tree updates.

---

## Locked decisions (confirmed)

- Package manager: **pnpm**
- Monorepo folder name: **`erp-sdui-studio`**
- Root `package.json`: **yes, include in Milestone 0** (convenience scripts)
- Local ports: frontend `3000`, backend ASP.NET defaults (`5000/5001`) unless scaffold differs
- MVP component scope: `Section`, `StatCard`, `TextInput`, `SelectInput`, `SubmitButton` first; `Grid` later
- Auth: **out of scope for MVP**
- Schema JSON in DTOs: prefer **structured JSON object** (typed node object / `JsonElement`) over raw escaped JSON string
- Mentor mode: **strict** (no project file edits by assistant; one step at a time; explain why + under the hood; wait for confirmation)
- Testing/CI: **Milestone 5** adds Playwright E2E + GitHub Actions (build .NET 7 + Next.js + run Playwright)
- Git workflow: **protected `main`** — one initial setup commit only, then feature branches + Pull Requests
- Local guard: **`.git/hooks/pre-commit`** blocks commits while on `main` (Milestone 0; local-only, bypassable via `--no-verify`)
- Enforcement: **GitHub branch protection** on `main` with required PR + required CI checks (Milestone 5)

---

## Mentor session protocol (how we will proceed)

When the user says "next" (or confirms a step), the assistant will:

1. Give **one small step only**.
2. Provide the **exact command** or the **exact file to create**.
3. Explain **why** and **what happens under the hood**.
4. Give a quick "done when" check.
5. Wait for user confirmation before moving on.

---

## Current session status (update as milestones progress)

> This section is the **only** progress ledger. The milestone step lists above are the
> plan of record and are never annotated inline — status lives here only, to avoid drift.

- **Milestone 0, Step 1 — done:** monorepo folder `D:\CSharp\ASP.NET\Projects\erp-sdui-studio` exists.
- **Path constraint (locked):** the repo path must contain no `#`, `%` or `[` — Turbopack
  misparses them as URL fragments and fails with
  `webpack loader path "D:\C" is outside configured roots`. The original `D:\C#\...` path hit
  exactly this; the folder was renamed to `D:\CSharp\...`.
- **Milestone 0, Step 2 — done:** `git init`; default branch `main`.
- **Milestone 0, Step 3 — done:** root `.gitignore` created and verified with `git check-ignore` (`bin`/`obj`, `node_modules`).
- **Milestone 0, Step 4 — done:** root `README.md` + root `package.json` (pnpm scripts + `concurrently`); root `pnpm-lock.yaml` generated.
- **Milestone 0, Step 5 — done early** (before Steps 3–4, since the rules file must exist before the work it governs): root `AGENTS.md` created and extended with rule 4.
- **Milestone 0, Step 6 — done:** initial setup commit `9cafc22` directly on `main` (repo docs/config only, 5 files). This is the one and only permitted direct commit to `main`.
- **Milestone 0, Step 7 — done:** `.git/hooks/pre-commit` installed (LF-only, `#!/bin/sh`) and verified in both directions — rejects a commit on `main`, permits one on a feature branch.
- **Milestone 0, Step 8 — done:** working branch `feat/milestone-0-setup` created from `main`.
- **Milestone 0, Step 9 — done:** `backend/` and `frontend/` folders created.
- **Milestone 0, Step 10 — done:** ASP.NET Core 7 Web API scaffolded in `backend/` as project `ErpSdui.Api` (SDK `7.0.200` template defaults to controllers); `dotnet build backend` clean.
- **Milestone 0, Step 11 — done:** Next.js `16.5.1` (App Router, TypeScript, Tailwind 4, `src/`, `@/*` alias) scaffolded in `frontend/` with pnpm; no nested `.git`.
- **Milestone 0, Step 12 — done:** both apps run. Backend pinned to `http://localhost:5000` (https `5001`) in `backend/Properties/launchSettings.json`; frontend renders on `http://localhost:3000`; `pnpm -C frontend build` succeeds; `pnpm dev` runs both under `concurrently`.
- **Environment confirmed:** .NET SDK `7.0.200`, Node `v24.15.0`, pnpm `11.9.0`; `engines.node` = `>=22`.
- **Milestone 1 branch:** `feat/milestone-1-backend`, cut from `main` @ `ee3afaa`.
- **Milestone 1, Step 1 — done:** EF Core `SqlServer` + `Design` added at **`7.0.0`** (not `7.0.20`). Reason: `api.nuget.org` is unreachable from this machine and 7.0.0 was the only fully cached version. Installed with `--version 7.0.0 --no-restore` + warm global package cache. Bump to latest `7.0.x` once online.
- **Milestone 1, Step 2 — done:** connection string in `appsettings.json` (`ConnectionStrings:Default` → `Server=.`); EF SQL logging enabled in `appsettings.Development.json`.
- **Network constraint (active):** `api.nuget.org` and other dev hosts are blocked from this machine; the ISP DNS returns a sinkhole IP (`185.200.125.x`). A local proxy client (`127.0.0.1:12334`) is normally required and was off. `dotnet-ef` (needed in Step 4) requires `microsoft.codeanalysis.*`, which is **not** in the local cache — Step 4 is blocked until the proxy is running.
- **Milestone 1, Step 3 — done:** `backend/Domain/Entities/{LayoutDefinition,FormSubmission}.cs`.
- **Milestone 1, Step 4 — done:** `Infrastructure/Data/AppDbContext.cs` (max lengths, unique slug index, explicit cascade, `ApplyTimestamps` on both `SaveChanges` overloads) + DI in `Program.cs` with a fail-fast connection-string guard.
- **Milestone 1, Step 5 — done:** `dotnet-ef` 7.0.0 → migration `20261212133626_InitialCreate`; `database update` created `ErpSduiBuilderDb` with `LayoutDefinitions`, `FormSubmissions` and a unique `IX_LayoutDefinitions_Slug`. DTOs in `backend/Contracts/Layouts/` (list omits `schema`; requests carry a structured `JsonElement`).
- **Milestone 1, Step 6 — done:** `Application/Validation/LayoutSchemaValidator.cs` (recursive, accumulates errors, `$.children[n]` paths, type allowlist, container/leaf + `props.name` rules) and `Application/Services/{ServiceResult,LayoutService}.cs` (slug uniqueness, category allowlist, `JsonElement`↔`string` boundary).
- **Milestone 1, Step 7 — done:** `Controllers/LayoutsController.cs` + `Contracts/Common/ApiErrorResponse.cs`; `ServiceErrorKind` → `400`/`404`/`409`/`500`; `{id:guid}` route constraint.
- **Milestone 1, Step 8 — done:** all four endpoints exercised via Swagger — `201` + `Location`, list omits schema, detail returns `schema` as a JSON object (not a string), three distinct `400` shapes, duplicate slug `409`, `PUT` advances `updatedAt` only; `ISJSON(SchemaJson) = 1` in SQL.
- **Milestone 1, Step 9 — done:** `DateTimeKind` fix — `Infrastructure/Data/ValueConverters/UtcDateTimeConverter.cs` applied to `CreatedAt`/`UpdatedAt`/`SubmittedAt`; every endpoint returns `...Z` and list/detail agree byte-for-byte. No migration (a converter isn't part of the model snapshot).
- **Milestone 1, Step 10 — done:** `WeatherForecast*` removed; converter moved under `ValueConverters/`; sample `customer-onboarding` layout present in the DB; local work ready to commit and push for PR #2.
- **Tech debt (deferred, deliberate):** `CancellationToken` not threaded through controller/service; the `AnyAsync` slug check can lose a race to the unique index and surface as `500` (needs `DbUpdateException` → `409`, likely a global exception handler); EF packages still at `7.0.0`; sample layout created by hand — no seeder (Milestone 5 owns the test-data strategy).
- **Milestone 2 — done (PR #3, merge `b10a231`):** Zod node/layout schemas (`frontend/src/lib/schema/`); typed `getLayoutBySlug` returning `ApiResult` (`frontend/src/lib/api/`); 5 MVP ERP components (`frontend/src/components/erp/`); `COMPONENT_MAP` + recursive `DynamicRenderer` (`frontend/src/lib/renderer/`); `/view/[slug]` SSR page with safe error states; `export const instant = false` for Next 16 `cacheComponents`.
- **Milestone 3 — done (PR #4, merge `14fb1bc`):** CORS for `http://localhost:3000` + dev HTTPS-redirect disabled (`backend/Program.cs`); `POST /api/submissions/{slug}` with `SubmissionService` (payload object/required/unknown/type/SelectInput option validation from layout field nodes) persisting `FormSubmission` flat JSON; frontend `postSubmission` + client `LayoutForm` (controlled state, submit/reset, success/error UI) wired into `/view/[slug]`; verified end-to-end (200 row in DB, 400/404 cases).
- **Milestone 4 — done (PR #5, merge `fcfa884`):** pure immutable tree helpers (`frontend/src/lib/tree/tree-utils.ts`: `updateNodeProps`/`insertChildNode`/`removeNode` by node id); `/editor/[slug]` (SSR load + client `EditorScreen`) with structure tree, live `DynamicRenderer` preview, props inspector, palette add + delete, and Save via `PUT /api/layouts/{id}` (`frontend/src/lib/api/update-layout.ts`); verified edit → save → refresh/view persists.
- **Milestone 5 — done (pending PR #6):** Playwright `1.66.0` (Chromium) in `frontend`; `frontend/playwright.config.ts` starts backend+frontend via `webServer` (reuses locally, fresh in CI); self-seeding E2E `frontend/e2e/view-customer-onboarding.spec.ts` passes. GitHub Actions `.github/workflows/ci.yml` job `build-and-e2e` builds backend/frontend, applies EF migrations against a SQL Server service, and runs Playwright on PR/push to `main`. GitHub ruleset on `main` requires PR + required `build-and-e2e` status check (no admin bypass); direct push verified rejected (`GH013`).
- **Next step:** Merge PR #6 (Create a merge commit), then sync local `main` and delete `feat/milestone-5-ci`.
