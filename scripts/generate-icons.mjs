import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter none
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, {level: 9});
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function mixColor(c1, c2, t) {
  const k = clamp(t);
  return [
    Math.round(lerp(c1[0], c2[0], k)),
    Math.round(lerp(c1[1], c2[1], k)),
    Math.round(lerp(c1[2], c2[2], k)),
  ];
}

function renderCodexIcon(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.72 : 0.88;
  const cx = size * 0.5;
  const cy = size * 0.5;

  const bgTop = [11, 6, 20]; // #0B0614
  const bgMid = [32, 14, 58];
  const yellow = [255, 209, 102]; // #FFD166
  const orange = [255, 138, 61]; // #FF8A3D
  const pink = [255, 46, 136]; // #FF2E88
  const teal = [25, 211, 197]; // #19D3C5
  const violet = [123, 47, 247]; // #7B2FF7

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const ny = y / size;
      const nx = x / size;
      const diag = (nx + ny) * 0.5;
      let col = mixColor(bgTop, bgMid, Math.sin(diag * Math.PI) * 0.9);

      // Normalized coords inside emblem space (-1 .. 1)
      const ux = (x - cx) / (size * 0.5 * scale);
      const uy = (y - cy) / (size * 0.5 * scale);
      const dist = Math.hypot(ux, uy);

      // Outer neon ring
      if (Math.abs(dist - 0.86) < 0.035) {
        const ringMix = mixColor(teal, pink, (ux + 1) * 0.5);
        const alpha = clamp(1 - Math.abs(dist - 0.86) / 0.035);
        col = mixColor(col, ringMix, alpha * 0.85);
      }

      // Sunset disc
      const sunY = uy + 0.12;
      const sunDist = Math.hypot(ux, sunY);
      if (sunDist < 0.56) {
        const sunT = clamp((sunY + 0.56) / 1.12);
        const sunCol = sunT < 0.45 ? mixColor(yellow, orange, sunT / 0.45) : mixColor(orange, pink, (sunT - 0.45) / 0.55);
        // Horizontal sunset scanlines
        const stripe =
          (sunY > 0.06 && sunY < 0.12) ||
          (sunY > 0.19 && sunY < 0.27) ||
          (sunY > 0.34 && sunY < 0.44);
        if (!stripe) {
          const edgeAlpha = clamp((0.56 - sunDist) * 28);
          col = mixColor(col, sunCol, edgeAlpha);
        }
      }

      // Bold "VI" geometric emblem
      // V left leg: x from -0.45 to -0.15, slanted
      const inVLeft = uy >= -0.18 && uy <= 0.46 && Math.abs(ux - (-0.36 + (uy + 0.18) * 0.28)) < 0.085;
      const inVRight = uy >= -0.18 && uy <= 0.46 && Math.abs(ux - (-0.01 - (uy + 0.18) * 0.26)) < 0.085;
      // I pillar: x around 0.26
      const inIPillar = uy >= -0.18 && uy <= 0.46 && Math.abs(ux - 0.26) < 0.09;

      if (inVLeft || inVRight) {
        col = [247, 243, 255];
      } else if (inIPillar) {
        col = mixColor(teal, violet, clamp((uy + 0.18) / 0.64) * 0.35);
      }

      // Radar beacon dot top-right
      const beaconDist = Math.hypot(ux - 0.6, uy + 0.6);
      if (beaconDist < 0.075) {
        col = teal;
      }

      rgba[idx] = col[0];
      rgba[idx + 1] = col[1];
      rgba[idx + 2] = col[2];
      rgba[idx + 3] = 255;
    }
  }
  return encodePng(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, {recursive: true});

const targets = [
  {name: 'pwa-192x192.png', size: 192, maskable: false},
  {name: 'pwa-512x512.png', size: 512, maskable: false},
  {name: 'pwa-maskable-512x512.png', size: 512, maskable: true},
  {name: 'apple-touch-icon.png', size: 180, maskable: false},
];

for (const t of targets) {
  const png = renderCodexIcon(t.size, t.maskable);
  fs.writeFileSync(path.join(outDir, t.name), png);
  console.log(`Generated public/${t.name} (${png.length} bytes)`);
}
