// Role D, Interior Furnisher.
// Furniture placed on the plan symbols (beds, sofas, dining, kitchens, toilets, pooja).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, artTexture } from './materials.js';
import { box, S } from './builder.js';
import { LV } from './plan.js';

const G = LV.gf, F = LV.ff;

// rounded box in plan cm (x,z) and metres (y); radius r in cm
function rbox(x1, z1, x2, z2, y0, y1, mat, r = 2.5) {
  const w = (x2 - x1) * S, d = (z2 - z1) * S, h = y1 - y0;
  const rad = Math.min(r * S, w / 2 - 0.001, d / 2 - 0.001, h / 2 - 0.001);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.max(0.002, rad)), mat);
  m.position.set(((x1 + x2) / 2) * S, (y0 + y1) / 2, ((z1 + z2) / 2) * S);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function cyl(x, z, y0, h, r, mat, seg = 20, rTop) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop ?? r, r, h, seg), mat);
  m.position.set(x * S, y0 + h / 2, z * S);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function ball(x, z, y, r, mat, sy = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), mat);
  m.position.set(x * S, y, z * S); m.scale.y = sy;
  m.castShadow = true;
  return m;
}

export function plant(x, z, y, s = 1, g) {
  g.add(cyl(x, z, y, 0.38 * s, 0.17 * s, M.pot, 16, 0.2 * s));
  g.add(ball(x, z, y + 0.62 * s, 0.3 * s, M.leaf));
  g.add(ball(x + 10 * s, z - 6 * s, y + 0.88 * s, 0.22 * s, M.leafDark));
  g.add(ball(x - 8 * s, z + 7 * s, y + 0.8 * s, 0.2 * s, M.leaf));
}

function palm(x, z, y, h, g) {
  const trunk = cyl(x, z, y, h, 0.09, M.trunk, 8, 0.07); g.add(trunk);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.22), M.leaf);
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(x * S + Math.cos(a) * 0.45, y + h - 0.1, z * S + Math.sin(a) * 0.45);
    leaf.rotation.set(0, -a, -0.45);
    leaf.castShadow = true;
    g.add(leaf);
  }
}

