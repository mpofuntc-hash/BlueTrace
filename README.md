# BlueTrace

**Continuity Engine for Cleaning Compliance**

A full-stack system for cleaning companies to manage compliance, proof-of-presence, and shift continuity across plant sites.

## Architecture

```
BlueTrace/
├── packages/
│   ├── shared/          # Shared TypeScript types, enums, constants
│   ├── web/             # Next.js web dashboard (Site Managers, SHEQ, GM)
│   └── mobile/          # Expo React Native mobile app (Site Admins, Supervisors)
├── prisma/
│   └── schema.prisma    # PostgreSQL database schema
└── package.json         # Monorepo workspace root
```

## Two Platforms

### Web Dashboard (`packages/web`)
For **Site Managers, Area Managers, SHEQ Officers, and GMs**:
- Dashboard with compliance metrics across all sites
- Site management — create cleaning contract sites, add areas
- QR code generation and management (proof of presence)
- User management — add users, assign to sites, set passwords, send reset emails, impersonate sessions
- MCS (Method Cleaning Specification) configuration — preload cleaning scope per site type with exceptions
- Capture data viewer — view all data synced from mobile app
- Reports — compliance rates, resolution rates, audit-ready exports

### Mobile App (`packages/mobile`)
For **Site Admins (Site Managers, Team Leaders, Supervisors)**:
- QR code scanning with **offline motion tracking** (fail-safe against cheating)
- 7 capture modules:
  1. **Daily Handover** — shift handover with task completion and client sign-off
  2. **PPE & Equipment Recon** — issued vs returned tracking with discrepancy flagging
  3. **Remedials** — log corrective actions with priority levels
  4. **CCV** (Chemical Concentration Verification) — measure PPM with pass/fail
  5. **Daily Hygiene Check** — checklist with pass/fail scoring
  6. **NCR** (Non-Conformance Report) — document deviations from spec
  7. **IINM** (Injury/Incident/Near Miss) — safety incident reporting
- **Offline-first** — all data captured works without network
- **Auto-sync** — queued records sync automatically when network returns
- Sync queue viewer with manual sync option

## Key Features

### MCS Scope Adherence
The cleaning company preloads MCS templates (e.g. "Dry Plant Standard" vs "Wet Plant Standard"). Each site is assigned a template. The platform then only shows relevant items per site — no unnecessary fields. **Exceptions** handle rare activities (e.g. water conductivity checks at a dry plant).

### Proof of Presence (Fail-Safe)
QR codes are placed at cleaning areas. Mobile users must scan them to prove they were there. **Offline motion tracking** uses accelerometer/gyroscope data to verify the phone was in motion (walking to the location) — preventing users from scanning pre-photographed codes.

### Offline Sync Engine
- All captures saved to local AsyncStorage queue
- Auto-sync runs every 30 seconds when online
- Manual sync available in Sync screen
- Failed records retry with attempt tracking
- Server-side conflict resolution via SyncRecord table

## Setup

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Expo CLI (for mobile): `npm install -g expo-cli`

### Install
```bash
cd BlueTrace
npm install
```

### Database
1. Copy `.env` from the env template and set your `DATABASE_URL`
2. Run: `npm run db:push` (creates tables)
3. Run: `npm run db:generate` (generates Prisma client)

### Web App
```bash
npm run dev:web
```
Open http://localhost:3000

### Mobile App
```bash
npm run dev:mobile
```
Scan QR with Expo Go app on your phone

## Tech Stack
- **Web**: Next.js 15, TailwindCSS, NextAuth, Prisma, PostgreSQL
- **Mobile**: Expo, React Native, React Navigation, AsyncStorage, Expo Sensors
- **Shared**: TypeScript types and enums
- **Database**: PostgreSQL with Prisma ORM
