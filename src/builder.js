// Role B, Structural Modeler.
// Turns plan.js into geometry: walls with cut openings, windows and doors, slabs, U-stair,
// glass rails, bay window, gables, piers. Plan cm -> scene metres (S).
import * as THREE from 'three';
import { M, worldUV } from './materials.js';
import * as PL from './plan.js';

export const S = 0.01;
const { LV, R, LANDING_Y, STAIR } = PL;

export function box(x1, z1, x2, z2, y0, y1, mat, opt = {}) {
  const w = Math.abs(x2 - x1) * S, d = Math.abs(z2 - z1) * S, h = Math.abs(y1 - y0);
  const g = new THREE.BoxGeometry(Math.max(w, 0.002), Math.max(h, 0.002), Math.max(d, 0.002));
  worldUV(g);
  const m = new THREE.Mesh(g, mat);
  m.position.set(((x1 + x2) / 2) * S, (y0 + y1) / 2, ((z1 + z2) / 2) * S);
  m.castShadow = opt.cast !== false;
  m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------ walls + openings
function buildWall(wd, floorY, topY, parent, baseY) {
  const [x1, z1, x2, z2] = wd.r;
  const horiz = x2 - x1 >= z2 - z1;
  const a0 = horiz ? x1 : z1, a1 = horiz ? x2 : z2;
  const t0 = horiz ? z1 : x1, t1 = horiz ? z2 : x2;
  const H = wd.h != null ? floorY + wd.h * S : topY;
  const mat = M[wd.m || 'plaster'];
  const seg = (a, b, y0, y1) => {
    if (b - a < 0.5 || y1 - y0 < 0.004) return;
    parent.add(horiz ? box(a, t0, b, t1, y0, y1, mat) : box(t0, a, t1, b, y0, y1, mat));
  };
  // skirting on interior faces of full-height pieces (outer faces of the envelope are skipped)
  const lim = horiz ? 1287 : 1605;
  const skirt = (a, b) => {
    if (wd.h != null || b - a < 4) return;
    if (t0 > 0.5) parent.add(wb(horiz, a, b, t0 - 1.2, t0, floorY, floorY + 0.09, M.skirt));
    if (t1 < lim - 0.5) parent.add(wb(horiz, a, b, t1, t1 + 1.2, floorY, floorY + 0.09, M.skirt));
  };
  const full = (a, b) => { seg(a, b, baseY, H); skirt(a, b); };
  let cur = a0;
  for (const op of [...wd.o].sort((p, q) => p.a - q.a)) {
    full(cur, op.a);
    const sill = floorY + op.s * S, head = Math.min(floorY + op.h * S, H);
    seg(op.a, op.b, baseY, sill);
    seg(op.a, op.b, head, H);
    fill(op, horiz, t0, t1, sill, head, parent);
    cur = op.b;
  }
  full(cur, a1);
  if (wd.h != null) {   // coping on low walls
    parent.add(horiz ? box(a0, t0 - 2, a1, t1 + 2, H, H + 0.04, M.plaster) : box(t0 - 2, a0, t1 + 2, a1, H, H + 0.04, M.plaster));
  }
}

// helper: box in wall-local axes (a along wall, t across)
function wb(horiz, a0, a1, t0, t1, y0, y1, mat) {
  return horiz ? box(a0, t0, a1, t1, y0, y1, mat) : box(t0, a0, t1, a1, y0, y1, mat);
}

function frameRect(g, horiz, a, b, tm, y0, y1, fw = 5, depth = 8) {
  const t0 = tm - depth / 2, t1 = tm + depth / 2, f = fw * S;
  g.add(wb(horiz, a, b, t0, t1, y1 - f, y1, M.frame));
  g.add(wb(horiz, a, b, t0, t1, y0, y0 + f, M.frame));
  g.add(wb(horiz, a, a + fw, t0, t1, y0, y1, M.frame));
  g.add(wb(horiz, b - fw, b, t0, t1, y0, y1, M.frame));
}

function fill(op, horiz, t0, t1, y0, y1, parent) {
  const g = new THREE.Group();
  const tm = (t0 + t1) / 2, { a, b } = op;
  switch (op.t) {
    case 'win': case 'fixed': case 'fw': {
      frameRect(g, horiz, a, b, tm, y0, y1);
      const glass = wb(horiz, a + 3, b - 3, tm - 0.6, tm + 0.6, y0 + 0.03, y1 - 0.03, op.small ? M.glassDark : M.glass);
      glass.castShadow = false; g.add(glass);
      const n = Math.max(1, Math.round((b - a) / 75));
      for (let i = 1; i < n; i++) { const m = a + ((b - a) * i) / n; g.add(wb(horiz, m - 2, m + 2, tm - 3, tm + 3, y0, y1, M.frame)); }
      if (op.t !== 'win' || y1 - y0 > 1.6) { const yt = y0 + (y1 - y0) * 0.78; g.add(wb(horiz, a, b, tm - 3, tm + 3, yt - 0.025, yt + 0.025, M.frame)); }
      if (op.t === 'win' && !op.small) {   // white box frame on exterior, as in the reference
        g.add(wb(horiz, a - 8, b + 8, t0 - 5, t1 + 5, y0 - 0.06, y0, M.plaster));
      }
      break;
    }
    case 'slide': {
      frameRect(g, horiz, a, b, tm, y0, y1);
      const mid = (a + b) / 2;
      const p1 = wb(horiz, a + 3, mid + 5, tm - 2.5, tm - 1.5, y0 + 0.03, y1 - 0.03, M.glass);
      const p2 = wb(horiz, a + 3 + (mid - a) * 0.0 + (b - a) * 0.0, mid, tm + 1.5, tm + 2.5, y0 + 0.03, y1 - 0.03, M.glass); // stacked (open half)
      p1.castShadow = p2.castShadow = false;
      g.add(p1, p2);
      g.add(wb(horiz, mid - 2, mid + 3, tm - 3, tm + 3, y0, y1, M.frame));
      break;
    }
    case 'louver': {
      for (let p = a + 6; p < b - 4; p += 14) g.add(wb(horiz, p, p + 4, t0 - 4, t1 + 4, y0, y1, M.frame));
      g.add(wb(horiz, a, b, t0 - 4, t1 + 4, y1 - 0.08, y1, M.frame));
      break;
    }
    case 'lift': {
      g.add(wb(horiz, a, b, tm - 1, tm + 1, y0, y1, M.steel));
      g.add(wb(horiz, (a + b) / 2 - 0.6, (a + b) / 2 + 0.6, tm - 1.5, tm + 1.5, y0, y1, M.black));
      g.add(wb(horiz, a - 6, b + 6, t0 - 1, t1 + 1, y1, y1 + 0.08, M.steel));
      break;
    }
    case 'door': {
      // architrave
      const fw = 4;
      g.add(wb(horiz, a, a + fw, t0 - 1, t1 + 1, y0, y1, M.woodDark));
      g.add(wb(horiz, b - fw, b, t0 - 1, t1 + 1, y0, y1, M.woodDark));
      g.add(wb(horiz, a, b, t0 - 1, t1 + 1, y1 - 0.04, y1, M.woodDark));
      const mat = op.main ? M.doorMain : op.wet ? M.doorWet : M.door;
      const leafs = op.main ? [[a + fw, (a + b) / 2, 1], [(a + b) / 2, b - fw, -1]] : [[a + fw, b - fw, 1]];
      const side = op.side || 1;
      for (const [la, lb, dir] of leafs) {
        const L = (lb - la) * S, hgt = y1 - y0 - 0.04;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(L, hgt, 0.04), mat);
        leaf.position.set(L / 2, hgt / 2, 0);
        leaf.castShadow = true;
        const knob = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.12), M.brass);
        knob.position.set(L - 0.08, 1.0, 0);
        const pivot = new THREE.Group();
        pivot.add(leaf, knob);
        const hinge = dir > 0 ? la : lb;
        const tSide = side > 0 ? t1 : t0;
        if (horiz) { pivot.position.set(hinge * S, y0, tSide * S); pivot.rotation.y = dir > 0 ? -side * 1.62 : Math.PI + side * 1.62; }
        else { pivot.position.set(tSide * S, y0, hinge * S); pivot.rotation.y = dir > 0 ? -Math.PI / 2 + side * 1.62 : Math.PI / 2 - side * 1.62; }
        g.add(pivot);
      }
      break;
    }
  }
  parent.add(g);
}