// bed with headboard on side 'n' (low z), 's' (high z)
function bed(x1, z1, x2, z2, y, g) {
  g.add(rbox(x1, z1, x2, z2, y + 0.08, y + 0.32, M.woodDark, 1.5));
  g.add(rbox(x1 + 6, z1 + 6, x2 - 6, z2 - 6, y, y + 0.08, M.black, 1));
  g.add(rbox(x1 + 3, z1 + 8, x2 - 3, z2 - 3, y + 0.32, y + 0.56, M.bedding, 6));
  // headboard stays below the 90 cm window sill: the bedroom beds sit against the rear wall between two W2 windows
  g.add(rbox(x1 - 6, z1 - 6, x2 + 6, z1 + 4, y, y + 0.86, M.fabricDark, 3));
  const w = (x2 - x1) / 2;
  g.add(rbox(x1 + 10, z1 + 12, x1 + w - 5, z1 + 45, y + 0.55, y + 0.7, M.bedding, 6));
  g.add(rbox(x1 + w + 5, z1 + 12, x2 - 10, z1 + 45, y + 0.55, y + 0.7, M.bedding, 6));
  g.add(rbox(x1 + 22, z1 + 30, x1 + w + 10, z1 + 52, y + 0.56, y + 0.74, M.cushion, 6));
  g.add(rbox(x1, z2 - 62, x2, z2 - 1, y + 0.33, y + 0.585, M.throw, 3));
  for (const [a, b] of [[x1 - 50, x1 - 8], [x2 + 8, x2 + 50]]) {
    g.add(rbox(a, z1 + 2, b, z1 + 42, y, y + 0.5, M.woodDark, 1.5));
    g.add(cyl((a + b) / 2, z1 + 22, y + 0.5, 0.03, 0.06, M.brass, 16));
    g.add(cyl((a + b) / 2, z1 + 22, y + 0.53, 0.14, 0.015, M.brass, 8));
    g.add(cyl((a + b) / 2, z1 + 22, y + 0.66, 0.2, 0.12, M.lampWarm, 24, 0.09));   // low lamp, under the sill
  }
}
function wardrobe(x1, z1, x2, z2, y, g) {
  g.add(rbox(x1, z1, x2, z2, y, y + 2.25, M.woodDark, 1));
  const horiz = x2 - x1 > z2 - z1;
  const n = Math.max(2, Math.round((horiz ? x2 - x1 : z2 - z1) / 50));
  for (let i = 1; i < n; i++) {
    const p = (horiz ? x1 : z1) + (i * (horiz ? x2 - x1 : z2 - z1)) / n;
    g.add(horiz ? box(p - 0.6, z1 - 0.5, p + 0.6, z2 + 0.5, y + 0.05, y + 2.2, M.black)
      : box(x1 - 0.5, p - 0.6, x2 + 0.5, p + 0.6, y + 0.05, y + 2.2, M.black));
  }
}
// sofa: back on side ('n','s','w','e')
function sofa(x1, z1, x2, z2, y, back, g, mat = M.fabric) {
  g.add(rbox(x1, z1, x2, z2, y + 0.06, y + 0.3, mat, 3));
  g.add(rbox(x1 + 2, z1 + 2, x2 - 2, z2 - 2, y + 0.3, y + 0.44, mat, 5));
  for (const [dx, dz] of [[4, 4], [x2 - x1 - 4, 4], [4, z2 - z1 - 4], [x2 - x1 - 4, z2 - z1 - 4]]) g.add(cyl(x1 + dx, z1 + dz, y, 0.06, 0.02, M.black, 8));
  const t = 20;
  const r = { n: [x1, z1, x2, z1 + t], s: [x1, z2 - t, x2, z2], w: [x1, z1, x1 + t, z2], e: [x2 - t, z1, x2, z2] }[back];
  g.add(rbox(r[0], r[1], r[2], r[3], y + 0.3, y + 0.84, mat, 6));
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const along = back === 'n' || back === 's';
  for (const o of [-0.25, 0.25]) {
    const px = along ? cx + (x2 - x1) * o : (back === 'w' ? x1 + 28 : x2 - 28);
    const pz = along ? (back === 'n' ? z1 + 27 : z2 - 27) : cz + (z2 - z1) * o;
    const hx = along ? 20 : 7, hz = along ? 7 : 20;   // thin back cushions leaning on the backrest
    g.add(rbox(px - hx, pz - hz, px + hx, pz + hz, y + 0.42, y + 0.8, M.cushion, 5));
  }
}
function table(x1, z1, x2, z2, y, h, g, top = M.woodMid) {
  g.add(rbox(x1, z1, x2, z2, y + h - 0.045, y + h, top, 1.2));
  for (const [x, z] of [[x1 + 5, z1 + 5], [x2 - 5, z1 + 5], [x1 + 5, z2 - 5], [x2 - 5, z2 - 5]])
    g.add(rbox(x - 2, z - 2, x + 2, z + 2, y, y + h - 0.045, M.black, 0.6));
}
function chair(x, z, y, g, mat = M.fabric) {
  g.add(rbox(x - 22, z - 22, x + 22, z + 22, y + 0.4, y + 0.49, mat, 3));
  for (const [dx, dz] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) g.add(rbox(x + dx - 1.5, z + dz - 1.5, x + dx + 1.5, z + dz + 1.5, y, y + 0.4, M.black, 0.5));
}
function wc(x, z, y, g) {
  g.add(cyl(x, z, y, 0.4, 0.19, M.ceramic, 20, 0.2));
  g.add(box(x - 18, z - 30, x + 18, z - 14, y + 0.4, y + 0.8, M.ceramic));
}
function vanity(x1, z1, x2, z2, y, g, mirrorSide) {
  g.add(box(x1, z1, x2, z2, y, y + 0.82, M.woodDark));
  g.add(box(x1, z1, x2, z2, y + 0.82, y + 0.86, M.granite));
  g.add(cyl((x1 + x2) / 2, (z1 + z2) / 2, y + 0.86, 0.12, 0.2, M.ceramic, 20));
  if (mirrorSide) {
    const [a, b, c, d] = mirrorSide;
    g.add(box(a, b, c, d, y + 1.05, y + 1.85, M.mirror));
  }
}
function shower(x1, z1, x2, z2, y, g) {
  const p = box(x1, z1, x2, z2, y, y + 2.0, M.railGlass); p.castShadow = false; g.add(p);
}
function tv(x1, z1, x2, z2, y, g) { g.add(box(x1, z1, x2, z2, y, y + 0.68, M.tv)); }

