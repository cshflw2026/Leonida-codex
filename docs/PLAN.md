# GTA VI Codex — Architectural & Implementation Plan (Phase 0)

## 1. Overview & Product Goals

**GTA VI Codex** is a private, offline-first Progressive Web App (PWA) companion for *Grand Theft Auto VI* (released 19 November 2026), built for one user operating in low- or zero-connectivity environments (offshore rotations) and installed on a Xiaomi Android phone via Chrome ("Add to Home screen / Install app").

### Core Non-Negotiables
- **100% Offline After First Load**: Zero runtime network requests (`fetch`, external CDNs, remote fonts, remote map tiles, analytics). All map tiles, fonts, icons, datasets, and UI assets are bundled at build time and precached via Workbox.
- **Data Integrity & Epistemic Honesty**: Because the game is days old and community sources conflict, every secret, cheat, and trophy records `sources[]` (`name`, `url`, `retrievedAt`), `confidence` (`high | medium | low | unverified`), and explicit `conflicts[]`. Unknown cheat codes, coordinates, or unlock rules remain `null` and render as `"Nepoznato"` / `"Unknown"` — never fabricated.
- **High-Resolution Interactive Map (GTABase / IGN Style)**: Full-screen Leaflet `CRS.Simple` map with multi-zoom local tile pyramid, supercluster count badges (`333`, `472`, `2163` at overview zoom expanding into street-level shaped category pins), instant category/region/time-window/found filters, and a sleek detail card with prev/next item stepping and "Found" progress toggle.
- **Croatian First, English Second**: Complete Croatian (`hr`) UI as the primary language, with instant toggle to English (`en`).
- **Spoiler Guard On by Default**: Story/late-game secrets (`spoilerLevel` 1 and 2) are masked by default behind an explicit reveal affordance or global Spoiler Guard toggle.

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        BUILD-TIME PIPELINE (Node/TS)                    │
│  scripts/acquire-map.ts ──▶ assets/map/ + public/map/tiles/{z}/{x}/{y}  │
│  scripts/validate-data.ts ─▶ data/*.json (strict schema & source check) │
│  vite build + vite-plugin-pwa ─▶ dist/ (precache manifest + SW)         │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Installed once over HTTPS (Wi-Fi)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    OFFLINE PWA RUNTIME (Xiaomi Chrome)                  │
│                                                                         │
│  ┌────────────────────┐      ┌───────────────────────────────────────┐  │
│  │  Bundled Static    │      │         Client State & Storage        │  │
│  │  Assets (SW Cache) │      │                                       │  │
│  │  - Local Map Tiles │      │  Zustand Store (UI filters, active    │  │
│  │  - data/*.json     │◄────►│  tab, Spoiler Guard, lang, planner)   │  │
│  │  - Self-hosted     │      │                 │                     │  │
│  │    Fonts & Icons   │      │                 ▼                     │  │
│  └────────────────────┘      │  Dexie.js (IndexedDB: found pins,     │  │
│                              │  counters, mystery notes & photos,    │  │
│                              │  trophies, quiz stats, JSON backup)   │  │
│                              └───────────────────────────────────────┘  │
│                                                                         │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                      UI Shell (Mobile-First)                      │  │
│  │  [Atlas / Map]  [Cheats & Counters]  [Mysteries]  [Planner/More]  │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Offline Caching Strategy (Workbox via `vite-plugin-pwa`)
- **Precache (`globPatterns`)**: All JS/CSS chunks, `index.html`, self-hosted `.woff2` fonts, bundled JSON data, app icons, and all local map tiles (`public/map/tiles/**/*.{webp,png}`) are precached at install time.
- **Why Precache Tiles Instead of Lazy Runtime Cache**: At sea with airplane mode enabled, the user cannot pan over unexplored areas to trigger runtime caching. Pre-bundling compressed `.webp` tiles in the Workbox precache (raising `maximumFileSizeToCacheInBytes` and keeping total tile payload lean via WebP quality tuning) guarantees every zoom level across all of Leonida works offline immediately after initial installation.
- **No External Runtime Requests**: Workbox config omits all remote Google Fonts / CDN `runtimeCaching` rules; `Content-Security-Policy` meta/headers in build tests assert zero outbound network calls.

---

## 3. Dependency List

### Existing Workspace Baseline (Verify Before Phase 1)
The initialized repository currently contains:
- `react: ^19.0.1`, `react-dom: ^19.0.1` *(Note: workspace ships React 19; we will keep React 19 unless you want an explicit downgrade to React 18 — all planned libraries support React 19).*
- `vite: ^8.3.0`, `@vitejs/plugin-react: ^6.1.1`, `@tailwindcss/vite: ^4.3.3`, `tailwindcss: ^4.3.3`, `lucide-react: ^0.546.0`, `motion: ^12.23.24`, `typescript: ^7.0.2`, `tsx: ^4.21.0`.

### Dependencies to Add in Phase 1
**Runtime Dependencies:**
- `zustand` — lightweight reactive UI & filter state (spoiler guard, map layer toggles, active sheet, language).
- `dexie` — clean IndexedDB wrapper for all persistent user progress, counters, mystery board entries, and local Blob/base64 photos.
- `i18next` + `react-i18next` — Croatian (`hr`, default) and English (`en`) localization with pluralization and fallback rules.
- `leaflet` — industry-standard `CRS.Simple` tile + marker engine supporting smooth 60fps mobile touch pan/zoom.
- `supercluster` — fast spatial clustering for thousands of Leonida markers at overview zoom levels (`333`, `472`, `2163` style cluster badges).

**Self-Hosted Fonts (Zero Network Calls):**
- `@fontsource/barlow-condensed` — bold condensed display typography (`600`, `700`, `800`) for GTA VI mood headings.
- `@fontsource/inter` — clean UI/body typography (`400`, `500`, `600`, `700`).
- `@fontsource/jetbrains-mono` — tabular numerals & cheat/coordinate readouts (`500`, `700`).

**Dev / Build / Test Dependencies:**
- `vite-plugin-pwa` (includes Workbox) — service worker generation, precache manifest, Web App Manifest.
- `@types/leaflet`, `@types/supercluster` — strict TypeScript definitions.
- `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks` — static linting required by the quality gate (workspace currently lacks an ESLint config/script).
- `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` — unit & component tests (planner logic, counter-to-cheat progress, spoiler guard, JSON backup round-trip, coordinate transforms).
- `@playwright/test` — offline/airplane-mode E2E tests, zero-network-request assertion, mobile viewport touch & map zoom checks.
- `sharp` (dev-only, Phase 2) — optional image stitching/slicing/WebP optimization for building the local tile pyramid cleanly at build time.

*(All additions will be installed in Phase 1 / Phase 2 only after your approval of this plan.)*

---

## 4. Data Model (`src/types/`)

### Core Domain Types

```typescript
export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unverified';

