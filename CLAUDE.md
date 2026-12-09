# BlueTrace

Guidance for Claude Code in this repository. GitHub Copilot follows the same rules in `.github/copilot-instructions.md`.

## What it is
BlueTrace: a cleaning-operations platform ("Cleaning modules") with a Next.js web app and an Expo mobile app sharing one Prisma database; has a demo mode.

## Stack
npm workspaces: `packages/web` (Next.js 15, React 19, Tailwind, NextAuth), `packages/mobile` (Expo 52, React Native 0.76), `packages/shared` (TypeScript). Prisma 5 + PostgreSQL, schema in `prisma/schema.prisma` at the root.

## Runtime and package manager
- Runtime: Node.js 26 (installed; any version the package allows works)
- Package manager: npm workspaces (root package-lock.json)

## Commands (run from the repo root unless stated)
```powershell
# Install
npm ci   # postinstall runs prisma generate

# Dev (web)
npm run dev:web   # http://localhost:3000

# Dev (mobile)
npm run dev:mobile   # Expo

# Build (web)
npm run build:shared ; npm run build:web

# Generate Prisma client
npm run db:generate

# Push schema
npm run db:push   # needs DATABASE_URL

# Seed
npm run db:seed
```

## Key folders
- `packages/web/`: Next.js app
- `packages/mobile/`: Expo app
- `packages/shared/`: shared code
- `prisma/`: schema and seed

## Conventions
- Run commands from the repo root; workspaces are addressed with `--workspace`.
- Build `packages/shared` before the web app.
- Never print, commit or guess secrets. `.env` files stay out of git; add new variable names to `.env.example` with empty values.
- Ask the owner before deleting files, changing behaviour users rely on, or pushing.

## Environment variables (names only; values live in `.env`, never in git)
Template: `.env.example` (copy it to `.env` and fill in the values).

- `AUTH_SECRET`
- `DATABASE_URL`
- `NEXT_PUBLIC_APP_URL`

## Last worked on
- 2026-08-10: Demo mode: open access without login
- 2026-08-10: Fix: Add NextAuth route handler for /api/auth/[...nextauth]
- 2026-08-10: Fix: Wrap useSearchParams in Suspense boundary on login page
- 2026-08-10: Fix: Add type declaration for pdf-parse module
- 2026-08-10: Fix: details -> metadata in mcs export and import routes