function toilet1(y, g) {   // 446-624 x 22-240
  // vanity and mirror on the side wall: the rear wall carries the V ventilator over the shower
  vanity(448, 80, 498, 150, y, g, [446, 88, 448, 142]);
  wc(590, 205, y, g);
  shower(523, 143, 620, 145, y, g);
  g.add(cyl(570, 60, y + 1.9, 0.05, 0.13, M.steel));
}
function toilet2(y, g) {   // 1343-1583 x 476-678
  vanity(1346, 612, 1405, 676, y, g, [1355, 677, 1398, 679]);
  wc(1440, 656, y, g);
  shower(1488, 480, 1490, 676, y, g);
  g.add(cyl(1540, 580, y + 1.9, 0.05, 0.13, M.steel));
}
function bedroomL(y, g) {
  bed(146, 28, 297, 227, y, g);
  wardrobe(24, 368, 335, 406, y, g);
  wardrobe(446, 412, 620, 438, y, g);
  chair(360, 120, y, g, M.cushion);
  plant(60, 360, y, 0.8, g);
}
function bedroomR(y, g) {
  bed(1293, 28, 1448, 227, y, g);
  wardrobe(1330, 412, 1581, 454, y, g);
  wardrobe(1165, 478, 1222, 676, y, g);
  chair(1215, 110, y, g, M.cushion);
  plant(1545, 360, y, 0.8, g);
}