// ------------------------------------------------------------------ slabs, floors
function slabs(rects, top, thick, mat, parent, undersideMat) {
  for (const [x1, z1, x2, z2] of rects) {
    const m = box(x1, z1, x2, z2, top - thick, top, mat);
    parent.add(m);
    if (undersideMat) { const c = box(x1, z1, x2, z2, top - thick - 0.004, top - thick, undersideMat, { cast: false }); parent.add(c); }
  }
}

function floors(level, parent) {
  for (const rm of PL.ROOMS.filter((r) => r.f === level)) {
    const y = rm.y ?? (level ? LV.ff : LV.gf);
    for (const [x1, z1, x2, z2] of rm.rs) {
      const m = box(x1, z1, x2, z2, y, y + 0.006, M[rm.m] || M.tile, { cast: false });
      parent.add(m);
    }
  }
}

// recessed downlights: instanced discs on ceilings of covered rooms
function downlights(level, parent) {
  const pts = [];
  for (const rm of PL.ROOMS.filter((r) => r.f === level && !r.sky && rm_ok(r))) {
    for (const [x1, z1, x2, z2] of rm.rs) {
      const nx = Math.max(1, Math.round((x2 - x1) / 170)), nz = Math.max(1, Math.round((z2 - z1) / 170));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++)
        pts.push([x1 + ((i + 0.5) * (x2 - x1)) / nx, z1 + ((j + 0.5) * (z2 - z1)) / nz]);
    }
  }
  function rm_ok(r) { return !['Family living', 'Balcony', 'Sit-out'].includes(r.n) || r.n === 'Sit-out'; }
  const y = (level ? LV.roof : LV.ff) - LV.slab - 0.006;
  const geo = new THREE.CylinderGeometry(0.06, 0.06, 0.01, 16);
  const im = new THREE.InstancedMesh(geo, M.lamp, pts.length);
  const mtx = new THREE.Matrix4();
  pts.forEach(([x, z], i) => { mtx.makeTranslation(x * S, y, z * S); im.setMatrixAt(i, mtx); });
  parent.add(im);
}