export interface SourceRef {
  name: string;        // e.g. "GTABase", "IGN", "Leonida Mapping Project", "Red Bull"
  url: string;         // Direct canonical URL
  retrievedAt: string; // ISO-8601 date, e.g. "2026-11-29"
}

export interface ConflictNote {
  field: string;       // e.g. "unlock", "input", "timeWindow", "coords"
  claimA: string;
  sourceA: string;
  claimB: string;
  sourceB: string;
}

export type SecretCategory =
  | 'easter_egg'
  | 'ufo_supernatural'
  | 'unsolved_mystery'
  | 'collectible'
  | 'quest_stranger'
  | 'landmark_poi'
  | 'pawn_smash_grab'
  | 'safehouse'
  | 'stunt_jump';

export type LeonidaRegion =
  | 'vice_city'
  | 'vice_dale_county'
  | 'leonida_keys'
  | 'grassrivers'
  | 'port_gellhorn'
  | 'ambrosia'
  | 'mount_kalaga'
  | 'leonard_county'
  | 'kelly_county'
  | 'mariana_county'
  | 'offshore';

export type SecretStatus = 'confirmed' | 'reported' | 'unsolved';

export interface MapCoords {
  x: number;            // Pixel X in canonical full-res map space (e.g. 0..8192)
  y: number;            // Pixel Y in canonical full-res map space (0..8192)
  approximate: boolean; // true unless source provides exact pixel/world coords
}