export function furnish(g0, g1) {
  // ---------------- GROUND FLOOR
  bedroomL(G, g0); toilet1(G, g0);
  bedroomR(G, g0); toilet2(G, g0);

  // family living (sunken)
  const y = LV.sunk;
  sofa(754, 40, 800, 330, y, 'w', g0);
  sofa(800, 28, 950, 74, y, 'n', g0);
  sofa(800, 290, 950, 336, y, 's', g0);
  table(850, 140, 910, 260, y, 0.4, g0, M.granite);
  g0.add(box(760, 80, 1000, 285, y, y + 0.008, M.rug));
  g0.add(box(1100, 100, 1139, 250, y, y + 0.45, M.woodDark));
  tv(1132, 110, 1138, 240, y + 0.9, g0);
  for (let i = 0; i < 7; i++) { const x = 762 + i * 42; g0.add(box(x - 10, 364, x + 10, 384, G, G + 0.32, M.pot)); g0.add(ball(x, 374, G + 0.45, 0.13, M.leaf)); }

  // living
  sofa(1110, 900, 1165, 1086, G, 'w', g0);
  sofa(1520, 900, 1575, 1086, G, 'e', g0);
  sofa(1165, 1034, 1300, 1086, G, 's', g0, M.fabricDark);
  sofa(1388, 1034, 1520, 1086, G, 's', g0, M.fabricDark);
  table(1185, 945, 1305, 990, G, 0.4, g0, M.granite);
  table(1375, 945, 1495, 990, G, 0.4, g0, M.granite);
  g0.add(box(1170, 880, 1515, 1030, G, G + 0.008, M.rug));
  g0.add(box(1290, 702, 1460, 742, G, G + 0.45, M.woodDark));
  tv(1310, 702, 1440, 706, G + 1.0, g0);
  plant(1555, 735, G, 1, g0);   // TV-wall corner only; the passage-side corner stays clear for the entry

  // dining
  table(346, 590, 606, 690, G, 0.76, g0);
  for (const x of [386, 449, 511, 571]) { chair(x, 562, G, g0); chair(x, 718, G, g0); }
  for (const x of [400, 476, 552]) {
    g0.add(box(x - 0.4, 640 - 0.4, x + 0.4, 640 + 0.4, 2.7, LV.ff - LV.slab, M.black, { cast: false }));
    g0.add(cyl(x, 640, 2.48, 0.22, 0.17, M.black, 24, 0.05));
    g0.add(cyl(x, 640, 2.47, 0.012, 0.15, M.lampWarm, 24));
  }
  g0.add(box(279, 826, 496, 856, G, G + 1.0, M.cabinet));
  g0.add(box(275, 822, 500, 856, G + 1.0, G + 1.05, M.granite));

  // wash area + courtyard
  vanity(145, 430, 250, 476, G, g0, [160, 429, 235, 431]);
  g0.add(box(150, 790, 215, 850, G, G + 0.85, M.ceramic));   // utility sink in the corner, clear of the sliding door's open half
  palm(70, 530, G, 2.6, g0); palm(75, 680, G, 3.4, g0); palm(95, 605, G, 2.2, g0);   // between the taller palms, fronds clear of the service door to the work kitchen
  for (const z of [470, 600, 700]) g0.add(ball(95, z, G + 0.2, 0.25, M.leafDark, 0.6));

  // main kitchen
  g0.add(box(245, 1205, 590, 1265, G, G + 0.86, M.cabinet));
  g0.add(box(245, 1200, 590, 1265, G + 0.86, G + 0.9, M.granite));
  g0.add(box(530, 1000, 590, 1205, G, G + 0.86, M.cabinet));
  g0.add(box(525, 1000, 590, 1205, G + 0.86, G + 0.9, M.granite));
  g0.add(box(388, 1218, 448, 1252, G + 0.9, G + 0.92, M.black));
  g0.add(box(540, 1045, 580, 1105, G + 0.88, G + 0.905, M.steel));
  g0.add(box(255, 1125, 325, 1195, G, G + 1.85, M.steel));
  table(300, 980, 380, 1080, G, 0.76, g0, M.woodMid);
  chair(270, 1005, G, g0); chair(270, 1055, G, g0);

  // work kitchen
  // counter starts past the swing of the service door (x30-110 on the z856 wall)
  g0.add(box(22, 960, 82, 1265, G, G + 0.86, M.cabinet));
  g0.add(box(22, 960, 86, 1265, G + 0.86, G + 0.9, M.granite));
  g0.add(box(82, 1205, 223, 1265, G, G + 0.86, M.cabinet));
  g0.add(box(82, 1200, 223, 1265, G + 0.86, G + 0.9, M.granite));
  g0.add(box(30, 1080, 75, 1145, G + 0.9, G + 0.92, M.black));
  g0.add(box(115, 1215, 170, 1255, G + 0.88, G + 0.905, M.steel));

  // pooja
  g0.add(box(625, 975, 690, 1070, G, G + 0.8, M.woodDark));
  g0.add(box(630, 1000, 660, 1045, G + 0.8, G + 1.4, M.brass));
  g0.add(cyl(702, 1022, G, 0.55, 0.06, M.brass, 12, 0.03));
  g0.add(cyl(702, 1022, G + 0.55, 0.03, 0.09, M.brass, 16));
  g0.add(ball(702, 1022, G + 0.62, 0.025, M.flame, 1.8));
  const glow = new THREE.PointLight(0xffaa55, 1.2, 3, 1.5); glow.position.set(7.02, G + 0.8, 10.22); g0.add(glow);

  // passage + sit-out + planter court
  chair(1380, 1190, G, g0, M.ceramic); chair(1500, 1190, G, g0, M.ceramic);
  table(1418, 1170, 1462, 1210, G, 0.45, g0, M.ceramic);
  plant(905, 1240, G, 1.2, g0); plant(1550, 1150, G, 1, g0);
  for (const [x, z, s] of [[650, 1160, 0.5], [720, 1200, 0.6], [790, 1150, 0.45], [680, 1235, 0.4], [800, 1230, 0.5]]) g0.add(ball(x, z, G + s * 0.6, s, M.leaf, 0.8));

  // ---------------- FIRST FLOOR
  bedroomL(F, g1); toilet1(F, g1);
  bedroomR(F, g1); toilet2(F, g1);

  // bedroom 5 + toilet 5
  bed(1145, 706, 1298, 900, F, g1);
  wardrobe(935, 849, 994, 1090, F, g1);
  wardrobe(1520, 964, 1581, 1090, F, g1);
  chair(1360, 780, F, g1, M.cushion);
  vanity(1440, 702, 1510, 752, F, g1, [1450, 701, 1500, 703]);
  wc(1555, 770, F, g1);
  shower(1523, 820, 1525, 938, F, g1);

  // upper living
  sofa(300, 470, 345, 700, F, 'w', g1);
  sofa(345, 700, 480, 745, F, 's', g1);
  table(375, 540, 455, 630, F, 0.4, g1, M.granite);
  g1.add(box(350, 470, 480, 690, F, F + 0.008, M.rug));
  chair(490, 600, F, g1, M.cushion);   // facing the sofa across the coffee table, clear of the walk to the ledge
  for (let z = 440; z < 850; z += 45) g1.add(ball(197, z, F + 0.35, 0.28, M.hedge, 0.8));
  g1.add(box(140, 428, 255, 856, F, F + 0.25, M.plaster));

  // terrace: pergola, seating, plants
  for (let x = 150; x <= 470; x += 32) g1.add(box(x, 878, x + 6, 1090, 6.25, 6.45, M.frame));
  for (const [x, z] of [[150, 1085], [470, 1085]]) g1.add(box(x, z - 6, x + 8, z + 4, F, 6.45, M.frame));
  g1.add(box(140, 1080, 480, 1092, 6.25, 6.45, M.frame));
  chair(260, 980, F, g1, M.ceramic); chair(360, 980, F, g1, M.ceramic);
  table(285, 1010, 335, 1060, F, 0.45, g1, M.ceramic);
  plant(60, 1230, F, 1.3, g1); plant(550, 1230, F, 1.2, g1); plant(60, 920, F, 1, g1);

  // lobby + balcony
  plant(640, 1060, F, 1, g1);
  g1.add(box(700, 1060, 800, 1090, F, F + 0.45, M.woodMid));
  chair(700, 1180, F, g1, M.ceramic); chair(790, 1180, F, g1, M.ceramic);
}