// ------------------------------------------------------------------ stair + rails
function stair(parent) {
  const { f1, landing, f2 } = STAIR;
  const t1 = (f1.zBottom - f1.zTop) / (f1.risers - 1 + 0.0001);
  for (let k = 0; k < f1.risers - 1; k++) {
    const top = LV.gf + (k + 1) * R;
    const za = f1.zBottom - (k + 1) * t1, zb = f1.zBottom - k * t1;
    parent.add(box(f1.x1, za, f1.x2, zb + 2, top - 0.06, top, M.woodMid));
  }
  // stringer on the open side
  const len = Math.hypot((f1.zBottom - f1.zTop) * S, 12 * R);
  const str = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, len), M.frame);
  str.position.set(f1.x2 * S - 0.03, LV.gf + 6 * R - 0.2, ((f1.zBottom + f1.zTop) / 2) * S);
  str.rotation.x = Math.atan2(12 * R, (f1.zBottom - f1.zTop) * S);
  parent.add(str);
  // landing bridge
  parent.add(box(landing.x1, landing.z1, landing.x2, landing.z2, LANDING_Y - 0.15, LANDING_Y, M.plaster));
  parent.add(box(landing.x1, landing.z1, landing.x2, landing.z2, LANDING_Y - 0.004, LANDING_Y + 0.006, M.woodMid, { cast: false }));
  // flight 2
  const t2 = (f2.zEnd - f2.zStart) / f2.risers;
  for (let k = 0; k < f2.risers; k++) {
    const top = LANDING_Y + (k + 1) * R;
    parent.add(box(f2.x1, f2.zStart + k * t2 - 1, f2.x2, f2.zStart + (k + 1) * t2, top - 0.06, top, M.woodMid));
  }
  const len2 = Math.hypot((f2.zEnd - f2.zStart) * S, 7 * R);
  const str2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, len2), M.frame);
  str2.position.set(f2.x1 * S + 0.03, LANDING_Y + 3.5 * R - 0.2, ((f2.zStart + f2.zEnd) / 2) * S);
  str2.rotation.x = -Math.atan2(7 * R, (f2.zEnd - f2.zStart) * S);
  parent.add(str2);
}

