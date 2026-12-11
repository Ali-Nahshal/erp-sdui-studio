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
- Node.js **>= 20** — `node -v`
- pnpm **9+** — `pnpm -v` (install via `corepack enable` or `npm i -g pnpm`)
- SQL Server Express running on the local default instance `.\SQLEXPRESS`

## Repository layout

```text
erp-sdui-studio/
  backend/    ASP.NET Core Web API (.NET 7)
  frontend/   Next.js App Router app
  README.md   this file
  AGENTS.md   architecture, contracts, milestone plan, workflow rules
```