export interface Secret {
  id: string;
  title: { hr: string; en: string };
  summary: { hr: string; en: string };
  region: LeonidaRegion;
  category: SecretCategory;
  status: SecretStatus;
  timeWindow: {
    hr: string;         // e.g. "Samo noću (nakon 02:00)" or "Bilo kada"
    en: string;         // e.g. "Night only (after 02:00)" or "Anytime"
    nightOnly: boolean;
    startHour?: number; // 0-23
    endHour?: number;   // 0-23
  } | null;
  reward: { hr: string; en: string } | null;
  estimatedMinutes?: number; // Used by Tonight Planner
  spoilerLevel: 0 | 1 | 2;   // 0 = safe, 1 = mid-game/location, 2 = endgame/major twist
  coords: MapCoords | null;
  sources: SourceRef[];
  confidence: ConfidenceLevel;
  conflicts?: ConflictNote[];
  lastVerified: string; // ISO-8601 date
}

export type Direction =
  | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'
  | 'L1' | 'R1' | 'L2' | 'R2'
  | 'CROSS' | 'CIRCLE' | 'SQUARE' | 'TRIANGLE';

export type CheatCategory =
  | 'player'
  | 'weapons_combat'
  | 'vehicles'
  | 'world_weather'
  | 'wanted_money';

