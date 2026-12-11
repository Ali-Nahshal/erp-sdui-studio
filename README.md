# ERP SDUI Studio

Server-Driven UI (SDUI) form & dashboard builder for ERP workflows.

Admins compose screens in a visual editor. Screens are persisted as a **recursive JSON
component tree** in SQL Server and rendered at runtime by a **component registry +
recursive renderer** in Next.js. The JSON is the source of truth — there are no
hand-written React pages per screen.

## Status

Milestone 0 (repo setup) in progress. See `AGENTS.md` for the full milestone plan,
locked stack decisions, and workflow rules.

## Stack

| Layer    | Technology                                                       |
| -------- | ---------------------------------------------------------------- |
| Backend  | ASP.NET Core Web API, .NET 7 (`net7.0`), controllers, EF Core 7  |
| Database | SQL Server Express (`.\SQLEXPRESS`, database `ErpSduiBuilderDb`) |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, Zod       |
| Tooling  | pnpm (monorepo + frontend), Git (feature-branch workflow)        |
| Testing  | Playwright E2E + GitHub Actions (Milestone 5)                    |

## Prerequisites

- .NET SDK **7.0** — `dotnet --list-sdks`
- Node.js **>= 22** — `node -v`
- pnpm **11+** — `pnpm -v` (install via `corepack enable` or `npm i -g pnpm`)
- SQL Server Express running on the local default instance `.\SQLEXPRESS`

## Repository layout

```text
erp-sdui-studio/
  backend/    ASP.NET Core Web API (.NET 7)
  frontend/   Next.js App Router app
  README.md   this file
  AGENTS.md   architecture, contracts, milestone plan, workflow rules
```

## Getting started

First-time setup, once per clone. The root and `frontend/` are **two separate pnpm roots**
(there is no root workspace), so each has its own lockfile and its own install:

```powershell
pnpm install                  # root tooling (concurrently)
pnpm -C frontend install      # frontend deps (Next.js, React, Tailwind)
dotnet restore backend        # .NET packages
```

Run both apps in one terminal:

```powershell
pnpm dev
```

Or separately, in two terminals:

```powershell
dotnet run --project backend  # API     -> http://localhost:5000
pnpm -C frontend dev          # web app -> http://localhost:3000
```

## Local URLs

| Service         | URL                                   |
| --------------- | ------------------------------------- |
| Frontend        | http://localhost:3000                 |
| Backend         | http://localhost:5000                 |
| Swagger UI      | http://localhost:5000/swagger         |
| Sample endpoint | http://localhost:5000/weatherforecast |

`http://localhost:5000/` is **404 by design** — only `/weatherforecast` and Swagger are
mapped. A 404 means Kestrel is up; a connection error means it is down.

## Root scripts

| Script                | Action                              |
| --------------------- | ----------------------------------- |
| `pnpm dev`            | Run backend + frontend concurrently |
| `pnpm dev:backend`    | `dotnet run --project backend`      |
| `pnpm dev:frontend`   | `pnpm -C frontend dev`              |
| `pnpm build`          | Build backend, then frontend        |
| `pnpm build:backend`  | `dotnet build backend`              |
| `pnpm build:frontend` | `pnpm -C frontend build`            |
| `pnpm lint`           | `pnpm -C frontend lint`             |

## Notes

- **Path constraint:** the repo path must not contain `#`, `%` or `[`. Turbopack parses the
  project path as a URL and truncates at `#`, failing with
  `webpack loader path "D:\C" is outside configured roots`. Current path:
  `D:\CSharp\ASP.NET\Projects\erp-sdui-studio`.
- **Protected `main`:** the initial setup commit is the only direct commit to `main`.
  Everything after goes on `feat/milestone-N-...` and merges via Pull Request. A local
  `.git/hooks/pre-commit` guard rejects commits while `HEAD` is `main`. See `AGENTS.md` §4.
- **pnpm module purge prompt:** after moving/renaming the repo, pnpm may ask to reinstall
  `node_modules` from scratch. Answer `y`, or pass `--config.confirmModulesPurge=false`
  for non-interactive runs (required in CI).
