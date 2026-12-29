# LIBO — Explore. Collect. Evolve.

LIBO is a Filipino-born local discovery app that turns real-world exploration into a collectible game. Explorers discover places on a map, **check in in person**, earn XP, collect and evolve companion characters called **Kins**, finish quests and unlock **real rewards** from local businesses. Businesses get a dashboard to manage their profile, Kin, rewards, quests and events, and to see how explorers find and visit them.

> *Libot* (Filipino): to roam, wander, explore.

```
DISCOVER → VISIT → CHECK IN → EARN XP → EVOLVE KIN → UNLOCK REWARD → REDEEM → (Kin resets) → RETURN
```

This repository is the MVP. It is a working application, not a mock-up: the loop above runs end to end against PostgreSQL, and every game decision is made on the server.

---

## Quick start

Requirements: Node 20+ (tested on 22), PostgreSQL 14+ (tested on 16).

```bash
npm install
```

```bash
cp .env.example .env    # then set DATABASE_URL and a long random AUTH_SECRET
```

```bash
npx prisma migrate deploy
```

```bash
npm run db:seed
```

```bash
npm run dev
```

Open http://localhost:3000. With `LIBO_DEMO_MODE="true"` the welcome screen has one-tap demo sign-ins.

### Demo accounts (seed data, demo mode only)

All use the password `explore2026`.

| Account | Email | What to try |
|---|---|---|
| Explorer | `jade@demo.libo.app` | Bigbrew is **one Moonlight Café check-in away from its last form**. Check in → it evolves into Barista King → the Free Moonlight Signature is yours → use it. Two pandesal teach it to dance, and one new place brings Simoy, the season's Kin. |
| Business | `owner@moonlight.demo.libo.app` | Scan Jade's reward code. See **Your week**. Print the counter poster. Set up a second café from scratch. |
| Admin | `admin@demo.libo.app` | Verify the pending *Bayanihan Bakery*, review reports, edit the XP/level/check-in config. |

**Not near Daet?** On a place page, open *Check in* and tap **Demo: simulate being here**. It only appears in demo mode. It feeds a simulated position into the same server-side validation that real GPS goes through; nothing is skipped.

---

## What's in the MVP