// ------------------------------------------------------------------ v2 detail layer
// Sheer curtain pair at a window [a,b] (cm along the wall). axis 'x' = wall along x at z = w,
// axis 'z' = wall along z at x = w. inward = +1/-1 toward the room.
function curtains(axis, a, b, w, inward, y, g) {
  const rod = axis === 'x' ? box(a - 25, w + inward * 9 - 1, b + 25, w + inward * 9 + 1, y + 2.6, y + 2.63, M.black) : box(w + inward * 9 - 1, a - 25, w + inward * 9 + 1, b + 25, y + 2.6, y + 2.63, M.black);
  g.add(rod);
  for (const [p0, p1] of [[a - 22, a + 28], [b - 28, b + 22]]) {
    const width = (p1 - p0) * S, H = 2.55;
    const geo = new THREE.PlaneGeometry(width, H, 40, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / width) * Math.PI * 9) * 0.035);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M.curtain);
    const c = (p0 + p1) / 2 * S, off = (w + inward * 7) * S;
    if (axis === 'x') m.position.set(c, y + 0.05 + H / 2, off);
    else { m.position.set(off, y + 0.05 + H / 2, c); m.rotation.y = Math.PI / 2; }
    g.add(m);
  }
}
function art(axis, a, b, w, inward, y0, y1, palette, g) {
  const tex = artTexture(palette);
  const frame = axis === 'x' ? box(a, w, b, w + inward * 3, y0, y1, M.black) : box(w, a, w + inward * 3, b, y0, y1, M.black);
  g.add(frame);
  const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  const L = (b - a - 6) * S, H = y1 - y0 - 0.06;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(L, H), pm);
  const c = ((a + b) / 2) * S, off = (w + inward * 3.2) * S;
  if (axis === 'x') { p.position.set(c, (y0 + y1) / 2, off); if (inward < 0) p.rotation.y = Math.PI; }
  else { p.position.set(off, (y0 + y1) / 2, c); p.rotation.y = inward > 0 ? Math.PI / 2 : -Math.PI / 2; }
  g.add(p);
}
function floorLamp(x, z, y, g) {
  g.add(cyl(x, z, y, 0.03, 0.16, M.black, 24));
  g.add(cyl(x, z, y + 0.03, 1.45, 0.012, M.black, 8));
  g.add(cyl(x, z, y + 1.42, 0.3, 0.2, M.lampWarm, 24, 0.16));
}
// warm LED cove: emissive strips inset from a room rectangle, just under the ceiling
function cove(x1, z1, x2, z2, yc, g) {
  const i = 30, t = 3, y0 = yc - 0.05, y1 = yc - 0.035;
  for (const r of [[x1 + i, z1 + i, x2 - i, z1 + i + t], [x1 + i, z2 - i - t, x2 - i, z2 - i], [x1 + i, z1 + i, x1 + i + t, z2 - i], [x2 - i - t, z1 + i, x2 - i, z2 - i]])
    g.add(box(r[0], r[1], r[2], r[3], y0, y1, M.lampWarm, { cast: false }));
}

