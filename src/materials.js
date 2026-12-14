// Role C, Materials Artist (v2, high fidelity).
// Procedural PBR sets: every surface gets albedo + normal + roughness maps painted from one
// shared layout, so grout, joints, grain and stone relief line up across all three maps.
// Palette matched to the reference reel: white render, black slate, charcoal roof tiles,
// timber slats, black aluminium, wet grey stone, lush lawn.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const ALL_TEX = [];

// ------------------------------------------------------------------ helpers
// UVs from local vertex positions in metres, so textures keep real-world scale.
export function worldUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i), p.getZ(i));
    else if (ax >= az) uv.setXY(i, p.getZ(i), p.getY(i));
    else uv.setXY(i, p.getX(i), p.getY(i));
  }
  uv.needsUpdate = true;
  return geo;
}

const shade = (hex, v) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, v); return '#' + c.getHexString(); };
const gray = (v) => { v = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${v},${v},${v})`; };

// tileable value noise / fbm in [0,1]
function vnoise(size, cells) {
  const g = new Float32Array(cells * cells).map(() => rnd());
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
    const y0 = iy % cells, y1 = (iy + 1) % cells;
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx);
      const x0 = ix % cells, x1 = (ix + 1) % cells;
      const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
      out[y * size + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return out;
}
function fbm(size, base, oct = 4) {
  const out = new Float32Array(size * size);
  let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const n = vnoise(size, base << o);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

function mkTex(canvas, meters, srgb) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / meters, 1 / meters);
  t.anisotropy = 8;
  ALL_TEX.push(t);
  return t;
}

/**
 * Paint one PBR set. draw(c, h, r, s) paints colour, height (grey) and roughness (grey) contexts.
 * opts: hNoise / cNoise / rNoise amplitudes, noise cell size, normal strength.
 */
function pbrSet(size, meters, draw, opts = {}) {
  const mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = size; return cv; };
  const C = mk(), H = mk(), Rf = mk();
  const c = C.getContext('2d'), h = H.getContext('2d'), r = Rf.getContext('2d');
  h.fillStyle = gray(128); h.fillRect(0, 0, size, size);
  r.fillStyle = gray((opts.rough ?? 0.7) * 255); r.fillRect(0, 0, size, size);
  draw(c, h, r, size);

  const cd = c.getImageData(0, 0, size, size), hd = h.getImageData(0, 0, size, size), rd = r.getImageData(0, 0, size, size);
  const N = fbm(size, opts.cells ?? 8, 5), N2 = opts.rNoise ? fbm(size, (opts.cells ?? 8) * 2, 3) : null;
  const hN = opts.hNoise ?? 10, cN = opts.cNoise ?? 0.06, rN = opts.rNoise ?? 0;
  const hf = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const n = N[i] - 0.5, k = i * 4;
    hf[i] = hd.data[k] + n * hN * 2;
    const m = 1 + n * cN * 2;
    cd.data[k] *= m; cd.data[k + 1] *= m; cd.data[k + 2] *= m;
    if (N2) { const v = rd.data[k] + (N2[i] - 0.5) * rN * 2; rd.data[k] = rd.data[k + 1] = rd.data[k + 2] = v; }
  }
  c.putImageData(cd, 0, 0); r.putImageData(rd, 0, 0);

  // height -> tangent-space normal (Sobel, wrapped)
  const Nm = mk(), nc = Nm.getContext('2d'), nd = nc.createImageData(size, size);
  const st = (opts.strength ?? 2) / 255;
  const at = (x, y) => hf[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * st, ny = dy * st, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const k = (y * size + x) * 4;
    nd.data[k] = (nx * 0.5 + 0.5) * 255; nd.data[k + 1] = (ny * 0.5 + 0.5) * 255; nd.data[k + 2] = (nz * 0.5 + 0.5) * 255; nd.data[k + 3] = 255;
  }
  nc.putImageData(nd, 0, 0);
  return { map: mkTex(C, meters, true), normalMap: mkTex(Nm, meters, false), roughnessMap: mkTex(Rf, meters, false) };
}

function tiles(nx, ny, s, stagger, fn) {
  const w = s / nx, hh = s / ny;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) fn(i * w + (stagger && j % 2 ? w / 2 : 0), j * hh, w, hh, i, j);
}

// ------------------------------------------------------------------ texture sets
const T = {};

// polished vitrified tile 60x60, faint marble veins
T.tile = pbrSet(1024, 2.4, (c, h, r, s) => {
  c.fillStyle = '#cdc7bc'; c.fillRect(0, 0, s, s);
  h.fillStyle = gray(70); h.fillRect(0, 0, s, s);
  r.fillStyle = gray(210); r.fillRect(0, 0, s, s);
  tiles(4, 4, s, false, (x, y, w, hh) => {
    c.fillStyle = shade('#ece8e0', (rnd() - 0.5) * 0.025); c.fillRect(x + 2, y + 2, w - 4, hh - 4);
    h.fillStyle = gray(200); h.fillRect(x + 2, y + 2, w - 4, hh - 4);
    r.fillStyle = gray(38 + rnd() * 10); r.fillRect(x + 2, y + 2, w - 4, hh - 4);
    c.save(); c.beginPath(); c.rect(x + 2, y + 2, w - 4, hh - 4); c.clip();
    for (let v = 0; v < 3; v++) {
      c.strokeStyle = `rgba(150,145,138,${0.08 + rnd() * 0.12})`; c.lineWidth = 1 + rnd() * 2;
      c.beginPath(); c.moveTo(x + rnd() * w, y);
      c.bezierCurveTo(x + rnd() * w, y + hh * 0.3, x + rnd() * w, y + hh * 0.7, x + rnd() * w, y + hh); c.stroke();
    }
    c.restore();
  });
}, { hNoise: 2, cNoise: 0.02, cells: 4, strength: 1.4 });

// engineered wood planks
T.wood = pbrSet(1024, 1.6, (c, h, r, s) => {
  const rows = 8, rh = s / rows;
  for (let j = 0; j < rows; j++) {
    let x = -rnd() * s;
    while (x < s) {
      const len = s * (0.45 + rnd() * 0.5);
      const base = shade('#a77750', (rnd() - 0.5) * 0.1);
      for (const ox of [0, s]) {   // wrap horizontally
        const xx = x - ox;
        c.fillStyle = base; c.fillRect(xx, j * rh, len, rh);
        for (let k = 0; k < 40; k++) {
          const y = j * rh + rnd() * rh, a = 0.05 + rnd() * 0.12;
          c.strokeStyle = `rgba(70,40,20,${a})`; c.lineWidth = 0.6 + rnd() * 1.6;
          c.beginPath(); c.moveTo(xx, y);
          c.bezierCurveTo(xx + len * 0.3, y + (rnd() - 0.5) * 6, xx + len * 0.6, y + (rnd() - 0.5) * 6, xx + len, y + (rnd() - 0.5) * 4); c.stroke();
          h.strokeStyle = gray(128 - a * 120); h.lineWidth = 1; h.beginPath(); h.moveTo(xx, y); h.lineTo(xx + len, y); h.stroke();
        }
        h.fillStyle = gray(40); h.fillRect(xx, j * rh, len, 2); h.fillRect(xx, j * rh, 2, rh);
        c.fillStyle = 'rgba(50,30,15,0.5)'; c.fillRect(xx, j * rh, len, 2); c.fillRect(xx, j * rh, 2, rh);
        r.fillStyle = gray(95 + rnd() * 40); r.fillRect(xx, j * rh + 2, len, rh - 2);
      }
      x += len;
    }
  }
}, { hNoise: 4, cNoise: 0.05, cells: 6, strength: 1.6, rough: 0.45 });

// wet-area mosaic tile
T.wet = pbrSet(512, 0.8, (c, h, r, s) => {
  c.fillStyle = '#5d6264'; c.fillRect(0, 0, s, s);
  h.fillStyle = gray(60); h.fillRect(0, 0, s, s);
  r.fillStyle = gray(200); r.fillRect(0, 0, s, s);
  tiles(8, 8, s, false, (x, y, w, hh) => {
    c.fillStyle = shade('#8e9496', (rnd() - 0.5) * 0.06); c.fillRect(x + 2, y + 2, w - 4, hh - 4);
    h.fillStyle = gray(200); h.fillRect(x + 2, y + 2, w - 4, hh - 4);
    r.fillStyle = gray(60 + rnd() * 30); r.fillRect(x + 2, y + 2, w - 4, hh - 4);
  });
}, { hNoise: 3, cNoise: 0.03, strength: 1.2 });

// black slate cladding, irregular stones with relief
T.slate = pbrSet(1024, 1.3, (c, h, r, s) => {
  c.fillStyle = '#0e0f10'; c.fillRect(0, 0, s, s);
  h.fillStyle = gray(10); h.fillRect(0, 0, s, s);
  r.fillStyle = gray(235); r.fillRect(0, 0, s, s);
  for (let i = 0; i < 160; i++) {
    const cx = rnd() * s, cy = rnd() * s, rad = 40 + rnd() * 75, k = 5 + Math.floor(rnd() * 3);
    const pts = [];
    for (let j = 0; j < k; j++) { const a = (j / k) * Math.PI * 2 + rnd() * 0.5, rr = rad * (0.6 + rnd() * 0.5); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    const hv = 130 + rnd() * 110, col = shade('#33363a', (rnd() - 0.5) * 0.12), rv = 120 + rnd() * 80;
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
      const path = (g) => { g.beginPath(); pts.forEach(([px, py], j) => g[j ? 'lineTo' : 'moveTo'](cx + ox + px, cy + oy + py)); g.closePath(); };
      path(c); c.fillStyle = col; c.fill(); c.strokeStyle = '#0b0c0d'; c.lineWidth = 6; c.stroke();
      path(h); h.fillStyle = gray(hv); h.fill(); h.strokeStyle = gray(15); h.lineWidth = 6; h.stroke();
      path(r); r.fillStyle = gray(rv); r.fill(); r.strokeStyle = gray(240); r.lineWidth = 6; r.stroke();
    }
  }
}, { hNoise: 45, cNoise: 0.18, cells: 16, strength: 3.2, rNoise: 30 });

// charcoal roof tiles: courses run across u (slope), barrel profile along v
T.roof = pbrSet(1024, 2.4, (c, h, r, s) => {
  const nC = 8, nT = 8, cw = s / nC, th = s / nT;
  for (let i = 0; i < nC; i++) for (let j = 0; j < nT; j++) {
    const y = j * th + (i % 2) * th / 2, col = shade('#3b3e43', (rnd() - 0.5) * 0.06);
    for (const oy of [0, -s]) {
      const g1 = c.createLinearGradient(i * cw, 0, (i + 1) * cw, 0);
      g1.addColorStop(0, shade(col, -0.06)); g1.addColorStop(0.85, shade(col, 0.03)); g1.addColorStop(1, '#141517');
      c.fillStyle = g1; c.fillRect(i * cw, y + oy, cw, th);
      const g2 = h.createLinearGradient(i * cw, 0, (i + 1) * cw, 0);
      g2.addColorStop(0, gray(60)); g2.addColorStop(0.9, gray(220)); g2.addColorStop(1, gray(20));
      h.fillStyle = g2; h.fillRect(i * cw, y + oy, cw, th);
      const g3 = h.createLinearGradient(0, y + oy, 0, y + oy + th);
      g3.addColorStop(0, 'rgba(0,0,0,0.55)'); g3.addColorStop(0.5, 'rgba(0,0,0,0)'); g3.addColorStop(1, 'rgba(0,0,0,0.55)');
      h.fillStyle = g3; h.fillRect(i * cw, y + oy, cw, th);
      r.fillStyle = gray(150 + rnd() * 40); r.fillRect(i * cw, y + oy, cw, th);
    }
  }
}, { hNoise: 8, cNoise: 0.06, strength: 2.6 });

// smooth exterior/interior render
T.plaster = pbrSet(512, 1.2, (c, h, r, s) => {
  c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, s, s);
  r.fillStyle = gray(225); r.fillRect(0, 0, s, s);
}, { hNoise: 18, cNoise: 0.012, cells: 16, strength: 0.8, rNoise: 12 });

// outdoor stone paving (sit-out, balcony, terrace)
T.stone = pbrSet(1024, 2.4, (c, h, r, s) => {
  c.fillStyle = '#4a4d50'; c.fillRect(0, 0, s, s);
  h.fillStyle = gray(50); h.fillRect(0, 0, s, s);
  r.fillStyle = gray(220); r.fillRect(0, 0, s, s);
  tiles(4, 4, s, false, (x, y, w, hh) => {
    c.fillStyle = shade('#7d8185', (rnd() - 0.5) * 0.08); c.fillRect(x + 3, y + 3, w - 6, hh - 6);
    h.fillStyle = gray(200); h.fillRect(x + 3, y + 3, w - 6, hh - 6);
    r.fillStyle = gray(130 + rnd() * 40); r.fillRect(x + 3, y + 3, w - 6, hh - 6);
    for (let k = 0; k < 300; k++) { c.fillStyle = pick(['#6a6e72', '#8e9296', '#5b5f62']); c.fillRect(x + 3 + rnd() * (w - 6), y + 3 + rnd() * (hh - 6), 2, 2); }
  });
}, { hNoise: 10, cNoise: 0.06, strength: 1.8, rNoise: 20 });

// wet driveway slabs with grass joints
T.drive = pbrSet(1024, 2.2, (c, h, r, s) => {
  c.fillStyle = '#3f6b2a'; c.fillRect(0, 0, s, s);
  h.fillStyle = gray(30); h.fillRect(0, 0, s, s);
  r.fillStyle = gray(235); r.fillRect(0, 0, s, s);
  for (let k = 0; k < 3000; k++) { c.fillStyle = pick(['#4f8a2f', '#2f5a1e', '#5c9a38']); c.fillRect(rnd() * s, rnd() * s, 2, 3); }
  tiles(2, 2, s, false, (x, y, w, hh) => {
    c.fillStyle = shade('#4c5054', (rnd() - 0.5) * 0.08); c.fillRect(x + 10, y + 10, w - 20, hh - 20);
    h.fillStyle = gray(210); h.fillRect(x + 10, y + 10, w - 20, hh - 20);
    r.fillStyle = gray(70); r.fillRect(x + 10, y + 10, w - 20, hh - 20);
    for (let k = 0; k < 900; k++) { c.fillStyle = pick(['#43474a', '#5b5f63', '#3a3d40']); c.fillRect(x + 10 + rnd() * (w - 20), y + 10 + rnd() * (hh - 20), 2, 2); }
  });
}, { hNoise: 6, cNoise: 0.1, cells: 6, strength: 1.6, rNoise: 70 });

// lawn
T.grass = pbrSet(1024, 3, (c, h, r, s) => {
  c.fillStyle = '#3a7023'; c.fillRect(0, 0, s, s);
  r.fillStyle = gray(240); r.fillRect(0, 0, s, s);
  for (let k = 0; k < 26000; k++) {
    const x = rnd() * s, y = rnd() * s, l = 3 + rnd() * 6, a = (rnd() - 0.5) * 0.8;
    c.strokeStyle = pick(['#4b8a2c', '#336a1e', '#5a9c36', '#2a5c18', '#6aa83e']); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); c.stroke();
    h.strokeStyle = gray(140 + rnd() * 100); h.lineWidth = 1.2;
    h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); h.stroke();
  }
}, { hNoise: 30, cNoise: 0.2, cells: 4, strength: 1.5 });

// pebbles (courtyards, planter ledge)
T.pebble = pbrSet(512, 0.8, (c, h, r, s) => {
  c.fillStyle = '#6e6b66'; c.fillRect(0, 0, s, s);
  h.fillStyle = gray(20); h.fillRect(0, 0, s, s);
  r.fillStyle = gray(200); r.fillRect(0, 0, s, s);
  for (let k = 0; k < 1400; k++) {
    const x = rnd() * s, y = rnd() * s, rad = 3 + rnd() * 7, col = pick(['#f0eee8', '#c9c5bd', '#9a968f', '#e2ded6', '#6b6864']);
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rad, rad * 0.75, rnd() * 3, 0, 7); c.fill();
    const g = h.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, gray(250)); g.addColorStop(1, gray(60));
    h.fillStyle = g; h.beginPath(); h.ellipse(x, y, rad, rad * 0.75, 0, 0, 7); h.fill();
    r.fillStyle = gray(110 + rnd() * 80); r.beginPath(); r.ellipse(x, y, rad, rad * 0.75, 0, 0, 7); r.fill();
  }
}, { hNoise: 4, cNoise: 0.05, strength: 2.4 });

// vertical timber slats for gable backings
T.slats = pbrSet(512, 1.0, (c, h, r, s) => {
  const n = 10, w = s / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = shade('#7a5034', (rnd() - 0.5) * 0.08); c.fillRect(i * w, 0, w, s);
    for (let k = 0; k < 25; k++) { c.strokeStyle = `rgba(50,28,14,${0.08 + rnd() * 0.1})`; const x = i * w + rnd() * w; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (rnd() - 0.5) * 6, s); c.stroke(); }
    c.fillStyle = '#1e130b'; c.fillRect(i * w + w - 6, 0, 6, s);
    h.fillStyle = gray(200); h.fillRect(i * w, 0, w - 6, s);
    h.fillStyle = gray(20); h.fillRect(i * w + w - 6, 0, 6, s);
    r.fillStyle = gray(150); r.fillRect(i * w, 0, w, s);
  }
}, { hNoise: 6, cNoise: 0.05, strength: 2.2 });

// woven fabric (neutral, tinted per material)
T.fabric = pbrSet(256, 0.25, (c, h, r, s) => {
  c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, s, s);
  r.fillStyle = gray(240); r.fillRect(0, 0, s, s);
  const n = 32, w = s / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const over = (i + j) % 2;
    h.fillStyle = gray(over ? 200 : 90); h.fillRect(i * w, j * w, w, w);
    c.fillStyle = over ? '#ffffff' : '#e6e6e6'; c.fillRect(i * w, j * w, w, w);
  }
}, { hNoise: 20, cNoise: 0.05, cells: 8, strength: 1.2 });

// leaf clusters for canopies and hedges
T.leaf = pbrSet(512, 0.6, (c, h, r, s) => {
  c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, s, s);
  h.fillStyle = gray(40); h.fillRect(0, 0, s, s);
  r.fillStyle = gray(200); r.fillRect(0, 0, s, s);
  for (let k = 0; k < 2200; k++) {
    const x = rnd() * s, y = rnd() * s, l = 6 + rnd() * 10, a = rnd() * Math.PI;
    c.fillStyle = gray(150 + rnd() * 105);
    c.beginPath(); c.ellipse(x, y, l, l * 0.4, a, 0, 7); c.fill();
    const g = h.createRadialGradient(x, y, 0, x, y, l);
    g.addColorStop(0, gray(255)); g.addColorStop(1, gray(80));
    h.fillStyle = g; h.beginPath(); h.ellipse(x, y, l, l * 0.4, a, 0, 7); h.fill();
    r.fillStyle = gray(120 + rnd() * 100); r.beginPath(); r.ellipse(x, y, l, l * 0.4, a, 0, 7); r.fill();
  }
}, { hNoise: 10, cNoise: 0.1, strength: 2.4 });

// abstract canvas for framed art
export function artTexture(palette) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384;
  const g = cv.getContext('2d');
  g.fillStyle = palette[0]; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = palette[1 + (i % (palette.length - 1))]; g.globalAlpha = 0.55 + rnd() * 0.4;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 384, 40 + rnd() * 160, 30 + rnd() * 120, rnd() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1; g.strokeStyle = 'rgba(20,20,20,0.6)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(rnd() * 512, 0); g.bezierCurveTo(rnd() * 512, 150, rnd() * 512, 250, rnd() * 512, 384); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; ALL_TEX.push(t);
  return t;
}

// ------------------------------------------------------------------ materials
const std = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const pbr = (set, extra = {}) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, ...set, ...extra });
const phys = (set, extra = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, ...set, ...extra });
const fabric = (color, sheen) => new THREE.MeshPhysicalMaterial({
  color, map: T.fabric.map, normalMap: T.fabric.normalMap, normalScale: new THREE.Vector2(0.6, 0.6),
  roughness: 0.92, sheen: 0.6, sheenRoughness: 0.55, sheenColor: new THREE.Color(sheen),
});
const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), toneMapped: true });

export const M = {
  plaster: pbr(T.plaster, { normalScale: new THREE.Vector2(0.35, 0.35) }),
  grey: pbr(T.plaster, { color: 0xbab3a7, normalScale: new THREE.Vector2(0.35, 0.35) }),
  ceiling: std(0xf7f6f2, 0.95),
  slate: pbr(T.slate, { normalScale: new THREE.Vector2(1.4, 1.4) }),
  roof: pbr(T.roof, { normalScale: new THREE.Vector2(1.2, 1.2) }),
  slats: pbr(T.slats),
  soffit: pbr(T.slats, { color: 0xb08060 }),
  fascia: std(0x24262a, 0.5, { metalness: 0.3 }),
  frame: std(0x17181a, 0.35, { metalness: 0.7 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xbcd0d6, roughness: 0.03, metalness: 0, ior: 1.5, reflectivity: 0.6, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 2.2, side: THREE.DoubleSide }),
  // opaque silvered mirror: reflects the environment instead of showing the wall or window behind it
  mirror: new THREE.MeshStandardMaterial({ color: 0xe4e9ec, metalness: 1, roughness: 0.05, envMapIntensity: 0.75 }),
  glassDark: new THREE.MeshPhysicalMaterial({ color: 0x1b252c, roughness: 0.02, metalness: 0.2, ior: 1.5, reflectivity: 0.8, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 2.6, side: THREE.DoubleSide }),
  railGlass: new THREE.MeshPhysicalMaterial({ color: 0xd6e8ea, roughness: 0.04, ior: 1.5, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 2, side: THREE.DoubleSide }),
  steel: std(0xd3d7db, 0.3, { metalness: 0.75 }),   // brushed: stays light even under the dim indoor sky probe
  // floors
  tile: phys(T.tile, { clearcoat: 0.45, clearcoatRoughness: 0.08 }),
  wood: phys(T.wood, { clearcoat: 0.25, clearcoatRoughness: 0.25 }),
  wet: pbr(T.wet),
  stone: pbr(T.stone),
  drive: phys(T.drive, { clearcoat: 0.7, clearcoatRoughness: 0.12 }),
  grass: pbr(T.grass, { vertexColors: true }),
  pebble: pbr(T.pebble),
  plinth: std(0x2a2c2f, 0.8),
  skirt: std(0x8f877d, 0.6),
  // furniture and fittings
  door: phys(T.wood, { color: 0xd8b892, clearcoat: 0.3 }),
  doorMain: phys(T.wood, { color: 0x6b4630, clearcoat: 0.4 }),
  doorWet: std(0xdcd9d2, 0.5),
  cabinet: std(0xebe6dc, 0.45),
  woodDark: phys(T.wood, { color: 0x6a4a36, clearcoat: 0.2 }),
  woodMid: phys(T.wood, { color: 0xe0c3a0, clearcoat: 0.2 }),
  granite: new THREE.MeshPhysicalMaterial({ color: 0x1d1e20, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.05 }),
  fabric: fabric(0xd9d1c4, 0xffffff),
  fabricDark: fabric(0x59646c, 0x9aa6ae),
  cushion: fabric(0xb47a4c, 0xe8b88a),
  bedding: fabric(0xf3f0ea, 0xffffff),
  throw: fabric(0x6d7c68, 0xa9b8a2),
  rug: fabric(0x9c8f7d, 0xcfc2ae),
  curtain: new THREE.MeshStandardMaterial({ color: 0xf4f0e8, map: T.fabric.map, roughness: 0.95, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
  ceramic: new THREE.MeshPhysicalMaterial({ color: 0xfbfbfb, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
  black: std(0x161719, 0.4, { metalness: 0.4 }),
  leaf: pbr(T.leaf, { color: 0x3c7a2a, roughness: 0.85 }),
  leafDark: pbr(T.leaf, { color: 0x2b5e22, roughness: 0.85 }),
  hedge: pbr(T.leaf, { color: 0x4f8c2f, roughness: 0.9 }),
  canopy: pbr(T.leaf, { roughness: 0.9 }),
  trunk: std(0x4d3c2e, 0.95),
  pot: std(0x34363a, 0.5),
  brass: std(0xc8a24a, 0.28, { metalness: 0.9 }),
  lamp: glow(5, 4.6, 4),
  lampWarm: glow(5, 3.6, 2.2),
  flame: glow(8, 4, 1),
  tv: new THREE.MeshPhysicalMaterial({ color: 0x08090a, roughness: 0.08, clearcoat: 1 }),
  water: std(0x5e7f86, 0.1, { metalness: 0.2 }),
};

export function initMaterials(renderer) {
  const an = renderer.capabilities.getMaxAnisotropy();
  for (const t of ALL_TEX) { t.anisotropy = an; t.needsUpdate = true; }
  // mirrors reflect a neutral lit interior, not the outdoor sky probe (whose green ground
  // hemisphere made indoor mirrors read as dark green panels)
  const pm = new THREE.PMREMGenerator(renderer);
  M.mirror.envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
}
