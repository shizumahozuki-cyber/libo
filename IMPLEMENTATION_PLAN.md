# LIBO — Implementation Plan

> Explore. Collect. Evolve.

## 0. Repository inspection (Step 1)

| Item | Finding |
|---|---|
| Existing code | None. Empty workspace; greenfield build. |
| Framework | None. Chosen: **Next.js 15 (App Router) + React 19 + TypeScript (strict)** as a mobile-first PWA. |
| Package manager | npm 10 (Node 22). |
| Database | PostgreSQL 16 available locally. ORM: **Prisma 6**. |
| Existing components / env vars | None. Created `.env.example`. |
| Provided Kin artwork | Not present in the workspace. Original SVG Kin art is drawn in code (`src/features/kins/art`) and keyed by `artworkKey`, so final art can be swapped in later without changing data. |

Why a web/PWA rather than Expo? The brief allows either for a greenfield build. A Next.js PWA lets one codebase serve the mobile consumer app, the tablet/desktop business dashboard and the desktop admin. Domain logic lives in framework-agnostic modules (`src/lib/game`, `src/server/services`), so a React Native client can reuse the same API later.

## 1. Architecture

```
Browser (PWA, mobile-first)
  ├─ React Server Components  → read-only pages (business profile, explore)
  ├─ Client components        → map, check-in, sheets, animations
  │    ├─ TanStack Query (server state, persisted cache for offline)
  │    └─ Zustand (UI state only: filters, sheets, toasts, check-in queue)
  └─ Service worker           → app shell + cached GET API responses
        │
Next.js Route Handlers  /api/*   ← validation boundary (zod), auth, RBAC, rate limit
        │
Services  src/server/services/*  ← business logic (check-in, XP, kins, rewards, quests…)
        │      uses pure engines  src/lib/game/*  (XP, levels, kin, quests, eligibility, geo, anti-cheat)
        │
Prisma → PostgreSQL               ← ledgers (XP, reward), audit log, analytics events
        │
Adapters  src/server/adapters/*   ← storage, email, analytics, OAuth, push
```

Principles:
* **Server is the source of truth** for XP, levels, Kin progress, evolution, eligibility, redemption and check-in validity. The client only sends intent + raw sensor readings.
* **Ledgers, not counters**: `XPTransaction` and `RewardLedgerEntry` are append-only. `User.totalXp` is a cached projection updated in the same DB transaction and can be rebuilt from the ledger.
* **Configuration over constants**: XP values, level curve, Kin curve, geofence radius, cooldowns and caps live in `GameConfig` (DB, admin-editable) with typed defaults in `src/lib/game/config.ts`.
* **Adapters for every external dependency**, each with a working local implementation and an `INTEGRATION REQUIRED` marker for the production one.

## 2. Folder structure

```
prisma/                 schema.prisma, migrations/, seed.ts, seed-data/ (demo only)
src/app/                routes (App Router)
  (auth)/               welcome, login, signup, forgot, reset, verify
  onboarding/
  (app)/                consumer shell with bottom nav: map, explore, quests, rewards, profile
                        + place/[slug], kins, kins/[id], passport, leaderboard, notifications, settings
  business/             business dashboard (responsive desktop/tablet/mobile)
  admin/                admin console (desktop-first)
  api/                  route handlers
src/components/ui/      design-system primitives (Button, Card, BottomSheet, …)
src/features/<domain>/  feature UI + hooks (map, kins, checkins, rewards, quests, …)
src/lib/game/           pure, unit-tested game engines
src/lib/                api client, validation schemas, utils, analytics client
src/server/             auth, db, rbac, rate-limit, services, adapters
src/theme/              design tokens (colors, typography, radii, shadows, motion)
tests/unit, tests/integration, tests/e2e
```

## 3. Database schema (summary — see `prisma/schema.prisma`)

Identity: `User` (auth + role + cached XP), `Profile` (display data, city, interests, privacy), `Session`, `AuthToken` (email verify / reset), `OAuthAccount`.
Places: `City`, `Neighborhood`, `Category`, `Business` (status PENDING/VERIFIED/REJECTED/SUSPENDED, check-in secret), `BusinessLocation` (lat/lng, geofence radius), `BusinessStaff`, `BusinessMedia` (kind COVER/LOGO/GALLERY/INTERIOR/EXTERIOR/MENU/VIDEO/PANORAMA, thumbnail URL), `BusinessHours`, `MenuItem`, `Review`.
Kins: `KinSpecies` (rarity, ability config, max level, lore, business), `KinEvolution` (stage, level threshold, name, artworkKey), `UserKin` (level, xp, stage, cycle, status), `KinCycleRecord` (Evolution Record per completed journey).
Game: `CheckIn` (coords, accuracy, distance, method, status, flags, XP), `XPTransaction` (ledger), `GameConfig`, `Streak`, `Badge`, `UserBadge`.
Quests: `Quest` (type, requirements JSON, reward JSON, window, business), `QuestProgress` (per period key).
Rewards: `Reward` (requirement JSON, inventory, limits, terms, window), `UserReward` (entitlement), `RewardRedemption` (hashed token, short code, expiry, status), `RewardLedgerEntry` (immutable: UNLOCKED/REDEMPTION_STARTED/REDEEMED/EXPIRED/CANCELLED).
Engagement: `Event`, `EventParticipation`, `Campaign`, `Collection`, `CollectionItem` (saved places), `Follow`, `Notification`, `Report`, `AuditLog`, `AnalyticsEvent`.

## 4. Routes