export function details(g0, g1) {
  const P1 = ['#e9e1d3', '#c47d4f', '#2f4a52', '#d9b36c', '#6d7f6a'];
  const P2 = ['#dfe3e2', '#1f2a33', '#9fb3b8', '#c9a27a', '#7a5a46'];
  const yG = LV.ff - LV.slab, yF = LV.roof - LV.slab;
  for (const [y, g] of [[G, g0], [F, g1]]) {
    // bedroom L: back windows + side W3, art above headboard
    curtains('x', 40, 160, 22, 1, y, g); curtains('x', 300, 415, 22, 1, y, g); curtains('z', 150, 300, 22, 1, y, g);
    art('x', 180, 265, 22, 1, y + 1.3, y + 1.85, y === G ? P1 : P2, g);
    // bedroom R
    curtains('x', 1190, 1310, 22, 1, y, g); curtains('x', 1440, 1560, 22, 1, y, g); curtains('z', 170, 320, 1583, -1, y, g);
    art('x', 1330, 1410, 22, 1, y + 1.3, y + 1.85, y === G ? P2 : P1, g);
  }
  // living
  curtains('x', 1165, 1315, 1093, -1, G, g0); curtains('x', 1400, 1545, 1093, -1, G, g0); curtains('z', 760, 1070, 1583, -1, G, g0);
  art('z', 930, 1060, 1101, 1, G + 1.3, G + 2.1, P1, g0);
  floorLamp(1495, 735, G, g0);
  cove(1101, 700, 1583, 1093, yG, g0);
  // family living + dining
  art('x', 455, 610, 460, 1, G + 1.2, G + 2.0, P2, g0);   // dining face of the stepped dressing wall
  // bedroom 5
  curtains('x', 990, 1350, 1093, -1, F, g1);
  art('x', 1170, 1275, 700, 1, F + 1.35, F + 1.9, P1, g1);
  // upper living
  cove(279, 428, 646, 856, yF, g1);
  floorLamp(320, 735, F, g1);
  furnishMore(g0, g1);
}

