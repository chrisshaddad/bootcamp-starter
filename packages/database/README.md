# @repo/db

Prisma schema, generated client, migrations, and seeders. Backed by PostgreSQL 18.

## Usage

```typescript
import { prisma } from '@repo/db';
import type { User, Organization } from '@repo/db';
```

## Commands

Run these from the repo root:

```bash
npm run db:migrate -- --name <change>  # Create + apply a new migration, regenerate the client
npm run db:deploy                      # Apply pending migrations only
npm run db:seed                        # Run seeders (safe to re-run)
npm run db:reset                       # Drop, recreate, re-migrate, re-seed (destructive)
npm run db:generate                    # Regenerate Prisma client
```

## Schema

[`prisma/schema.prisma`](./prisma/schema.prisma) defines two Postgres schemas:

- **`public`** — user-facing models (`User`, `UserProfile`, `Organization`, `StoredFile`)
- **`private`** — sensitive models (`Session`, `MagicLink`)

## Conventions

See [`../../AGENTS.md`](../../AGENTS.md) for the full set. Highlights:

- UUID primary keys, `createdAt`/`updatedAt` on every mutable model.
- `@@index` on every foreign key that isn't already `@unique`.
- Sensitive tables live in the `private` schema.
- Never hand-edit migration SQL.