export interface Cheat {
  id: string;
  name: { hr: string; en: string };
  effect: { hr: string; en: string };
  category: CheatCategory;
  input: Direction[] | null; // null => rendered as "Nepoznato / Unknown"
  unlock: {
    text: { hr: string; en: string } | null;
    counterId?: string;
    threshold?: number;
  };
  storyLocked: boolean;      // true: GTA 6 Cheats tab unlocks after story completion
  disablesSaving: boolean;   // true: active cheats disable saving & trophies
  sources: SourceRef[];
  confidence: ConfidenceLevel;
  conflicts: ConflictNote[];
}
```

### Companion Feature Schemas
- **`CounterItem`**: `{ id, name: {hr, en}, category, target, linkedCheatIds[], region?, secretIds? }` (e.g., Flamingos, Stunt Jumps, Shooting Range Gold Medals, Workouts, Substations, WAiNK Signs, Sighting Flyers).
- **`TrophyItem`**: `{ id, name: {hr, en}, description: {hr, en}, grade: 'bronze'|'silver'|'gold'|'platinum', hidden: boolean, spoilerLevel: 0|1|2, linkedSecretId?, guideNote?: {hr, en}, sources[] }`.
- **`MysteryEntry`** (user-editable local board stored in Dexie, seeded with unsolved cases like *Grassrivers Sealed Bunker*, *Manifest Canyon Horse Statue*, *2002 Vice City Portal / Substation Cipher*): `{ id, title, secretId?, status: 'investigating'|'debunked'|'solved_by_me', theoryNotes, evidence: {id, text, createdAt}[], photoIds: string[], updatedAt }`.
- **`QuizQuestion`**: `{ id, prompt: {hr, en}, options: {hr, en}[], correctIndex, explanation: {hr, en}, spoilerLevel: 0|1|2, sourceRef }`.

### IndexedDB (`Dexie`) Tables
1. `secretStates`: `secretId (PK), found (boolean), favorite (boolean), personalNote, updatedAt`
2. `counterStates`: `counterId (PK), current (number), updatedAt`
3. `mysteryEntries`: `id (PK), secretId, title, status, theoryNotes, evidence[], photoIds[], updatedAt`
4. `mysteryPhotos`: `id (PK), mysteryId, blob (Blob), mimeType, caption, createdAt` *(stored locally as binary Blobs so photos from phone gallery work offline)*
5. `trophyStates`: `trophyId (PK), unlocked (boolean), updatedAt`
6. `quizProgress`: `questionId (PK), answeredCorrectly (boolean), lastAnsweredAt`
7. `preferences`: `key (PK), value` *(language, spoilerGuardEnabled, storyCompleted, lastBackupAt)*

Export/Import backup serializes all 7 stores (encoding `Blob` photos as base64 data URLs inside a versioned JSON envelope `{ schemaVersion: 1, exportedAt, app: "gta-vi-codex", data: {...} }`) and validates before atomic restore.

---

## 5. Folder Structure

```text
gta-vi-codex/
├── assets/
│   └── map/
│       └── SOURCE.md              # Provenance, URLs, fetch date, dimensions, slicing method
├── data/
│   ├── secrets.json               # Verified & reported secrets/POIs + coordinates + sources
│   ├── cheats.json                # 61 GTA VI cheats (verified inputs + explicit nulls/conflicts)
│   ├── counters.json              # Trackable challenges feeding cheat unlocks
│   ├── trophies.json              # Full roadmap incl. hidden trophies
│   └── quiz.json                  # Offline trivia/knowledge questions
├── docs/
│   ├── PLAN.md                    # This Phase 0 architecture & plan
│   └── INSTALL.md                 # (Phase 5) Croatian guide: static HTTPS hosting + Xiaomi Chrome PWA
├── public/
│   ├── icons/                     # pwa-192x192.png, pwa-512x512.png, maskable-512.png, apple-touch-icon.png
│   └── map/
│       └── tiles/{z}/{x}/{y}.webp # Local offline tile pyramid (generated in Phase 2)
├── scripts/
│   ├── acquire-map.ts             # Polite build-time map downloader & tile slicer
│   └── validate-data.ts           # Integrity, source-citation & conflict checker
├── src/
│   ├── assets/                    # Local SVG emblems, D-pad glyphs, subtle noise texture
│   ├── db/
│   │   ├── codexDb.ts             # Dexie schema & migrations
│   │   └── backup.ts              # JSON export/import with schema validation
│   ├── i18n/
│   │   ├── index.ts               # i18next config (hr default, en secondary)
│   │   ├── hr.json
│   │   └── en.json
│   ├── store/
│   │   └── useCodexStore.ts       # Zustand UI & filter state
│   ├── types/
│   │   ├── secret.ts
│   │   ├── cheat.ts
│   │   └── codex.ts
│   ├── components/
│   │   ├── ui/                    # Design tokens, GlassCard, BottomSheet, SpoilerMask, DpadSequence, PWAInstallButton
│   │   └── layout/                # MobileTopBar, BottomTabBar, OfflineBanner
│   ├── features/
│   │   ├── atlas/                 # Leaflet CRS.Simple map, supercluster layer, FiltersSheet, SecretDetailSheet, SecretsList
│   │   ├── cheats/                # CheatVault, ConflictBadge, UnlockProgressBar
│   │   ├── counters/              # CountersGrid synced with CheatVault
│   │   ├── mysteries/             # MysteryBoard, local photo attachment & evidence timeline
│   │   ├── planner/               # TonightPlanner (time budget -> 3-target plan, night-only grouping)
│   │   ├── trophies/              # TrophyRoadmap (hidden toggle + spoiler mask)
│   │   └── daily/                 # DailySecret card + OfflineQuiz + Settings/Backup
│   ├── styles/
│   │   └── tokens.css             # Neon sunset CSS variables & safe-area utilities
│   ├── App.tsx
│   └── main.tsx
└── tests/
    ├── unit/                      # Vitest: planner, cheat unlock math, backup round-trip, spoiler guard
    └── e2e/                       # Playwright: offline airplane-mode load, zero network requests, mobile map pan/zoom
