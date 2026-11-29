# Leonida Map Source & Acquisition Provenance

- **Primary Source**: JeanRopke GTA VI Interactive Map CDN (`https://map-tiles.b-cdn.net/assets/gtavi/day.pmtiles`)
- **Attribution**: Map imagery: Rockstar Games; community cartography & game-world calibration via JeanRopke GTAVIMap (`https://jeanropke.github.io/GTAVIMap/`)
- **Retrieved At**: 2026-11-29T16:26:56.128Z
- **Acquisition Method**: Polite sequential HTTP Range requests (`User-Agent: GTA-VI-Codex-Personal-Offline-Builder/1.0`, 150ms delay between requests, 26 coalesced range chunks) extracting source PMTiles v3 zoom levels 8–14 (local zoom `0–6`), re-encoded to WebP (q=80) in `public/map/tiles/{z}/{x}/{y}.webp` and composited into `assets/map/leonida-4096.webp`.
- **Canonical Map Space**: `16384 × 16384` px (`z=6`, `64 × 64` tiles of `256 × 256` px; sparse ocean tiles fall back seamlessly to sampled ocean color `#569bb4`).
- **Bundle Size**: 2105 local WebP tiles totaling 5.89 MB across zoom levels `0–6`:
  - `z=0`: 1 tiles (256×256 px)
  - `z=1`: 4 tiles (512×512 px)
  - `z=2`: 16 tiles (1024×1024 px)
  - `z=3`: 44 tiles (2048×2048 px)
  - `z=4`: 127 tiles (4096×4096 px)
  - `z=5`: 417 tiles (8192×8192 px)
  - `z=6`: 1496 tiles (16384×16384 px)
- **Coordinate Calibration**: Game-world `(gx, gy)` converted via `W = { left: -15872, top: 13312, size: 24576 }` -> `px = ((gx - (-15872)) / 24576) * 16384`, `py = ((13312 - gy) / 24576) * 16384`.
