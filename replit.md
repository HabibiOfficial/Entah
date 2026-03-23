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
**3-tier hierarchy: Owner → Admin → Reseller**

### Access Levels

| Role     | URL       | Auth Method                     | Default Credentials  |
|----------|-----------|---------------------------------|----------------------|
| Owner    | `/owner`  | Password → JWT (1d)             | `ownerhabibi123`     |
| Admin    | `/admin`  | Username + Password → JWT (7d)  | `admin` / `admin123` |
| Reseller | `/login`  | Username + Password → JWT (7d)  | Created by admin     |

### Features
- **Landing page** with hosting packages (1GB–10GB RAM + Unlimited RAM)
- **Order system** — resellers fill in details to request a server
- **Order status** — track order status by ID
- **Admin panel** (`/admin`) with:
  - Dashboard stats (orders, packages, resellers for THIS admin only)
  - Order management (approve → auto-creates Pterodactyl server, or reject)
  - Package management (CRUD, shared across all admins)
  - Reseller management (only this admin's resellers)
- **Owner panel** (`/owner`) with:
  - System overview stats (all admins, resellers, orders)
  - Admin management (CRUD, reset password, activate/deactivate)
  - All resellers view (with admin attribution)
  - All orders view (with admin & reseller attribution)
- **"Server Saya"** — resellers can view their approved servers with credentials

### Environment Variables
- `PTERODACTYL_URL` — URL of the Pterodactyl panel
- `PTERODACTYL_API_KEY` — Application API key (secret)
- `DATABASE_URL` — PostgreSQL connection string (auto-managed)
- `OWNER_PASSWORD` — Owner login password (default: `ownerhabibi123`)
- `OWNER_JWT_SECRET` — Owner JWT secret (default: `habibi-owner-secret-key-2026`)
- `ADMIN_JWT_SECRET` — Admin JWT secret (default: `habibi-admin-secret-key-2026`)

### Database Tables
- `packages` — Hosting packages (RAM, disk, CPU, price, unlimited flag, eggId, nodeId)
- `orders` — Customer orders with status (pending/approved/rejected), Pterodactyl IDs, resellerId
- `resellers` — Reseller accounts (username, passwordHash, name, whatsapp, isActive, adminId FK)
- `admins` — Admin accounts (username, passwordHash, name, whatsapp, isActive)

### API Routes (all at `/api`)

**Public:**
- `GET /packages` — list active packages
- `POST /orders` — create order
- `GET /orders/:id` — get order status

**Reseller auth:**
- `POST /auth/login` — reseller login → JWT
- `GET /auth/me`
- `GET /reseller/servers` — reseller's approved servers (Bearer token)

**Admin auth (`/admin-auth`):**
- `POST /admin-auth/login` — returns admin JWT
- `GET /admin-auth/me`

**Admin routes (require admin JWT):**
- `GET/POST /admin/packages` — package management
- `PATCH/DELETE /admin/packages/:id`
- `GET /admin/orders-full` — filtered to admin's resellers
- `POST /admin/orders/:id/approve` — creates Pterodactyl server
- `POST /admin/orders/:id/reject`
- `DELETE /admin/orders/:id`
- `GET /admin/stats` — stats for this admin's data
- `GET /admin/pterodactyl/nodes`
- `GET /admin/pterodactyl/eggs`
- `GET/POST /admin/resellers` — this admin's resellers only
- `PATCH/DELETE /admin/resellers/:id`

**Owner auth (`/owner-auth`):**
- `POST /owner-auth/login` — password → owner JWT

**Owner routes (require owner JWT):**
- `GET /owner/stats`
- `GET /owner/admins`
- `POST /owner/admins`
- `PATCH/DELETE /owner/admins/:id`
- `POST /owner/admins/:id/reset-password`
- `GET /owner/resellers`
- `GET /owner/orders`

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Push DB schema: `pnpm --filter @workspace/db run push`