function rail([x1, z1, x2, z2, yA, yB, h = 1.0], parent) {
  const A = new THREE.Vector3(x1 * S, yA, z1 * S), B = new THREE.Vector3(x2 * S, yB, z2 * S);
  const L = A.distanceTo(B), dir = B.clone().sub(A);
  const horiz = Math.hypot(dir.x, dir.z);
  const g = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.015, h, L), M.railGlass);
  panel.position.y = h / 2 + 0.05;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, L), M.frame);
  top.position.y = h + 0.07;
  g.add(panel, top);
  g.position.copy(A.clone().add(B).multiplyScalar(0.5));
  g.rotation.order = 'YXZ';
  g.rotation.y = Math.atan2(dir.x, dir.z);
  g.rotation.x = -Math.atan2(dir.y, horiz);
  parent.add(g);
}

// Continuous glass balustrade along a polyline of [x, z (cm), y pitch line (m)].
// Glass runs from 0.12 m below the pitch line (covering the stringer edge) to 0.94 m above it,
// with vertical edges, so adjoining runs meet without wedge gaps. A single tube handrail
// follows the whole path 1.0 m above the pitch line; posts stand at every corner and ~1.2 m.
function railPath(pts, parent, { glass = true, h = 1.0, wall = false } = {}) {
  const P = pts.map(([x, z, y]) => new THREE.Vector3(x * S, y, z * S));
  if (glass) {
    const pos = [], idx = [];
    for (let i = 0; i < P.length - 1; i++) {
      const A = P[i], B = P[i + 1], b = pos.length / 3;
      pos.push(A.x, A.y - 0.12, A.z, B.x, B.y - 0.12, B.z, B.x, B.y + h - 0.06, B.z, A.x, A.y + h - 0.06, A.z);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    parent.add(new THREE.Mesh(g, M.railGlass));
    // bottom shoe channel along each run
    for (let i = 0; i < P.length - 1; i++) {
      const A = P[i], B = P[i + 1], d = B.clone().sub(A), L = d.length();
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, L + 0.035), M.frame);
      shoe.position.copy(A).add(B).multiplyScalar(0.5); shoe.position.y -= 0.12;
      shoe.rotation.order = 'YXZ'; shoe.rotation.y = Math.atan2(d.x, d.z); shoe.rotation.x = -Math.atan2(d.y, Math.hypot(d.x, d.z));
      parent.add(shoe);
    }
    // posts: corners plus intermediate ones, each a slim vertical bar from shoe to handrail
    const post = (Q) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, h + 0.12, 0.04), M.frame);
      m.position.set(Q.x, Q.y - 0.12 + (h + 0.12) / 2, Q.z); m.castShadow = true; parent.add(m);
    };
    P.forEach(post);
    for (let i = 0; i < P.length - 1; i++) {
      const L = P[i].distanceTo(P[i + 1]), n = Math.floor(L / 1.2);
      for (let k = 1; k <= n; k++) { const f = k / (n + 1); if (L * f > 0.3 && L * (1 - f) > 0.3) post(P[i].clone().lerp(P[i + 1], f)); }
    }
  }
  // handrail: one tube through all points
  const path = new THREE.CurvePath();
  const top = P.map((p) => p.clone().add(new THREE.Vector3(0, h, 0)));
  for (let i = 0; i < top.length - 1; i++) path.add(new THREE.LineCurve3(top[i], top[i + 1]));
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 24 * top.length, wall ? 0.022 : 0.027, 12, false), wall ? M.steel : M.woodDark);
  tube.castShadow = true; parent.add(tube);
  for (const e of [top[0], top[top.length - 1]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(wall ? 0.024 : 0.03, 12, 8), tube.material); c.position.copy(e); parent.add(c); }
  if (wall) {   // brackets to the wall every ~0.9 m
    for (let i = 0; i < P.length - 1; i++) {
      const L = P[i].distanceTo(P[i + 1]), n = Math.max(2, Math.ceil(L / 0.9));
      for (let k = 0; k <= n; k++) { const Q = P[i].clone().lerp(P[i + 1], k / n); const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.015), M.steel); m.position.set(Q.x, Q.y + h - 0.05, Q.z); m.rotation.y = Math.PI / 2; parent.add(m); }
    }
  }
}