| Area | Status |
|---|---|
| Auth: email/password, sessions, email verification, password reset | ✅ Implemented (emails go to the dev mailbox at `/dev/mailbox`) |
| Google sign-in | ✅ Implemented OAuth code flow, enabled when `GOOGLE_CLIENT_*` are set. Untested without real credentials. |
| Apple sign-in | ⏳ INTEGRATION REQUIRED |
| Onboarding: name, photo, city, interests, optional location | ✅ |
| LIBO's own map of Camarines Norte: real streets and buildings in LIBO colours, Kins standing at their places, filters, search in both languages, place sheet | ✅ |
| Explore feed: Near You, For You, Trending, Rewards, Rare Kins, Hidden Gems, New, This Weekend | ✅ |
| Business profiles: gallery, menu, hours, Kin, rewards, quests, events, reviews | ✅ |
| Check-ins: GPS geofence and/or rotating in-store code, anti-cheat, offline queue | ✅ |
| XP ledger, explorer levels, streaks, badges | ✅ |
| Kins: collection, rarity, abilities, evolution, buddy, Evolution Record | ✅ 10 original species, 28 drawings |
| **Looking after a Kin:** hearts, local snacks from every visit, tricks | ✅ Never makes it grow faster and never punishes: at zero hearts it naps |
| **Friends:** add in person by code or by username, a bonus for going together, snacks as gifts | ✅ |
| **Seasons:** their own look, quests and Kin; places choose whether to join | ✅ First one: Amihan, December to February. Seasons are made in the seed or the database; there is no admin screen for them yet. |
| **English and Filipino**, switched in Settings | ✅ Everything except LIBO's own staff pages. The Filipino should be read by a native speaker before launch. |
| Rewards: eligibility, unlock, secure redemption, ledger, Kin reset | ✅ |
| Quests: daily, weekly, monthly, special, city, event, business, plus claiming | ✅ |
| LIBO Passport, leaderboards | ✅ |
| Business side: profile/media, Kin, rewards, quests, events, check-in code, all numbers | ✅ |
| **For café owners:** set up in five short steps, scan reward codes with the camera, a one-page weekly report, a cost check for every reward, a counter poster in English and Filipino, and straight answers to the usual worries | ✅ See [For cafés and shops](#for-cafés-and-shops) |
| Scanning a counter poster or in-store code with the phone's camera | ✅ |
| Admin: verification queue, reports, game config, flagged check-ins, audit log | ✅ |
| Push notifications | ⏳ In-app notifications work; push delivery is INTEGRATION REQUIRED |
| Video and 360° business media | ⏳ INTEGRATION REQUIRED (images only) |

---

## For cafés and shops

Everything here answers something owners asked: *will I give away too much, is it more work for my staff, can people cheat, does it bring anyone?*

| Screen | What it does |
|---|---|
| `/for-business` | The pitch, with answers to those four questions |
| `/business/register` | Name, place on the map, a Kin, a reward, contact. The street is read off the map, and the reward step shows what it costs per visit before they agree to it. A person at LIBO still checks every new place. |
| `/business/redeem` | Camera scanner for reward codes, with typing as the fallback. Each code works once, for 10 minutes. |
| `/business/report` | "Your week": visits, new faces, who came back, the busiest day, what was given away and what it cost, check-ins LIBO turned down, and one idea for next week |
| `/business/poster` | An A4 counter poster, in English or Filipino, full colour or save-ink. Print it or save it as a picture. |

The numbers come from `src/lib/report.ts`, which is plain, tested code shared by the server and the phone demo. A poster's code is an ordinary link (`/c/<place>`): it opens the place ready to check in, and remembers it through sign-up for someone new.

---

## Friends, care and seasons

Three reasons to come back that don't touch the pace of the main game (about 11 visits to raise a Kin):

- **Friends** say yes by showing a code that changes every five minutes, or by answering a request. If two of them check in at the same place within an hour, each gets 40 XP, once a day (`shareWithFriends` in `checkin.service.ts`). Nobody ever sees where a friend is: a visit appears the day after, and only if that person shares visits. Owners see "visits with a friend" in their week.
- **Care** is worked out from two saved values, so nothing runs in the background. Rules: `src/lib/game/care.ts`. The amounts for all of this are in the game config under `play`.
- **A season** is a row in `Season` with dates, a theme and a Kin. Its quests carry its id, and the requirement `visit_in_season` counts different places that joined. The drawings for a theme live in `src/features/season`.

## Two languages

English sentences in the code are the keys: `t("Check in")`. Filipino lives in `src/i18n/fil-ui.ts` (sentences written in the screens) and `src/i18n/fil-said.ts` (text that arrives from the server or from LIBO's own content, shown with `say(...)`). What owners write themselves is never translated. The search box understands both (`src/lib/search.ts`): "kapihan sa Daet" and "cafés in Daet" find the same places. `tests/unit/i18n.test.ts` fails when a sentence has no Filipino version, when English is typed straight onto a screen, or when the server gains a message nobody translated. English phones never download the Filipino words.

---

## Android prototype

`prototype/` packages the real LIBO screens as an Android app with its own demo data, so it runs without a server. The full loop works on one phone: the purple tab on the left edge switches between the explorer and the café side and resets the demo.

**Get it on a phone.** Every push to `main` makes a new app file (`.github/workflows/android.yml`). On the phone, open this repository's **Releases**, tap **LIBO for Android (latest)**, then `LIBO.apk`. Android asks once to allow installs from the browser. Each build installs over the last one. An app file is only published after the whole demo has been played through automatically.

| Task | Command |
|---|---|
| Run it in a browser | `npm run proto:dev` |
| Test the demo loop and every screen | `npm run test:prototype` |
| Build the app file (needs the Android SDK) | `npm run proto:apk` |
| Refresh its demo data from a seeded, running server | `node prototype/scripts/capture.mjs` |

**Showing it to an owner.** Tap **Own a café or shop?** on the first screen and put *their* café on the map: it appears on the real street with its own Kin and reward, and can be visited straight away. With two phones, one can be the customer and the other the counter: the café's phone really scans the reward code on the customer's screen. The two phones don't talk to each other, so finish on the customer's phone with **The café scanned my code** in the purple menu. The same menu has **A friend walks into the café**, to show the bonus for going together with one phone.

The demo never goes stale: its dates slide forward so it always opens as if it was set up yesterday (`prototype/src/mock/time.ts`), and it needs no internet at all.

It is for demos only. Everything runs on the phone, so nothing in it is secure; the real app decides everything on the server. Its posters open this repository's download page, because LIBO has no web address of its own yet (`prototype/src/shims/public-url.ts`).

---

## The map

LIBO draws its own map instead of paying a map service. `public/map/camarines-norte-*.pmtiles` holds the whole province in about 1.4 MB: coastline, rivers, every street, and the buildings of the main towns, from the free [Overture Maps](https://overturemaps.org) and [OpenStreetMap](https://www.openstreetmap.org/copyright) data. MapLibre draws it in the browser with LIBO's colours and fonts, slightly tilted, and it works without signal once loaded.

| To change | Edit |
|---|---|
| Colours | `mapColor` in `src/theme/tokens.ts` |
| Which streets, labels and buildings show, and when | `src/features/map/style.ts` |
| The little landmark drawings (Rizal Monument, the ports, Bagasbas…) | `src/features/map/landmarks.ts`, positions in `scripts/map/landmarks.json` |
| How Kins and shops look on the map | `src/features/map/markers.tsx` and `.lm-*` in `globals.css` |

**Adding a province** takes a few minutes: download its slice (`scripts/map/fetch.py`), build the files (`scripts/map/build.py`), and add it to `REGIONS` in `src/services/map/pack.ts`. Both scripts explain themselves at the top. The credit line on the map is required by the data's licence, so keep it.

---

## Architecture

```
Browser (Next.js PWA, mobile-first)
  ├─ React client components — map, check-in, celebrations, sheets
  │    ├─ TanStack Query: server state, persisted to localStorage for offline use
  │    └─ Zustand: UI state only (filters, location, toasts, offline check-in queue)
  └─ Service worker: app shell + read-through cache of safe GET endpoints
        │
Next.js route handlers /api/*   ← zod validation, session auth, RBAC, rate limits, same-origin check
        │
Services src/server/services/*  ← business logic, one DB transaction per game action
        │   uses pure engines src/lib/game/* (XP, levels, Kin, quests, eligibility, anti-cheat, geo)
        │
Prisma → PostgreSQL             ← XP ledger, reward ledger, audit log, analytics events
        │
Adapters src/server/adapters/*  ← email, storage, analytics, OAuth, push (local driver + production stub)
```

**Server-authoritative by design.** The client sends only raw sensor readings (coordinates, accuracy, an optional in-store code) and an idempotency key. The server computes distance, decides validity, and awards XP, Kin progress, evolution, quest progress, badges and rewards, all inside one transaction, serialised per user with a Postgres advisory lock. Zod schemas are `strict()`, so a client that sends `xp: 99999` gets a validation error.

**Ledgers, not counters.** `XPTransaction` and `RewardLedgerEntry` are append-only. `User.totalXp` is a cached projection written in the same transaction as the ledger; tests assert the two always match.

**Configuration over constants.** XP values, the level curve, the Kin curve, check-in rules (radius allowance, cooldown, daily cap, travel speed, clock skew, QR window) and streak grace live in `GameConfig`. Typed defaults are in `src/lib/game/config.ts`, and admins can change them live at **Admin → Game config** (validated before saving).

### Anti-cheat (from day one)

| Threat | Defence |
|---|---|
| Fake "I'm here" | The server computes the haversine distance to the geofence. GPS inaccuracy can widen the radius by at most 40 m. Fixes worse than 150 m are rejected unless the explorer enters a valid in-store code. |
| No GPS / weak signal | A rotating 6-character HMAC code, valid for the current and previous 60-second window. The business secret never leaves the server. |
| Spoofed GPS | A zero-accuracy fix landing exactly on the listing pin is flagged for review. |
| Teleporting | Travel faster than 200 km/h since the last verified check-in is flagged and audited. |
| Farming | 4-hour cooldown per place, at most one XP-earning visit per place per day, per-user rate limit. Kin abilities have per-visit and shared daily caps. |
| Double submits | Postgres advisory lock per user plus a unique `clientRequestId`. Offline retries replay the original result. |
| Stale offline captures | Rejected if captured more than 15 minutes before reaching the server. The client shows **Pending verification**, never a fake success. |
| Screenshot redemptions | The token is random, stored only as a SHA-256 hash, single-use, and expires after 10 minutes. Generating a new code cancels the old one. Staff verification uses conditional updates, so two devices can't both redeem. Inventory is decremented atomically. |

### The Kin reset loop

When a Kin reaches max level it stops gaining bond XP and its max-level reward unlocks for the current **cycle**. When staff verify the redemption, the Kin resets to level 1 / stage 1, `cycle` increments, and a `KinCycleRecord` is written. That record is the **Evolution Record** shown on the Kin page. Entitlements are unique per `(user, reward, cycle)`, so each journey earns the reward exactly once.

---

## Project structure

```
prisma/
  schema.prisma            normalized schema (~40 models)
  migrations/
  seed.ts                  deterministic demo seed; replays history through the real services
  seed-data/               demo content + procedural place illustrations (clearly demo-only)
src/
  app/                     routes: (auth), onboarding, (app) consumer shell, business/, admin/, api/
  components/ui/           design system: Button, Card, BottomSheet, Modal, Tabs, Chip, ProgressBar/XPBar, Toast, Skeleton, Empty/ErrorState…
  features/                map, businesses, checkins, kins (+ original art, care), friends, season, quests, rewards, badges, business, scan, auth, location, moderation
  i18n/                    the two languages
  lib/game/                pure, unit-tested engines
  lib/                     API client, providers, analytics client, Kin templates, weekly report, code scanning, formatting
  server/                  env, db, auth/session, rbac, rate-limit, http wrapper, adapters, services
  services/map/            the map files and regions
  theme/tokens.ts          JS access to design tokens (source of truth: app/globals.css @theme)
  types/                   API DTO contracts shared by server and client
scripts/map/               makes the map files for a province
tests/unit · tests/integration · tests/e2e
IMPLEMENTATION_PLAN.md     architecture, schema, routes, milestones, testing strategy
```

---

## Environment variables

See `.env.example` for the full annotated list.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `AUTH_SECRET` | ✅ | 32+ random bytes; signs check-in codes |
| `APP_URL` | | Base URL for email links and OAuth redirects |
| `LIBO_DEMO_MODE` | | `true` enables demo sign-in, the dev mailbox and the location simulator. Always off when `NODE_ENV=production`. |
| `STORAGE_DRIVER`, `STORAGE_LOCAL_DIR`, `S3_*` | | `local` writes re-encoded WebP and thumbnails to `./storage`. `s3` is INTEGRATION REQUIRED. |
| `EMAIL_DRIVER`, `EMAIL_FROM`, `RESEND_API_KEY` | | `dev` stores mail in the DB. `resend` is implemented but untested without a key. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | | Enable Google sign-in |
| `APPLE_*` | | INTEGRATION REQUIRED |
| `ANALYTICS_DRIVER`, `POSTHOG_*` | | `db` (default) powers the business dashboard; PostHog is INTEGRATION REQUIRED |
| `VAPID_*` | | Web Push, INTEGRATION REQUIRED |
| `REDIS_URL` | | Shared rate limiting for multi-instance deployments, INTEGRATION REQUIRED |

Never commit `.env`; it is gitignored.

---

## Database

```bash
npx prisma migrate dev --name <change>
```

```bash
npx prisma migrate deploy
```

```bash
npm run db:seed
```

The seed is **idempotent**: it removes previous demo content, including any user's interactions with demo places, recomputes affected users' cached XP from their ledger, and recreates everything. Demo rows are flagged `isDemo`. Explorer histories are produced by calling `performCheckin`, `startRedemption`/`verifyRedemption` and `claimQuest` with past timestamps, so the demo state is exactly what production code would produce.

---

## Testing

| Suite | Command | What it covers |
|---|---|---|
| Unit (96) | `npm test` | Both languages being complete, search finding the same in both, words fitting on the poster, caring for a Kin, the weekly report and reward costs, map clutter and coverage, demo dates, XP calculation, level curve, Kin levels/evolution/abilities and caps, quest progress and period keys, reward eligibility, check-in validation and anti-cheat, streaks, badges, opening hours |
| Integration (29) | `npm run test:integration` | Real services against a dedicated `libo_test` database: the check-in loop and ledger consistency, rejection, cooldown and daily cap, impossible travel, in-store codes, idempotent retries, concurrent submissions, quest claiming, Max Kin → reward → redemption → reset → repeat, staff RBAC, code expiry and invalidation, inventory, signup/verify/login/reset, business registration → verification → Kin → reward, setting a place up in one go, the owner's week, friends and what they may see, going together (also at the very same moment), snacks, a whole season, and search |
| Prototype (15) | `npm run test:prototype` | The Android demo loop from the map to Kin reset, an owner setting up their own café and its first customer, a camera reading a code from another phone, the weekly report, care, friends, the season's Kin, search without dead ends, every screen opening without errors in both languages, every screen and panel checked for accessibility (contrast, names, button sizes), and no request ever leaving the phone. |
| E2E (4) | `npm run test:e2e` | Registration → onboarding, also on a slow connection; new explorer Discover → Check-in → XP → Kin; Max Kin → Reward → staff redemption (with reuse rejected) → Kin reset. Re-seeds first. |

Create the test database first with `createdb libo_test` (or set `TEST_DATABASE_URL`). The integration setup refuses to run against a database whose URL doesn't contain `test`. For E2E with a preinstalled Chromium, set `PW_CHROMIUM_PATH`.

```bash
npm run typecheck
```

```bash
npm run lint
```

---

## Deployment

1. Provision PostgreSQL and set `DATABASE_URL`, `AUTH_SECRET` and `APP_URL`. Set `LIBO_DEMO_MODE=false`.
2. Configure production adapters: S3-compatible storage, an email provider, and (multi-instance) Redis rate limiting.
3. Build and run:

```bash
npm ci
```

```bash
npx prisma migrate deploy
```

```bash
npm run build
```

```bash
npm start
```

The seed includes the Amihan season; in production, create the `Season` row and its quests yourself.

Don't run the demo seed in production. Session cookies are `Secure` in production; serve over HTTPS.

---

## Design system

Tokens live in `src/app/globals.css` (`@theme`): LIBO Orange `#FF7A24`, Coral `#FF6B4A`, Cream `#FFF7E8`, Dark `#291D25`, Teal `#43B7A5`, Yellow `#FFC857`, Purple `#8B6CFF`, plus semantic, rarity and chart tokens. Type uses Fredoka (rounded display) and Plus Jakarta Sans (body), self-hosted so it works on poor connections. Typography utilities are `t-display`, `t-heading`, `t-subheading`, `t-body`, `t-caption`, `t-button` and `t-badge`. Motion respects `prefers-reduced-motion`. Touch targets are at least 44 px. The chart palette was checked with a colour-vision-deficiency validator.

**Kin artwork** is original SVG drawn in code (`src/features/kins/art`), keyed by `artworkKey` (`bigbrew-1`…`3`, `sarimanok-1`…`4`, …). The Bigbrew artwork referenced in the brief wasn't in the repository, so Bigbrew was drawn from its description: coffee-cup body, sunglasses, curled mustache, coffee bean, orange scarf. Final illustrated assets can replace the SVGs by mapping keys to image URLs in `KinArt.tsx`. No data changes are needed.

**Business photos** in the demo are procedurally generated illustrations, processed through the same sharp pipeline as real uploads.

---

## Roadmap

- **Next for play:** inviting friends by link, an admin screen for seasons, passport completion rewards
- **Advanced:** campaign tooling (XP multipliers, limited Kin drops), chains and multi-location tools
- **Before a public launch:** write Terms and a Privacy Policy and link them from sign-up, choose the web address that posters open, and have a native speaker read the Filipino
- Push notifications, video/360° media, S3 storage, PostHog, Apple sign-in
- Native shells (Expo) reusing `src/lib/game` and the `/api` contract
- Business subscriptions and promoted discovery. The consumer experience stays free and never pay-to-win.