// ------------------------------------------------------------------ fit-out pass: kitchens,
// dressing tables, rugs, hall planters, lobby console, balcony and terrace loungers.
function upper(x1, z1, x2, z2, y, g) {          // wall cabinet with handle-less shadow gap
  g.add(rbox(x1, z1, x2, z2, y + 1.5, y + 2.2, M.cabinet, 0.8));
  g.add(box(x1 + 1, z1 + 1, x2 - 1, z2 - 1, y + 1.47, y + 1.5, M.lampWarm, { cast: false }));   // under-cabinet LED
}
function dresser(x1, z1, x2, z2, y, g, mirror) {
  g.add(rbox(x1, z1, x2, z2, y + 0.1, y + 0.76, M.woodMid, 1));
  for (const [dx, dz] of [[3, 3], [x2 - x1 - 3, 3], [3, z2 - z1 - 3], [x2 - x1 - 3, z2 - z1 - 3]]) g.add(cyl(x1 + dx, z1 + dz, y, 0.1, 0.012, M.black, 8));
  g.add(box(mirror[0], mirror[1], mirror[2], mirror[3], y + 1.0, y + 1.85, M.mirror));
  g.add(cyl((x1 + x2) / 2 - 10, (z1 + z2) / 2, y + 0.76, 0.02, 0.05, M.brass, 16));
}
function lounger(x, z, y, g, rot = 0) {
  const grp = new THREE.Group();
  grp.add(rbox(-30, -90, 30, 60, 0.08, 0.32, M.woodDark, 2));
  grp.add(rbox(-28, -88, 28, 58, 0.32, 0.42, M.fabric, 4));
  const back = rbox(-28, 0, 28, 8, 0, 0.6, M.fabric, 3);
  back.position.set(0, y + 0.55, -0.8); back.rotation.x = -0.6; grp.add(back);
  grp.children.slice(0, 2).forEach((m) => { m.position.y += y; });
  grp.position.set(x * S, 0, z * S); grp.rotation.y = rot;
  g.add(grp);
}
function furnishMore(g0, g1) {
  // main kitchen: wall cabinets on the side run, chimney hood over the hob, breakfast pendants
  upper(555, 1000, 590, 1200, G, g0);   // 35 cm deep wall units
  g0.add(rbox(380, 1225, 456, 1265, G + 1.65, G + 1.75, M.steel, 1));
  g0.add(box(405, 1245, 431, 1265, G + 1.75, LV.ff - LV.slab, M.steel));
  for (const z of [1005, 1055]) {
    g0.add(box(339.5, z - 0.5, 340.5, z + 0.5, G + 1.95, LV.ff - LV.slab, M.black, { cast: false }));
    g0.add(cyl(340, z, G + 1.8, 0.16, 0.11, M.black, 20, 0.03));
    g0.add(cyl(340, z, G + 1.795, 0.01, 0.1, M.lampWarm, 20));
  }
  // work kitchen: wall cabinets either side of the KW window
  upper(22, 1150, 57, 1265, G, g0);   // only past the KW window; the door end stays open
  for (const [y, g] of [[G, g0], [F, g1]]) {
    // bedroom L / R rugs and dressing tables with mirrors
    g.add(box(120, 235, 330, 345, y, y + 0.01, M.rug, { cast: false }));
    g.add(box(1270, 235, 1475, 345, y, y + 0.01, M.rug, { cast: false }));
    dresser(588, 280, 622, 375, y, g, [622, 290, 624, 365]);
    dresser(1235, 630, 1305, 676, y, g, [1245, 676, 1295, 678]);
  }
  // bedroom 5 rug, lift lobby console with mirror and art
  g1.add(box(1110, 905, 1335, 1020, F, F + 0.01, M.rug, { cast: false }));
  g1.add(rbox(612, 985, 650, 1065, F + 0.1, F + 0.82, M.woodDark, 1));
  g1.add(box(612, 990, 614, 1060, F + 1.1, F + 1.9, M.mirror));
  plant(632, 1075, F + 0.82, 0.45, g1);
  // balcony: two chairs and a side table at the east end (150 cm deep, no room for loungers)
  chair(1430, 1175, F, g1, M.cushion); chair(1535, 1175, F, g1, M.cushion);
  table(1468, 1160, 1496, 1190, F, 0.45, g1, M.ceramic);
  // terrace: loungers and big planters
  lounger(150, 1175, F, g1, Math.PI); lounger(225, 1175, F, g1, Math.PI);
  plant(300, 1235, F, 1.1, g1);
}
