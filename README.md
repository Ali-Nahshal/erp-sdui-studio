# ERP SDUI Studio

Server-Driven UI (SDUI) form & dashboard builder for ERP workflows.

Admins compose screens in a visual editor. Screens are persisted as a **recursive JSON
component tree** in SQL Server and rendered at runtime by a **component registry +
recursive renderer** in Next.js. The JSON is the source of truth — there are no
hand-written React pages per screen.

## Status

MVP complete (Milestones 0–5). See `AGENTS.md` for the full milestone plan,
locked decisions, and the progress ledger.

## Stack

| Layer    | Technology                                                          |
| -------- | ------------------------------------------------------------------- |
| Backend  | ASP.NET Core Web API, .NET 7 (`net7.0`), controllers, EF Core 7     |
| Database | SQL Server (default instance `.`, database `ErpSduiBuilderDb`)      |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, Zod          |
| Tooling  | pnpm (frontend + root scripts), Git (feature-branch workflow + PRs) |
| Testing  | Playwright E2E + GitHub Actions (`build-and-e2e`)                   |

## Prerequisites

- .NET SDK **7.0** — `dotnet --list-sdks`
- Node.js **>= 22** — `node -v`
- pnpm **11+** — `pnpm -v` (install via `corepack enable` or `npm i -g pnpm`)
- SQL Server running on the local default instance `.` (Windows auth)

## Repository layout

```text
erp-sdui-studio/
  backend/                 ASP.NET Core Web API (.NET 7)
  frontend/                Next.js App Router app
    e2e/                   Playwright E2E tests
  .github/workflows/ci.yml GitHub Actions (build + E2E)
  AGENTS.md                architecture, contracts, plan, progress ledger
  README.md                this file
```

## Getting started

First-time setup (per clone). The root and `frontend/` are separate pnpm roots (no root
workspace), so install each:

```powershell
pnpm install                  # root tooling (concurrently)
pnpm -C frontend install      # frontend deps (Next.js, React, Tailwind)
dotnet restore backend        # .NET packages
```

Create/update the database (first time, or after new migrations):

```powershell
dotnet tool install --global dotnet-ef --version 7.0.0   # once, if needed
dotnet ef database update --project backend --startup-project backend
```

Run both apps:

```powershell
pnpm dev
```

Or separately, in two terminals:

```powershell
dotnet run --project backend  # API     -> http://localhost:5000
pnpm -C frontend dev          # web app -> http://localhost:3000
```

## Try it (end-to-end)

1. Start the backend (`dotnet run --project backend`) and frontend (`pnpm -C frontend dev`).
2. Open the sample layout (slug: `customer-onboarding`):
   - **View (render + submit):** http://localhost:3000/view/customer-onboarding
   - **Editor (edit + save):** http://localhost:3000/editor/customer-onboarding
3. In the editor, change a field label and click **Save**; refresh `/view/customer-onboarding` to see the change.
4. In `/view/customer-onboarding`, fill the form and submit — the submission is validated and stored in SQL Server (`FormSubmissions`).

> On a fresh database, migrations create the tables but not the sample row. Create the
> `customer-onboarding` layout via `POST /api/layouts` (see the schema contract in
> `AGENTS.md`), or run the Playwright E2E test once (`pnpm -C frontend test:e2e`), which
> self-seeds it via the API when missing.

## Local URLs

| Service         | URL                                              |
| --------------- | ------------------------------------------------ |
| Frontend        | http://localhost:3000                            |
| View (sample)   | http://localhost:3000/view/customer-onboarding   |
| Editor (sample) | http://localhost:3000/editor/customer-onboarding |
| Backend API     | http://localhost:5000                            |
| Swagger UI      | http://localhost:5000/swagger                    |

The backend root `http://localhost:5000/` returns 404 by design (only `/api/*` and Swagger
are mapped). A 404 there means Kestrel is up.

## API (layouts + submissions)

- `GET /api/layouts` — list layouts
- `GET /api/layouts/{slug}` — fetch a layout (includes schema)
- `POST /api/layouts` — create a layout
- `PUT /api/layouts/{id}` — update a layout
- `POST /api/submissions/{slug}` — validate + store a form submission

## Root scripts

| Script                      | Action                                                 |
| --------------------------- | ------------------------------------------------------ |
| `pnpm dev`                  | Run backend + frontend concurrently                    |
| `pnpm dev:backend`          | `dotnet run --project backend`                         |
| `pnpm dev:frontend`         | `pnpm -C frontend dev`                                 |
| `pnpm build`                | Build backend, then frontend                           |
| `pnpm build:backend`        | `dotnet build backend`                                 |
| `pnpm build:frontend`       | `pnpm -C frontend build`                               |
| `pnpm lint`                 | `pnpm -C frontend lint`                                |
| `pnpm -C frontend test:e2e` | Run Playwright E2E (starts backend/frontend if needed) |

## Notes

- **Path constraint:** the repo path must not contain `#`, `%`, or `[` (Turbopack parses the
  path as a URL and breaks on `#`). Example valid path: `D:\CSharp\ASP.NET\Projects\erp-sdui-studio`.
- **SQL Server instance:** the original plan used `.\SQLEXPRESS`; this environment uses the
  default instance `.` (see `AGENTS.md`).
- **Protected `main`:** direct commits/pushes to `main` are blocked by a local pre-commit
  hook and by a GitHub ruleset (PR required + `build-and-e2e` check). Work goes on
  `feat/...` branches and merges via PR.
- **pnpm module purge prompt:** after moving/renaming the repo, pnpm may ask to reinstall
  `node_modules`. Answer `y`, or pass `--config.confirmModulesPurge=false` for
  non-interactive runs (CI).