// ------------------------------------------------------------------ bay window (double height)
function bayWindow(parent) {
  const x1 = 760, x2 = 1080, zo = -60, zi = 0, y0 = LV.sunk + 0.3, y1 = LV.roof - 0.25;
  parent.add(box(x1 - 10, zo - 4, x2 + 10, zi, y1, y1 + 0.3, M.fascia));            // hood
  parent.add(box(x1, zo, x2, 22, LV.sunk, y0 + 0.15, M.plaster));                     // window seat
  parent.add(box(x1 + 4, zo + 4, x2 - 4, 18, y0 + 0.15, y0 + 0.22, M.cushion));
  parent.add(box(x1 - 10, zo - 4, x1, zi, LV.sunk, y1, M.frame));
  parent.add(box(x2, zo - 4, x2 + 10, zi, LV.sunk, y1, M.frame));
  const front = box(x1, zo - 2, x2, zo, y0 + 0.15, y1, M.glassDark); front.castShadow = false; parent.add(front);
  for (let x = x1; x <= x2; x += 80) parent.add(box(x - 2, zo - 4, x + 2, zo + 2, y0 + 0.15, y1, M.frame));
  for (const y of [LANDING_Y, LV.ff - 0.05, (LV.ff + LV.roof) / 2 + 0.3]) parent.add(box(x1, zo - 4, x2, zo + 2, y - 0.03, y + 0.03, M.frame));
}

// ------------------------------------------------------------------ gables
function gable(gd, parent) {
  const x1 = gd.x1 * S, x2 = gd.x2 * S, xm = (x1 + x2) / 2, half = (x2 - x1) / 2;
  const base = LV.roof, rise = gd.rise, over = gd.over * S;
  const zb = gd.zBack * S - over, zf = gd.zFront * S + over, depth = zf - zb;
  const ang = Math.atan2(rise, half);
  const slope = Math.hypot(half, rise) + over / Math.cos(ang);
  const th = 0.12;
  const mats = [M.fascia, M.fascia, M.roof, M.soffit, M.fascia, M.fascia];
  for (const sgn of [-1, 1]) {
    const geo = new THREE.BoxGeometry(slope, th, depth);
    worldUV(geo);
    const m = new THREE.Mesh(geo, mats);
    m.castShadow = m.receiveShadow = true;
    // centre of the plane: halfway between eave tip and ridge, raised by th/2 along normal
    const ex = xm + sgn * (half + over), ey = base - over * Math.tan(ang);
    const cx = (ex + xm) / 2, cy = (ey + base + rise) / 2;
    m.rotation.z = sgn * -ang;
    m.position.set(cx + sgn * Math.sin(ang) * th / 2, cy + Math.cos(ang) * th / 2, (zb + zf) / 2);
    parent.add(m);
  }
  // ridge cap
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, depth), M.fascia);
  cap.position.set(xm, base + rise + 0.1, (zb + zf) / 2); parent.add(cap);
  // gable end walls
  const tri = (inset) => {
    const s = new THREE.Shape();
    s.moveTo(x1 + inset - xm, 0); s.lineTo(x2 - inset - xm, 0); s.lineTo(0, rise - inset * Math.tan(ang) * 1.1); s.closePath();
    return s;
  };
  const extr = (shape, d, mat, z) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    worldUV(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(xm, base, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  extr(tri(0), 0.22, M.plaster, gd.zBack * S);                       // back gable
  extr(tri(0), 0.12, M.slats, gd.zFront * S - 0.22);                 // timber slat backing
  if (gd.glassFront) {
    const gl = extr(tri(0.55), 0.03, M.glassDark, gd.zFront * S - 0.02); gl.castShadow = false;
    // mullions
    const n = 5;
    for (let i = 1; i < n; i++) {
      const xx = x1 + 0.55 + ((x2 - x1 - 1.1) * i) / n;
      const hh = (rise - 0.55 * Math.tan(ang) * 1.1) * (1 - Math.abs(xx - xm) / (half - 0.55));
      if (hh <= 0.05) continue;
      const mu = new THREE.Mesh(new THREE.BoxGeometry(0.05, hh, 0.06), M.frame);
      mu.position.set(xx, base + hh / 2, gd.zFront * S + 0.02); parent.add(mu);
    }
    const tr = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1 - 1.1, 0.06, 0.06), M.frame);
    tr.position.set(xm, base + 0.03, gd.zFront * S + 0.02); parent.add(tr);
  }
}