```

---

## 6. Design System & Mobile-First UX Blueprint

- **Theme ("Leonida Neon Sunset")**:
  - Background Canvas: `#0B0614` (deep twilight void) & `#140B24` (elevated surface)
  - Primary Accents: Hot Pink `#FF2E88`, Sunset Orange `#FF8A3D` (used for primary hero sunset gradient & active focal actions)
  - Secondary Semantic Accents: Violet `#7B2FF7` (mysteries/supernatural), Teal `#19D3C5` (confirmed/found), Warm Yellow `#FFD166` (caution/conflict/night window)
  - Contrast & Restraint: WCAG AA (`>= 4.5:1` text), zero pill-badge clutter on static metadata (clean `·` typographic separators), subtle glass panels (`backdrop-blur-md`) over the map canvas, no fake status tickers.
- **Typography (Self-Hosted)**:
  - Display: `Barlow Condensed` (700/800) for regional banners, drawer headers, and cluster/stat figures (`tabular-nums`).
  - Body: `Inter` (400/500/600) with optical dark-mode weight compensation.
  - Codes/Coords: `JetBrains Mono` for D-pad sequences, cash/coordinates, and verification dates.
- **Ergonomics (Xiaomi Android Chrome)**:
  - Safe-area aware (`env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`), minimum `48px × 48px` touch hitboxes on all pins, filters, checkboxes, and D-pad copy buttons.
  - Bottom Tab Bar (`<= 15%` viewport height combined with top bar) with 4 primary destinations: **Karta/Atlas (Map)**, **Šifre & Brojači (Cheats)**, **Misteriji (Mysteries)**, **Planer & Više (Planner / Trophies / Daily Quiz / Backup)**.
  - Full-screen map mode where filters and pin details slide up as thumb-friendly bottom sheets (`rounded-t-3xl`), matching the GTABase interaction shown in the reference video (cluster count bubbles -> high-res street map -> category-colored teardrop markers -> detail sheet with photo/summary, Found toggle, and `11 / 35` prev/next cycling).

---

## 7. Map Acquisition Plan (Phase 2)

To match the high-resolution interactive experience of **GTABase** (`gtabase.com`) and **IGN / MapGenie** (`ign.com`) strictly offline:

1. **Discovery & Inspection (Build-Time Only)**:
   - Inspect the public map configuration and tile endpoint structure of **GTABase GTA 6 Map** (primary target matching the reference video) and **Leonida Mapping Project / GTA6Map.io** (secondary fallback).
   - Determine native map bounds, zoom levels (`zMin..zMax`), tile dimensions (`256×256` or `512×512`), and projection/coordinate origin.
2. **Polite Acquisition (`scripts/acquire-map.ts`)**:
   - Use sequential or max-2-concurrency HTTP `GET` requests with a 150–250ms polite delay between tiles, a clear descriptive `User-Agent` (`GTA-VI-Codex-Personal-Offline-Builder/1.0`), and strict retry/backoff limits.
   - **Order of Preference**:
     1. Single high-resolution master image if exposed by the community cartography source -> slice locally into a clean `z=1..5` (or `z=1..6`) pyramid with `sharp`.
     2. Existing tile pyramid downloaded politely across zoom levels `z=1..max` -> converted/optimized into local WebP tiles (`public/map/tiles/{z}/{x}/{y}.webp`) to keep the offline PWA bundle fast and compact on Xiaomi storage.
   - **Failure / Block Rule**: If any target returns `403`, `429`, Cloudflare challenge, or network failure, immediately **STOP** without workarounds, activate the clean `MapBaseLayer` vector/grid fallback, and report the exact URL/status error for your decision.
