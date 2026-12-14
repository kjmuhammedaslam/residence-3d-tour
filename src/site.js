// Role C (continued): site and landscaping from the reference. Lawn, wet stone driveway,
// white compound wall, bollards, shrubs, and a dense misty tree line.
import * as THREE from 'three';
import { M } from './materials.js';
import { box, S } from './builder.js';

let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export function buildSite() {
  const g = new THREE.Group();
  // lawn: subdivided plane with large-scale tint variation in vertex colours
  const geo = new THREE.PlaneGeometry(400, 400, 160, 160);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const wave = (x, y) => Math.sin(x * 0.11) * Math.cos(y * 0.13) + Math.sin(x * 0.037 + y * 0.051) * 0.8 + Math.sin(y * 0.29 - x * 0.21) * 0.35;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, uv.getX(i) * 400, uv.getY(i) * 400);
    const v = 0.86 + wave(pos.getX(i), pos.getY(i)) * 0.07 + (rnd() - 0.5) * 0.04;
    cols[i * 3] = v * 0.97; cols[i * 3 + 1] = v; cols[i * 3 + 2] = v * 0.9;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const ground = new THREE.Mesh(geo, M.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(8, -0.01, 14);
  ground.receiveShadow = true;
  g.add(ground);

  // driveway and paths (cm)
  g.add(box(860, 1345, 1660, 3100, 0, 0.025, M.drive, { cast: false }));
  for (const x of [848, 1660]) g.add(box(x, 1345, x + 12, 3100, 0, 0.05, M.stone, { cast: false }));   // kerb edging
  g.add(box(-300, 1345, 860, 1460, 0, 0.02, M.drive, { cast: false }));
  for (let z = 1500; z < 3000; z += 300) g.add(box(400, z, 520, z + 110, 0, 0.02, M.drive, { cast: false }));

  // compound wall: x -1100..2700, z -900..3150, gate 950..1580
  const H = 1.7;
  const wall = (x1, z1, x2, z2) => {
    g.add(box(x1, z1, x2, z2, 0, H, M.plaster));
    g.add(box(x1 - 3, z1 - 3, x2 + 3, z2 + 3, H, H + 0.06, M.fascia));
  };
  wall(-1100, 3130, 950, 3155); wall(1580, 3130, 2700, 3155);
  wall(-1100, -900, -1075, 3155); wall(2675, -900, 2700, 3155); wall(-1100, -925, 2700, -900);
  for (const x of [900, 1580]) g.add(box(x, 3110, x + 50, 3175, 0, 2.1, M.slate));
  for (let x = 960; x < 1570; x += 14) g.add(box(x, 3138, x + 5, 3146, 0.08, 1.9, M.frame));
  g.add(box(950, 3138, 1580, 3146, 1.85, 1.95, M.frame));
  // hedges against the wall
  for (let x = -1050; x < 2650; x += 140) {
    if (x > 880 && x < 1640) continue;
    const s = 0.5 + rnd() * 0.4;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), rnd() > 0.5 ? M.leaf : M.leafDark);
    b.position.set(x * S, s * 0.8, 30.9); b.castShadow = true; g.add(b);
  }

  // bollard lights along the driveway
  for (let z = 1500; z < 3050; z += 300) for (const x of [830, 1690]) {
    g.add(box(x - 6, z - 6, x + 6, z + 6, 0, 0.75, M.black));
    g.add(box(x - 5, z - 5, x + 5, z + 5, 0.55, 0.7, M.lamp, { cast: false }));
  }

  // shrubs and beds near the house
  const shrub = (x, z, s, mat = M.leaf) => {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), mat);
    b.position.set(x * S, s * 0.7, z * S); b.scale.y = 0.8; b.castShadow = true; g.add(b);
  };
  for (let x = -40; x < 620; x += 55) shrub(x, 1320, 0.35 + rnd() * 0.15, rnd() > 0.5 ? M.leaf : M.leafDark);
  for (let z = -40; z < 1300; z += 60) { shrub(-60, z, 0.4 + rnd() * 0.2); shrub(1665, z, 0.4 + rnd() * 0.2, M.leafDark); }
  for (const [x, z, s] of [[-500, 2000, 1.0], [-300, 2400, 0.7], [-700, 1700, 0.8], [200, 2700, 0.9], [1800, 1800, 0.8], [2100, 2600, 1.1]]) shrub(x, z, s, M.leafDark);

  // trees: trunks + canopy clusters (instanced)
  const trees = [];
  for (let i = 0; i < 150; i++) {
    const a = rnd() * Math.PI * 2, r = 30 + rnd() * 45;
    trees.push([8 + Math.cos(a) * r, 12 + Math.sin(a) * r * 0.9, 9 + rnd() * 10]);
  }
  for (const t of [[-8, 4, 10], [24, 2, 11], [-9, -6, 12], [22, -7, 12], [3, -7, 13], [13, -7, 12]]) trees.push(t);
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 1, 8);
  // one lumpy lobe shape shared by every canopy instance
  const canGeo = new THREE.IcosahedronGeometry(1, 2);
  const cp = canGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < cp.count; i++) {
    v.fromBufferAttribute(cp, i);
    const k = 1 + 0.12 * Math.sin(v.x * 5.1 + v.y * 3.3) + 0.08 * Math.sin(v.z * 7.7 - v.x * 2.9) + 0.06 * Math.sin(v.y * 11.0);
    v.multiplyScalar(k); cp.setXYZ(i, v.x, v.y, v.z);
  }
  canGeo.computeVertexNormals();
  const LOBES = 7;
  const trunks = new THREE.InstancedMesh(trunkGeo, M.trunk, trees.length);
  const cans = new THREE.InstancedMesh(canGeo, M.canopy, trees.length * LOBES);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), e = new THREE.Euler();
  let k = 0;
  trees.forEach(([x, z, h], i) => {
    m4.compose(new THREE.Vector3(x, h * 0.35, z), q, new THREE.Vector3(1, h * 0.7, 1));
    trunks.setMatrixAt(i, m4);
    const hue = 0.25 + rnd() * 0.08;
    for (let j = 0; j < LOBES; j++) {
      const s = h * (0.16 + rnd() * 0.12), a = rnd() * Math.PI * 2, rr = h * (j ? 0.12 + rnd() * 0.18 : 0);
      e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x + Math.cos(a) * rr, h * (0.6 + rnd() * 0.32), z + Math.sin(a) * rr), q, new THREE.Vector3(s, s * (0.75 + rnd() * 0.2), s));
      cans.setMatrixAt(k, m4);
      col.setHSL(hue + (rnd() - 0.5) * 0.03, 0.42 + rnd() * 0.15, 0.12 + rnd() * 0.1);
      cans.setColorAt(k++, col);
    }
    q.identity();
  });
  trunks.castShadow = cans.castShadow = true;
  cans.receiveShadow = true;
  g.add(trunks, cans);

  // lawn palms near the gate
  for (const [x, z] of [[-200, 2900], [2300, 2950]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 5, 8), M.trunk);
    t.position.set(x * S, 2.5, z * S); t.castShadow = true; g.add(t);
    for (let i = 0; i < 8; i++) {
      const lf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 0.35), M.leaf);
      const a = (i / 8) * Math.PI * 2;
      lf.position.set(x * S + Math.cos(a) * 0.95, 4.85, z * S + Math.sin(a) * 0.95);
      lf.rotation.set(0, -a, -0.35); lf.castShadow = true; g.add(lf);
    }
  }
  return g;
}

export function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#c9d2d6'); gr.addColorStop(0.5, '#e3e8e8'); gr.addColorStop(1, '#d4dbd8');
  x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