// ------------------------------------------------------------------ public
export function buildHouse() {
  const house = new THREE.Group();
  const g0 = new THREE.Group(), g1 = new THREE.Group(), roof = new THREE.Group();
  g0.name = 'GF'; g1.name = 'FF'; roof.name = 'Roof';
  house.add(g0, g1, roof);

  // plinth + GF
  slabs(PL.GF_PLINTH, LV.gf, LV.gf, M.plaster, g0);
  slabs([[PL.SUNKEN[0], 0, PL.SUNKEN[2], PL.SUNKEN[3]]], LV.sunk, LV.sunk, M.plaster, g0);
  g0.add(box(746, 309, 1141, 359, LV.sunk, LV.sunk + (LV.gf - LV.sunk) / 2, M.tile));       // steps into family living
  g0.add(box(1051, 309, 1141, 334, LV.sunk, LV.gf, M.tile));
  g0.add(box(-2, -2, 1607, 1289, -0.02, 0.08, M.plinth, { cast: false }));                      // dark plinth band
  for (const [z0, z1, y] of [[1287, 1316, 0.3], [1316, 1345, 0.15]]) g0.add(box(856, z0, 1605, z1, 0, y, M.stone));
  for (const wd of PL.GF_WALLS) buildWall(wd, LV.gf, LV.ff, g0, 0);
  floors(0, g0);
  downlights(0, g0);
  stair(g0);
  for (const c of PL.COLUMNS) g0.add(box(c[0], c[1], c[2], c[3], c[4], c[5], M.plaster));
  bayWindow(g0);

  // FF
  slabs(PL.FF_SLAB, LV.ff, LV.slab, M.plaster, g1, M.ceiling);
  for (const wd of PL.FF_WALLS) buildWall(wd, LV.ff, LV.roof, g1, LV.ff);
  floors(1, g1);
  downlights(1, g1);
  for (const r of PL.RAILS) rail(r, r[4] > 3 ? g1 : g0);
  railPath(PL.STAIR_RAIL, g0);
  for (const w of PL.WALL_RAILS) railPath(w, g0, { glass: false, h: 0.9, wall: true });
  // balcony: planter with hedge + glass rail
  g1.add(box(612, 1240, 1605, 1287, LV.ff, LV.ff + 0.42, M.plaster));
  g1.add(box(616, 1244, 1601, 1283, LV.ff + 0.42, LV.ff + 0.78, M.hedge));
  rail([612, 1238, 846, 1238, LV.ff, LV.ff], g1);
  rail([878, 1238, 1605, 1238, LV.ff, LV.ff], g1);
  rail([1594, 1115, 1594, 1238, LV.ff, LV.ff], g1);

  // roof
  slabs(PL.ROOF_SLAB, LV.roof, LV.slab, M.plaster, roof, M.ceiling);
  for (const p of PL.PARAPETS) roof.add(box(p[0], p[1], p[2], p[3], LV.roof, LV.roof + 0.6, M.plaster));
  for (const gd of PL.GABLES) gable(gd, roof);
  for (const p of PL.PIERS) g0.add(box(p[0], p[1], p[2], p[3], p[4], p[5], M.slate));
  for (const f of PL.FRAMES) roof.add(box(f[0], f[1], f[2], f[3], f[4], f[5], M.plaster));
  roof.add(box(600, 790, 800, 960, LV.roof, LV.roof + 1.3, M.slate));                       // lift machine room

  return { house, g0, g1, roof };
}