3. **Coordinate Calibration & Provenance**:
   - Record site, base URLs, acquisition date, native pixel width/height, zoom range, and slicing method in `assets/map/SOURCE.md`.
   - Map all secret coordinates from community markers into the canonical `[0..width, 0..height]` pixel space used by Leaflet `CRS.Simple`. Mark every manually estimated or cross-referenced pin with `approximate: true`.
4. **60fps Mobile Rendering**:
   - `Leaflet` configured with `preferCanvas: true` / hardware-accelerated CSS transforms + `supercluster` index built once in memory from `data/secrets.json` so panning/zooming 2,000+ pins stays locked at 60fps on mid-range Snapdragon/Dimensity phones.

---

## 8. How to Refresh Data Later (When Ashore / Online)

Because the game is newly released and community discoveries (especially the remaining ~43 unknown cheat codes and unsolved mysteries like the Grassrivers bunker) will evolve rapidly:

1. **Edit or Fetch Offline Snapshot**: Run `npx tsx scripts/refresh-data.ts` (optional helper added in Phase 2/3) or manually edit `data/secrets.json`, `data/cheats.json`, `data/trophies.json`, and `data/quiz.json` with new verified entries, updated `lastVerified` timestamps, and new `sources[]` / `conflicts[]`.
2. **Validate Integrity**: Run `npm run validate-data` (`scripts/validate-data.ts`) to verify:
   - Every item has >= 1 valid `SourceRef` and `confidence` value.
   - No `secretId` or `counterId` cross-references are broken (preserving user progress in IndexedDB across updates!).
   - TypeScript & schema constraints pass (`null` kept for still-unknown fields).
3. **Rebuild & Redeploy**: Run `npm run build` (which regenerates the Workbox service worker precache hash) and push to static HTTPS hosting (GitHub Pages / Netlify).
4. **Update on Phone**: Open the installed PWA once while on Wi-Fi/4G; Workbox `autoUpdate` downloads only changed chunks/JSON while **IndexedDB user progress (`found`, counters, mystery photos/notes) remains 100% intact**. Users can also export a JSON backup beforehand as a safety snapshot.

---

## 9. Phased Execution Schedule

- **Phase 0 (Current)**: `docs/PLAN.md` authored. **Stop for approval.**
- **Phase 1**: Install dependencies, configure `vite-plugin-pwa` + self-hosted fonts + ESLint/Vitest/Playwright, define design tokens (`tokens.css`), UI kit, TypeScript schemas (`src/types/`), Dexie DB + JSON backup engine, Zustand store, Croatian/English i18n shell, and empty-state PWA shell. **Verify & stop.**
- **Phase 2**: Execute polite map acquisition (`assets/map/SOURCE.md` + local tile pyramid or `MapBaseLayer` stop-and-report if blocked), seed `data/secrets.json` from verified 2026 sources, build full-screen Leaflet `CRS.Simple` + supercluster map, category/region/time filters, detail drawer, and list view. **Verify & stop.**
- **Phase 3**: Seed `data/cheats.json` (~61 entries, verified codes + explicit nulls/conflicts), `counters.json`, `trophies.json`; build Cheat Vault (D-pad glyphs, tap-to-copy, conflict badges, live counter progress), Counters, Mystery Board (with local IndexedDB photo upload/notes), Tonight Planner, and Trophy Roadmap. **Verify & stop.**
- **Phase 4**: Daily Secret rotation, offline Quiz engine, global & per-item Spoiler Guard, JSON Backup export/import UI, full Croatian + English copy audit. **Verify & stop.**
- **Phase 5**: Accessibility & mobile performance optimization, full Vitest + Playwright offline/airplane-mode + zero-network test suite, Lighthouse audit (`PWA >= 95`, `Accessibility >= 95`, `Performance >= 90`), and Croatian `docs/INSTALL.md`. **Verify & deliver.**
