# Bootcamp Starter

A generic full-stack starter for bootcamp projects. Multi-tenant auth scaffolding is wired in; build your features on top.

## What's included

| Layer       | Tech                                                               |
| ----------- | ------------------------------------------------------------------ |
| API         | NestJS 11, Zod validation, BullMQ                                  |
| Web         | Next.js 16 (App Router), React 19, Tailwind v4, shadcn/ui, SWR     |
| Database    | PostgreSQL 18 via Prisma                                           |
| Queue       | Redis + BullMQ                                                     |
| Email (dev) | Mailpit                                                            |
| Files (dev) | RustFS, S3-compatible object storage                               |
| Build       | Turborepo                                                          |
| AI guidance | Single [`AGENTS.md`](AGENTS.md) for Claude / Cursor / Codex / etc. |

Pre-built: cookie-based magic-link auth, multi-tenant organization model (`SUPER_ADMIN` / `ORG_ADMIN` / `MEMBER` roles), BullMQ-backed email sending, S3 file storage.

## Prerequisites

- [Node.js 24 LTS](https://nodejs.org/) or newer (check with `node -v`)
- [Docker Desktop](https://www.docker.com/), installed **and running**

## Quick start

From the project folder, in any terminal (PowerShell, Git Bash, macOS or Linux):

```bash
npm run setup   # first time only, takes a few minutes
npm run dev
```

- Web: <http://localhost:3000>
- API: <http://localhost:3001>
- Mailpit (catches every email the app sends): <http://localhost:8025>
- RustFS console (browse stored files, sign in with `rustfsadmin` / `rustfsadmin`): <http://localhost:9001>

`npm run setup` checks Node and Docker, creates the `.env` files, installs dependencies, starts Postgres + Redis + Mailpit + RustFS, applies the migrations and seeds sample data. It is safe to re-run. It never overwrites your `.env` files, but adds any variables that `.env.example` gained since you created them.

### Signing in

There are no passwords. Request a link at <http://localhost:3000/login>, then open it from Mailpit. The seed creates one account per role:

| Role          | Email                          |
| ------------- | ------------------------------ |
| `SUPER_ADMIN` | `admin@bootcamp-starter.local` |
| `ORG_ADMIN`   | `admin@techcorp.example.com`   |
| `MEMBER`      | `member@techcorp.example.com`  |

## Everyday commands

| Command                         | What it does                                             |
| ------------------------------- | -------------------------------------------------------- |
| `npm run dev`                   | Run web + api with hot reload (`Ctrl+C` to stop)         |
| `npm run services:init`         | Start Postgres + Redis + Mailpit + RustFS (after reboot) |
| `npm run services:stop`         | Stop them, keeping your data                             |
| `npm run setup`                 | Re-run after pulling changes that touch deps or database |
| `npm run format`                | Format code                                              |
| `npm run lint:fix`              | Auto-fix API lint issues                                 |
| `npm test` / `npm run test:e2e` | Unit tests / API e2e tests (e2e needs the services)      |

## Monorepo layout

| Path                         | Description                                |
| ---------------------------- | ------------------------------------------ |
| `apps/api`                   | NestJS backend                             |
| `apps/web`                   | Next.js frontend                           |
| `packages/database`          | Prisma schema, client, migrations, seeders |
| `packages/contracts`         | Zod schemas shared by api + web            |
| `packages/eslint-config`     | Shared ESLint config                       |
| `packages/typescript-config` | Shared TypeScript configs                  |

## Working with AI assistants

If you use Claude Code, Cursor, Codex, or another AI coding assistant: read [`AGENTS.md`](AGENTS.md) — it documents the conventions and rules every contributor (human or AI) should follow when working in this repo.

The shadcn MCP server is pre-configured in `.mcp.json` if you want your AI assistant to add UI components directly.

## Quality gates

There are **no local git hooks**. Quality is checked in CI (`.github/workflows/ci.yml`) on every PR. To run the same checks before pushing:

```bash
npm run lint
npm run check-types
npm test
npm run format:check
npm run build
npm run test:e2e
```

CI also runs the quick start above from a clean checkout.

## Database

The schema lives at [packages/database/prisma/schema.prisma](packages/database/prisma/schema.prisma). After editing it, create a migration:

```bash
npm run db:migrate -- --name add_projects
```

| Command               | What it does                                                           |
| --------------------- | ---------------------------------------------------------------------- |
| `npm run db:migrate`  | Create + apply a migration from your schema changes, update the client |
| `npm run db:deploy`   | Apply existing migrations, for example after pulling                   |
| `npm run db:seed`     | Insert the sample data (safe to re-run)                                |
| `npm run db:reset`    | Delete **all** local data, re-apply migrations and seed                |
| `npm run db:generate` | Regenerate the Prisma client                                           |

## File storage

Files go to an S3-compatible bucket: [RustFS](https://github.com/rustfs/rustfs) locally, any S3 provider in production. The API talks to it through `StorageService` ([apps/api/src/storage](apps/api/src/storage)), configured by the `S3_*` variables in `apps/api/.env`. In development the API creates the bucket on startup.

Keep each object's key in the database (see the `StoredFile` model), never a URL. To let someone download a file, check they may see it, then hand out a short-lived presigned URL that downloads straight from storage.

Signed in as an organization admin or member, open **File storage (dev)** in the sidebar (<http://localhost:3000/dev/storage>) to upload a file and download it again. The page and its `/files` API routes exist in development only: production builds answer 404.

## Troubleshooting

When something looks off, run `npm run setup` again first. It fixes most of these.

- **Docker is not running** — start Docker Desktop and wait until it says it is ready.
- **Port already in use** — postgres uses :5433, redis :6380, mailpit :8025/:1025, rustfs :9000/:9001, web :3000, api :3001. Stop the conflicting process.
- **`Can't reach database server`** — the services are not running. `npm run services:init`.
- **`@repo/contracts` types not found** — run `npx tsc -p packages/contracts` once.
- **Prisma client out of date** — `npm run db:generate`.
- **`Invalid environment variables` on API startup** — compare `apps/api/.env` with `apps/api/.env.example`.
- **Start over** — `docker compose down -v` (wipes local DB data), then `npm run setup`.
- **Database is empty after pulling** — older versions of `docker-compose.yml` did not store Postgres data in the named volume. Run `npm run setup`.
