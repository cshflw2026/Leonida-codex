import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import sharp, {type OverlayOptions} from 'sharp';

const PMTILES_URL = 'https://map-tiles.b-cdn.net/assets/gtavi/day.pmtiles';
const USER_AGENT = 'GTA-VI-Codex-Personal-Offline-Builder/1.0';
const MIN_SRC_ZOOM = 8;
const MAX_SRC_ZOOM = 14; // 16384 x 16384 canonical space (local zoom 0..6)
const REQUEST_DELAY_MS = 150;
const MAX_CHUNK_BYTES = 768 * 1024;
const MAX_GAP_BYTES = 16 * 1024;

interface DirEntry {
  tileId: number;
  offset: number;
  length: number;
  runLength: number;
}

interface TileRecord {
  srcZ: number;
  srcX: number;
  srcY: number;
  localZ: number;
  localX: number;
  localY: number;
  fileOffset: number;
  length: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readVarint(buf: Buffer, state: {pos: number}): number {
  let val = 0n;
  let shift = 0n;
  while (true) {
    const b = BigInt(buf[state.pos++]);
    val |= (b & 0x7fn) << shift;
    if ((b & 0x80n) === 0n) break;
    shift += 7n;
  }
  return Number(val);
}

function parseDir(compressedBuf: Buffer): DirEntry[] {
  const buf = zlib.gunzipSync(compressedBuf);
  const state = {pos: 0};
  const n = readVarint(buf, state);
  const entries: DirEntry[] = [];
  let tileId = 0;
  for (let i = 0; i < n; i++) {
    tileId += readVarint(buf, state);
    entries.push({tileId, offset: 0, length: 0, runLength: 1});
  }
  for (let i = 0; i < n; i++) entries[i].runLength = readVarint(buf, state);
  for (let i = 0; i < n; i++) entries[i].length = readVarint(buf, state);
  for (let i = 0; i < n; i++) {
    const tmp = readVarint(buf, state);
    entries[i].offset = tmp === 0 && i > 0 ? entries[i - 1].offset + entries[i - 1].length : tmp - 1;
  }
  return entries;
}

function idToZxy(id: number): {z: number; x: number; y: number} {
  let acc = 0;
  for (let z = 0; z < 26; z++) {
    const num = 2 ** (2 * z);
    if (id < acc + num) {
      const pos = id - acc;
      const n = 2 ** z;
      let x = 0;
      let y = 0;
      let t = pos;
      for (let s = 1; s < n; s *= 2) {
        const rx = 1 & (t >> 1);
        const ry = 1 & (t ^ rx);
        if (ry === 0) {
          if (rx === 1) {
            x = s - 1 - x;
            y = s - 1 - y;
          }
          [x, y] = [y, x];
        }
        x += s * rx;
        y += s * ry;
        t >>= 2;
      }
      return {z, x, y};
    }
    acc += num;
  }
  throw new Error(`Invalid PMTiles tileId: ${id}`);
}

async function fetchRange(start: number, endInclusive: number): Promise<Buffer> {
  const res = await fetch(PMTILES_URL, {
    headers: {
      'User-Agent': USER_AGENT,
      Range: `bytes=${start}-${endInclusive}`,
    },
  });
  if (res.status !== 206 && res.status !== 200) {
    throw new Error(`Blocked or unexpected HTTP ${res.status} from ${PMTILES_URL} for range ${start}-${endInclusive}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  console.log(`Fetching PMTiles header and directory from ${PMTILES_URL}...`);
  const headerAndDir = await fetchRange(0, 204784);
  if (headerAndDir.subarray(0, 7).toString('ascii') !== 'PMTiles') {
    throw new Error('Invalid PMTiles signature');
  }

  const rootDirOffset = Number(headerAndDir.readBigUInt64LE(8));
  const rootDirLen = Number(headerAndDir.readBigUInt64LE(16));
  const leafDirsOffset = Number(headerAndDir.readBigUInt64LE(40));
  const tileDataOffset = Number(headerAndDir.readBigUInt64LE(56));

  const rootDir = parseDir(headerAndDir.subarray(rootDirOffset, rootDirOffset + rootDirLen));
  const allEntries: DirEntry[] = [];
  for (const e of rootDir) {
    if (e.runLength === 0) {
      const leaf = parseDir(headerAndDir.subarray(leafDirsOffset + e.offset, leafDirsOffset + e.offset + e.length));
      allEntries.push(...leaf);
    } else {
      allEntries.push(e);
    }
  }

  const wanted: TileRecord[] = [];
  for (const e of allEntries) {
    if (e.runLength === 0) continue;
    const {z, x, y} = idToZxy(e.tileId);
    if (z < MIN_SRC_ZOOM || z > MAX_SRC_ZOOM) continue;
    const localZ = z - MIN_SRC_ZOOM;
    const base = 127 * 2 ** localZ;
    const localX = x - base;
    const localY = y - base;
    if (localX < 0 || localY < 0 || localX >= 2 ** localZ || localY >= 2 ** localZ) continue;
    wanted.push({
      srcZ: z,
      srcX: x,
      srcY: y,
      localZ,
      localX,
      localY,
      fileOffset: tileDataOffset + e.offset,
      length: e.length,
    });
  }

  wanted.sort((a, b) => a.fileOffset - b.fileOffset);
  console.log(`Selected ${wanted.length} tiles (src z=${MIN_SRC_ZOOM}..${MAX_SRC_ZOOM} -> local z=0..${MAX_SRC_ZOOM - MIN_SRC_ZOOM}).`);

  // Coalesce into sequential HTTP Range chunks
  const chunks: Array<{start: number; end: number; tiles: TileRecord[]}> = [];
  for (const tile of wanted) {
    const last = chunks[chunks.length - 1];
    const tileEnd = tile.fileOffset + tile.length - 1;
    if (
      last &&
      tile.fileOffset - last.end <= MAX_GAP_BYTES &&
      tileEnd - last.start + 1 <= MAX_CHUNK_BYTES
    ) {
      last.end = Math.max(last.end, tileEnd);
      last.tiles.push(tile);
    } else {
      chunks.push({start: tile.fileOffset, end: tileEnd, tiles: [tile]});
    }
  }

  console.log(`Coalesced into ${chunks.length} polite sequential Range requests.`);

  const tilesOutDir = path.resolve(import.meta.dirname, '..', 'public', 'map', 'tiles');
  const assetsMapDir = path.resolve(import.meta.dirname, '..', 'assets', 'map');
  fs.mkdirSync(tilesOutDir, {recursive: true});
  fs.mkdirSync(assetsMapDir, {recursive: true});

  let totalWebpBytes = 0;
  let processed = 0;
  const zoomCounts: Record<number, number> = {};

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const buf = await fetchRange(chunk.start, chunk.end);
    for (const tile of chunk.tiles) {
      const rel = tile.fileOffset - chunk.start;
      const jpgBuf = buf.subarray(rel, rel + tile.length);
      const outDir = path.join(tilesOutDir, String(tile.localZ), String(tile.localX));
      fs.mkdirSync(outDir, {recursive: true});
      const outPath = path.join(outDir, `${tile.localY}.webp`);
      const webpBuf = await sharp(jpgBuf).webp({quality: 80}).toBuffer();
      fs.writeFileSync(outPath, webpBuf);
      totalWebpBytes += webpBuf.length;
      processed++;
      zoomCounts[tile.localZ] = (zoomCounts[tile.localZ] || 0) + 1;
    }
    if (i < chunks.length - 1) {
      await sleep(REQUEST_DELAY_MS);
    }
  }

  // Sample exact ocean color from top-left pixel of tile 0/0/0.webp
  const baseTilePath = path.join(tilesOutDir, '0', '0', '0.webp');
  const {data: samplePixel} = await sharp(baseTilePath)
    .extract({left: 2, top: 2, width: 1, height: 1})
    .raw()
    .toBuffer({resolveWithObject: true});
  const oceanHex = `#${Buffer.from(samplePixel).subarray(0, 3).toString('hex')}`;

  // Stitch z=4 (16x16 grid = 4096x4096) into assets/map/leonida-4096.webp
  const stitchZoom = 4;
  const gridSize = 2 ** stitchZoom;
  const compositeInputs: OverlayOptions[] = [];
  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const tilePath = path.join(tilesOutDir, String(stitchZoom), String(x), `${y}.webp`);
      if (fs.existsSync(tilePath)) {
        compositeInputs.push({input: tilePath, left: x * 256, top: y * 256});
      }
    }
  }
  const masterPath = path.join(assetsMapDir, 'leonida-4096.webp');
  await sharp({
    create: {
      width: gridSize * 256,
      height: gridSize * 256,
      channels: 3,
      background: oceanHex,
    },
  })
    .composite(compositeInputs)
    .webp({quality: 85})
    .toFile(masterPath);

  const previewPath = path.join(assetsMapDir, 'leonida-preview.webp');
  await sharp(masterPath).resize(1024, 1024).webp({quality: 85}).toFile(previewPath);

  const sourceMd = `# Leonida Map Source & Acquisition Provenance

- **Primary Source**: JeanRopke GTA VI Interactive Map CDN (\`https://map-tiles.b-cdn.net/assets/gtavi/day.pmtiles\`)
- **Attribution**: Map imagery: Rockstar Games; community cartography & game-world calibration via JeanRopke GTAVIMap (\`https://jeanropke.github.io/GTAVIMap/\`)
- **Retrieved At**: ${new Date().toISOString()}
- **Acquisition Method**: Polite sequential HTTP Range requests (\`User-Agent: ${USER_AGENT}\`, ${REQUEST_DELAY_MS}ms delay between requests, ${chunks.length} coalesced range chunks) extracting source PMTiles v3 zoom levels ${MIN_SRC_ZOOM}–${MAX_SRC_ZOOM} (local zoom \`0–${MAX_SRC_ZOOM - MIN_SRC_ZOOM}\`), re-encoded to WebP (q=80) in \`public/map/tiles/{z}/{x}/{y}.webp\` and composited into \`assets/map/leonida-4096.webp\`.
- **Canonical Map Space**: \`16384 × 16384\` px (\`z=6\`, \`64 × 64\` tiles of \`256 × 256\` px; sparse ocean tiles fall back seamlessly to sampled ocean color \`${oceanHex}\`).
- **Bundle Size**: ${processed} local WebP tiles totaling ${(totalWebpBytes / 1024 / 1024).toFixed(2)} MB across zoom levels \`0–6\`:
${Object.entries(zoomCounts)
  .map(([z, c]) => `  - \`z=${z}\`: ${c} tiles (${256 * 2 ** Number(z)}×${256 * 2 ** Number(z)} px)`)
  .join('\n')}
- **Coordinate Calibration**: Game-world \`(gx, gy)\` converted via \`W = { left: -15872, top: 13312, size: 24576 }\` -> \`px = ((gx - (-15872)) / 24576) * 16384\`, \`py = ((13312 - gy) / 24576) * 16384\`.
`;

  fs.writeFileSync(path.join(assetsMapDir, 'SOURCE.md'), sourceMd, 'utf8');
  console.log(`Done! ${processed} tiles (${(totalWebpBytes / 1024 / 1024).toFixed(2)} MB), ocean=${oceanHex}`);
}

main().catch((err) => {
  console.error('Map acquisition failed:', err);
  process.exit(1);
});