Consumer pages: `/` (splash → redirect), `/welcome`, `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`, `/onboarding`, `/map`, `/explore`, `/quests`, `/rewards`, `/profile`, `/place/[slug]`, `/kins`, `/kins/[id]`, `/passport`, `/leaderboard`, `/notifications`, `/settings`.
Business: `/business` (dashboard), `/business/register`, `/business/profile`, `/business/kin`, `/business/rewards`, `/business/quests`, `/business/events`, `/business/redeem`, `/business/checkin-code`, `/business/report`, `/business/poster`, `/business/analytics`.
Admin: `/admin`, `/admin/businesses`, `/admin/reports`, `/admin/config`, `/admin/users`.

API (all JSON, zod-validated): `auth/*`, `GET businesses/nearby`, `GET businesses/search`, `GET businesses/:id`, `POST checkins`, `GET kins`, `GET kins/:id`, `POST kins/:id/activate`, `GET quests`, `POST quests/:id/claim`, `GET rewards`, `POST rewards/:id/redeem`, `GET profile`, `PATCH profile`, `GET leaderboards`, `GET explore`, `GET notifications`, `POST reports`, `POST collections/save`, business: `POST businesses`, `PATCH businesses/:id`, `POST businesses/:id/rewards|quests|events|kin|media`, `GET businesses/:id/analytics`, `GET businesses/:id/checkin-code`, `POST businesses/:id/redemptions/verify`; admin: `PATCH admin/businesses/:id/status`, `PATCH admin/config`, `PATCH admin/reports/:id`.

## 5. Core loop services

1. **Check-in** (`checkin.service.ts`): auth → rate limit → load business/locations → GPS validation (haversine ≤ radius + bounded accuracy) and/or rotating HMAC QR code → anti-cheat (cooldown, daily cap, impossible travel, suspicious GPS) → single DB transaction: `CheckIn`, XP ledger entries (first visit / return / new category / streak / ability bonus with cap), Kin XP + level + evolution, quest progress, badge evaluation, reward unlock, notifications, analytics, audit.
2. **XP engine** (`lib/game/xp.ts`, `levels.ts`): pure functions from config.
3. **Kin engine** (`lib/game/kin.ts`): Kin level curve, evolution stage resolution, ability bonus with daily cap.
4. **Rewards** (`reward.service.ts`): eligibility (pure `eligibility.ts`), unlock, start redemption (random 32-byte token, stored as SHA-256, 6-char code, 10-min TTL, invalidates older pending tokens), business verify (atomic conditional update), Kin reset + `KinCycleRecord` for Kin-max rewards.
5. **Quests** (`quest.service.ts`, `lib/game/quests.ts`): requirement evaluators per type, period keys for daily/weekly/monthly, idempotent claim.

## 6. Components (design system)

Button, IconButton, Card, BusinessCard, KinCard, QuestCard, RewardCard, Badge, Avatar, ProgressBar, XPBar, BottomSheet, Modal, Tabs, Chip, CategoryChip, MapMarker, KinMarker, SearchBar, NavigationBar, Toast, Skeleton, EmptyState, ErrorState, ConfirmDialog, KinArt.

## 7. Milestones

| # | Milestone | Status in this build |
|---|---|---|
| 1 | Foundation: tokens, auth, nav, DB, profiles, map, business profiles | Implemented |
| 2 | Core loop: check-in, XP, levels, Kins, collection, evolution | Implemented |
| 3 | Rewards: unlock, redemption, ledger, Kin reset | Implemented |
| 4 | Quests: daily/weekly/business/special, progress, claim | Implemented |
| 5 | Discovery: Explore feed, search, hidden gems, trending | Implemented (heuristic ranking) |
| 6 | Business platform: dashboard, Kin templates, rewards, quests, events, analytics, redemption desk | Implemented |
| 7 | Social: follows, leaderboards | Leaderboards + follow model/API; activity feed, comments: architecture only |
| 8 | Advanced: events, passport, campaigns, rare Kins | Events + passport implemented; campaigns: model + rarity control only |

## 8. Testing strategy

* **Unit (Vitest)**: XP calculation, level curve, Kin levels/evolution, ability caps, quest evaluation & period keys, reward eligibility, redemption token rules, geo + check-in validation, anti-cheat.
* **Integration (Vitest + real Postgres)**: auth (signup/login/session), check-in flow with ledger assertions, reward unlock → redeem → verify → Kin reset, business creation.
* **E2E (Playwright)**: registration + onboarding; Discover → check-in → XP → Kin progress; max Kin → reward → redemption verified by business staff.

## 9. Integrations (local implementation → production)

| Concern | Local | Production |
|---|---|---|
| Maps | MapLibre + LIBO's own map files in `public/map` (`scripts/map`) | Same files; no map service or key needed |
| Storage | Local disk `./storage`, thumbnails with sharp | INTEGRATION REQUIRED: S3-compatible driver |
| Email | Dev mailbox (DB + console) at `/dev/mailbox` | INTEGRATION REQUIRED: Resend/SES/Postmark driver |
| Analytics | `AnalyticsEvent` table | INTEGRATION REQUIRED: PostHog/Segment driver |
| OAuth | Google OAuth code flow (needs client id/secret) | Apple: INTEGRATION REQUIRED |
| Push | In-app notifications | INTEGRATION REQUIRED: Web Push / FCM / APNs |
| Rate limit | In-memory fixed window | INTEGRATION REQUIRED: Redis for multi-instance |
| QR scanning | Camera scanning built in (the phone's own reader, with `jsqr` where a browser has none); typing the code still works | None |
