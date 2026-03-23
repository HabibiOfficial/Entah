# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, TailwindCSS, shadcn/ui, framer-motion

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── reseller-panel/     # React frontend (Pterodactyl Reseller Panel)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Project: Pterodactyl Reseller Panel

A full-stack hosting reseller panel that connects to a Pterodactyl game server panel.

### Features
- **Landing page** with hosting packages (1GB–10GB RAM + Unlimited RAM)
- **Order system** — customers fill in details to request a server
- **Order status** — customers can track their order status by ID
- **Admin panel** (`/admin`, password: `admin123`) with:
  - Dashboard stats (total/pending/approved/rejected orders)
  - Order management (approve → auto-creates Pterodactyl server, or reject)
  - Package management (CRUD)
  - Pterodactyl node/egg browser

### Environment Variables
- `PTERODACTYL_URL` — URL of the Pterodactyl panel (shared)
- `PTERODACTYL_API_KEY` — Application API key (secret)
- `DATABASE_URL` — PostgreSQL connection string (auto-managed)

### Admin Setup
Before approving orders, each package must have `eggId` and `nodeId` set via the admin package editor. Use the "Lihat Eggs" / "Lihat Nodes" buttons in admin to find the correct IDs from your Pterodactyl panel.

### Database Tables
- `packages` — Hosting packages (RAM, disk, CPU, price, unlimited flag)
- `orders` — Customer orders with status (pending/approved/rejected) and Pterodactyl server IDs

### API Routes (all at `/api`)
- `GET /packages` — list active packages
- `GET /packages/:id`
- `POST /orders` — create order
- `GET /orders/:id` — get order status
- `GET/POST /admin/packages` — admin package management
- `PATCH/DELETE /admin/packages/:id`
- `GET /admin/orders` — all orders
- `POST /admin/orders/:id/approve` — approve + create server on Pterodactyl
- `POST /admin/orders/:id/reject`
- `GET /admin/stats`
- `GET /admin/pterodactyl/nodes`
- `GET /admin/pterodactyl/eggs`

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Push DB schema: `pnpm --filter @workspace/db run push`
