// Original Graph Calc icon artwork: pine drafting surface, faint grid, axes, and smooth sine curve.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function blend(dst, src, a) {
  const alpha = clamp(a);
  return [
    dst[0] * (1 - alpha) + src[0] * alpha,
    dst[1] * (1 - alpha) + src[1] * alpha,
    dst[2] * (1 - alpha) + src[2] * alpha
  ];
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderIcon(size) {
  const bg = [0x2c, 0x54, 0x46];        // deep pine green
  const bgCorner = [0x24, 0x45, 0x39];  // subtle edge tone
  const gridCol = [0x41, 0x6c, 0x5d];   // calm drafting grid
  const axisCol = [0xa8, 0xc3, 0xb7];   // crisp axes
  const curveCol = [0xf6, 0xf4, 0xee];  // archival paper sine wave
  const curve2Col = [0xe0, 0x9b, 0x76]; // warm terracotta parabola
  const dotFill = [0xe8, 0x82, 0x60];   // intersection highlight

  // Precompute curve polylines in normalized [0..1] coords
  const sinPts = [];
  const parPts = [];
  const steps = 96;
  for (let i = 0; i <= steps; i++) {
    const u = 0.14 + (0.72 * i) / steps;
    const x = (u - 0.5) * 6.4;
    const sy = 0.5 - Math.sin(x * 0.95) * 0.24;
    sinPts.push([u, sy]);
    const py = 0.69 - (x * x) * 0.045;
    if (py >= 0.12 && py <= 0.88) parPts.push([u, py]);
  }
  // Find approximate intersection for dot (positive side)
  const dotX = 0.658;
  const dotY = 0.5 - Math.sin(((dotX - 0.5) * 6.4) * 0.95) * 0.24;

  const data = Buffer.alloc((size * 3 + 1) * size);
  const aa = 1.4 / size;

  for (let y = 0; y < size; y++) {
    const rowOff = y * (size * 3 + 1) + 1;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const rad = Math.hypot(u - 0.5, v - 0.5);
      let col = blend(bg, bgCorner, clamp((rad - 0.25) * 1.4));

      // Subtle minor grid lines
      for (const g of [0.22, 0.36, 0.64, 0.78]) {
        const dg = Math.min(Math.abs(u - g), Math.abs(v - g));
        if (dg < 0.004 + aa) {
          col = blend(col, gridCol, clamp(1 - (dg - 0.003) / aa) * 0.7);
        }
      }

      // Main X and Y axes
      const dAxisX = Math.abs(v - 0.5);
      const dAxisY = Math.abs(u - 0.5);
      if (u >= 0.13 && u <= 0.87 && dAxisX < 0.011 + aa) {
        col = blend(col, axisCol, clamp(1 - (dAxisX - 0.006) / aa) * 0.85);
      }
      if (v >= 0.13 && v <= 0.87 && dAxisY < 0.011 + aa) {
        col = blend(col, axisCol, clamp(1 - (dAxisY - 0.006) / aa) * 0.85);
      }

      // Soft terracotta parabola curve
      let dPar = 1;
      for (let i = 0; i < parPts.length - 1; i++) {
        const d = distToSegment(u, v, parPts[i][0], parPts[i][1], parPts[i + 1][0], parPts[i + 1][1]);
        if (d < dPar) dPar = d;
      }
      if (dPar < 0.025 + aa) {
        col = blend(col, curve2Col, clamp(1 - (dPar - 0.018) / aa) * 0.92);
      }

      // Primary crisp paper sine curve
      let dSin = 1;
      for (let i = 0; i < sinPts.length - 1; i++) {
        const d = distToSegment(u, v, sinPts[i][0], sinPts[i][1], sinPts[i + 1][0], sinPts[i + 1][1]);
        if (d < dSin) dSin = d;
      }
      if (dSin < 0.031 + aa) {
        col = blend(col, curveCol, clamp(1 - (dSin - 0.023) / aa));
      }

      // Highlighted intersection point
      const dDot = Math.hypot(u - dotX, v - dotY);
      if (dDot < 0.068 + aa) {
        col = blend(col, bg, clamp(1 - (dDot - 0.06) / aa));
      }
      if (dDot < 0.049 + aa) {
        col = blend(col, dotFill, clamp(1 - (dDot - 0.041) / aa));
      }
      if (dDot < 0.021 + aa) {
        col = blend(col, curveCol, clamp(1 - (dDot - 0.016) / aa));
      }

      const idx = rowOff + x * 3;
      data[idx] = Math.round(clamp(col[0] / 255) * 255);
      data[idx + 1] = Math.round(clamp(col[1] / 255) * 255);
      data[idx + 2] = Math.round(clamp(col[2] / 255) * 255);
    }
  }

  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(size), u32(size), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

mkdirSync('icons', { recursive: true });
for (const size of [180, 192, 512]) {
  writeFileSync(`icons/app-${size}.png`, renderIcon(size));
}
console.log('Generated Graph Calc icons (180, 192, 512).');
