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
| Build       | Turborepo                                                          |
| AI guidance | Single [`AGENTS.md`](AGENTS.md) for Claude / Cursor / Codex / etc. |

Pre-built: cookie-based magic-link auth, multi-tenant organization model (`SUPER_ADMIN` / `ORG_ADMIN` / `MEMBER` roles), BullMQ-backed email sending.

## Prerequisites

- [Node.js 24 LTS](https://nodejs.org/) (matches `.nvmrc` — use `nvm`/`mise`/`fnm`)
- [Docker](https://www.docker.com/)

## Quick start

```bash
# Copy environment files
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp packages/database/.env.example packages/database/.env

# Start postgres + redis + mailpit (waits until they are healthy)
npm run services:init

# Install
npm install

# Apply the existing migrations to your database
npx turbo run db:deploy

# Optional: seed sample users + organizations (safe to re-run)
npx turbo run db:seed

# Run web + api together
npm run dev
```

- Web: <http://localhost:3000>
- API: <http://localhost:3001>
- Mailpit: <http://localhost:8025>

### Signing in

There are no passwords. Request a link at <http://localhost:3000/login>, then open it from Mailpit. The seed creates one account per role:

| Role          | Email                          |
| ------------- | ------------------------------ |
| `SUPER_ADMIN` | `admin@bootcamp-starter.local` |
| `ORG_ADMIN`   | `admin@techcorp.example.com`   |
| `MEMBER`      | `member@techcorp.example.com`  |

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

There are **no local git hooks**. Quality is checked in CI (`.github/workflows/ci.yml`) on every PR:

- `npx turbo run lint check-types test`
- `npm run format:check`
- `npx turbo run build`
- `npx turbo run test:e2e` (needs `npm run services:init`)

If you want a pre-push check locally, run those commands yourself. `npm run format` and `npm run lint:fix --workspace=api` auto-fix what they can.

## Database

```bash
npx turbo run db:migrate -- --name <change>  # Create + apply a new migration
npx turbo run db:generate                    # Regenerate Prisma client
npx turbo run db:deploy                      # Apply pending migrations (no new ones)
npx turbo run db:seed                        # Run seeders (safe to re-run)
npx turbo run db:reset                       # Drop, recreate, re-migrate (destructive)
```

Since Prisma 7, `db:migrate` does not regenerate the client and `db:reset` does not seed. Run `db:generate` / `db:seed` yourself afterwards.

Schema lives at [packages/database/prisma/schema.prisma](packages/database/prisma/schema.prisma).

## Troubleshooting

- **Port already in use** — postgres uses :5433, redis :6380, mailpit :8025/:1025. Stop the conflicting process or change ports in `docker-compose.yml`.
- **`@repo/contracts` types not found** — run `npx tsc -p packages/contracts` once.
- **Prisma client out of date** — `npx turbo run db:generate`.
- **`Invalid environment variables` on API startup** — copy `apps/api/.env.example` to `apps/api/.env`.
- **Docker volume cruft** — `docker compose down -v && npm run services:init` (wipes local DB data).
- **Database is empty after pulling** — older versions of `docker-compose.yml` did not store Postgres data in the named volume. Run `db:deploy` and `db:seed` again.
