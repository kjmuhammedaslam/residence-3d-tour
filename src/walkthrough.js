// Role E, Cinematographer.
// Keyframed walkthrough. Each keyframe: plan x,z (cm), level (0 GF, 1 FF, 'S' stair, 'E' exterior
// with explicit eye height), look target (x,z cm, y m), hold seconds, title, subtitle.
// Waypoints sit at door centres so the spline never cuts through a wall.
import * as THREE from 'three';
import { floorAt, LV } from './plan.js';

const EYE = 1.6;
// Holds are written at a relaxed pace and scaled here; 0.75 gives a tour of about 4½ minutes.
const HOLD_SCALE = 0.75;
const K = (x, z, lv, look, hold = 0, title = null, sub = '', y = null) => ({ x, z, lv, look, hold: hold * HOLD_SCALE, title, sub, y });

// Every room gets its own titled stop. Larger rooms get two to four held views: the camera
// either turns in place (same x,z, new look) or walks to a second spot inside the room.
// Consecutive stops with the same title count as views of one room in the HUD.
export const KEYS = [
  // ---------------------------------------------------------------- exterior
  K(802, 3000, 'E', [802, 600, 4.2], 3.5, 'Front elevation', 'North-facing front: sit-out, balcony, twin glass gables', 6.2),
  K(-500, 2700, 'E', [650, 700, 3.6], 1.8, 'North-east corner', 'Open terrace over the kitchens, courtyard fins', 4.8),
  K(2300, 2500, 'E', [1050, 900, 3.4], 1.8, 'North-west corner', 'Slate pier, balcony hedge and glass rail', 4.0),
  K(1500, 2350, 'E', [1150, 1150, 2.4], 2, 'Driveway', 'Wet stone slabs with grass joints and stone kerbs', 2.2),
  K(1230, 1850, 'E', [1060, 1100, 1.9], 1.8, 'Sit-out', '749 × 150 cm, three steps up from the drive', 1.75),
  K(1300, 1200, 0, [1560, 1190, 1.4], 2, 'Sit-out', 'Outdoor chairs and side table under the balcony'),
  K(1320, 1400, 'E', [900, 1350, 1.2], 0, null, '', 1.9),   // down the steps between the sit-out columns
  K(730, 1350, 'E', [730, 1170, 0.6], 2.2, 'Planter court', 'Pebble court under the balcony, shrubs behind a 95 cm wall', 2.6),   // eye above the low wall
  K(1000, 1360, 'E', [1022, 1100, 1.6], 0, null, '', 1.9),
  // ---------------------------------------------------------------- ground floor
  // One continuous walk, room to neighbouring room: entrance and living (east), lift and pooja
  // off the passage, bedroom 2 through the family living, then the dining hall, wash area and
  // kitchens (west), bedroom 1, and up the stair from beside the dining hall.
  K(1022, 1150, 0, [1022, 900, 1.9]),
  K(1022, 1010, 0, [900, 800, 1.9], 1.8, 'Passage', '279 cm wide hall from the main door'),
  K(1000, 800, 0, [1300, 800, 1.8]),
  K(1180, 770, 0, [1450, 980, 1.3], 2.5, 'Living', '483 × 393 cm, W6 and two FW3 French windows'),
  K(1480, 820, 0, [1550, 1000, 1.4]),
  K(1480, 820, 0, [1140, 900, 1.4], 2.5, 'Living', 'From the W6 corner: sofas, art wall and the dining opening'),
  K(1200, 790, 0, [1000, 820, 1.7]),
  K(1050, 830, 0, [900, 880, 1.7]),
  K(960, 880, 0, [700, 875, 1.6], 2, 'Lift', '165 × 120 cm car, door from the passage'),
  K(930, 1025, 0, [690, 1020, 1.2], 2.2, 'Pooja', '165 × 135 cm, timber altar, brass lamp'),
  K(900, 760, 0, [1000, 650, 1.7]),
  K(960, 740, 0, [1040, 560, 1.7]),       // east of the 20 cm column
  K(1000, 620, 0, [1080, 420, 1.7]),
  K(1080, 420, 0, [1200, 410, 1.6]),
  K(1180, 407, 0, [1300, 400, 1.6]),      // bedroom 2 door off the family living
  K(1262, 402, 0, [1350, 250, 1.6]),
  K(1275, 330, 0, [1400, 130, 1.0], 2.5, 'Bedroom 2', '420 × 432 cm, bed between two rear windows'),
  K(1290, 390, 0, [1290, 640, 1.3], 1.8, 'Bedroom 2', 'Open dressing with full-height wardrobe'),
  K(1289, 440, 0, [1300, 560, 1.6]),
  K(1300, 535, 0, [1440, 560, 1.6]),
  K(1332, 538, 0, [1420, 535, 1.6]),   // in past the door leaf (hinged at z500)
  K(1420, 535, 0, [1470, 520, 1.6]),
  K(1465, 518, 0, [1370, 678, 1.75], 2, 'Toilet 2', '240 × 202 cm: vanity and mirror, WC, glass shower'),
  K(1420, 535, 0, [1332, 538, 1.6]),
  K(1332, 538, 0, [1300, 535, 1.6]),
  K(1300, 535, 0, [1290, 440, 1.6]),
  K(1289, 440, 0, [1200, 380, 1.6]),
  K(1200, 400, 0, [1100, 410, 1.6]),
  K(1100, 420, 0, [1000, 250, 1.6]),
  K(1100, 345, 0, [820, 130, 1.5], 3, 'Family living', '395 × 337 cm, sunken 30 cm, double-height bay window'),
  K(1100, 345, 0, [920, 30, 4.6], 2, 'Family living', 'Double-height bay window and landing bridge above'),
  K(1095, 420, 0, [900, 600, 1.8]),
  K(900, 560, 0, [860, 720, 1.8]),
  K(860, 720, 0, [480, 640, 1.3], 2.5, 'Dining', '508 × 392 cm central hall, pendant lights over the table'),
  K(650, 540, 0, [380, 735, 1.2], 2.2, 'Dining', 'Across the table to the sideboard and kitchen door'),
  K(330, 540, 0, [300, 700, 1.6]),
  K(330, 715, 0, [150, 700, 1.3]),        // through the open half of the sliding door
  K(195, 700, 0, [200, 440, 1.3], 2, 'Wash area', '235 × 246 cm, vanity and mirror, utility corner'),
  K(195, 700, 0, [40, 820, 0.9], 2.5, 'Courtyard', 'Open-to-sky pebble court, palms, glass wall and jaali screen'),
  K(330, 715, 0, [420, 790, 1.6]),
  K(420, 785, 0, [540, 800, 1.6]),        // behind the dining chairs, in front of the sideboard
  K(510, 780, 0, [540, 900, 1.6]),
  K(540, 870, 0, [540, 1000, 1.6]),
  K(540, 965, 0, [420, 1220, 1.2], 2.5, 'Main kitchen', '345 × 387 cm, L-shaped counter with black granite'),
  K(430, 985, 0, [250, 940, 1.4]),
  K(330, 925, 0, [150, 930, 1.4]),
  K(234, 915, 0, [120, 1000, 1.4]),
  K(150, 1000, 0, [90, 1200, 1.2], 2.2, 'Work kitchen', '201 × 387 cm, hob run and window'),
  K(234, 915, 0, [400, 920, 1.6]),
  K(330, 935, 0, [540, 960, 1.6]),
  K(450, 980, 0, [560, 900, 1.6]),
  K(540, 950, 0, [540, 800, 1.7]),
  K(540, 870, 0, [520, 780, 1.7]),
  K(510, 780, 0, [420, 785, 1.7]),
  K(420, 785, 0, [330, 715, 1.7]),
  K(330, 715, 0, [330, 540, 1.7]),        // back past the wash-area slider, west of the dining chairs
  K(330, 540, 0, [382, 400, 1.7]),
  K(382, 470, 0, [382, 300, 1.8]),
  K(382, 380, 0, [250, 200, 1.4]),
  K(395, 345, 0, [180, 120, 1.0], 2.5, 'Bedroom 1', '420 × 384 cm, queen bed below the window sills'),
  K(395, 300, 0, [600, 300, 1.2], 1.8, 'Bedroom 1', 'Dressing area and wardrobes'),
  K(480, 330, 0, [530, 150, 1.4]),
  K(490, 300, 0, [490, 200, 1.6]),
  K(490, 245, 0, [490, 150, 1.6]),   // west half of the door: clear of the east jamb, the leaf folds back along the west wall
  K(520, 195, 0, [446, 115, 1.8], 2, 'Toilet 1', '178 × 218 cm, vanity on the side wall, shower under the ventilator'),
  K(490, 245, 0, [490, 320, 1.6]),
  K(490, 300, 0, [400, 380, 1.6]),
  K(382, 380, 0, [382, 600, 1.8]),
  K(382, 480, 0, [800, 500, 1.8]),
  K(450, 505, 0, [790, 510, 1.8]),
  K(790, 510, 0, [696, 380, 2.0]),
  // ---------------------------------------------------------------- stair
  K(696, 470, 'S', [696, 150, 2.9], 2, 'Staircase', 'U-shaped stair, 19 risers of 16.8 cm, glass balustrade'),
  K(696, 300, 'S', [820, 40, 3.7], 1.2, 'Staircase', 'Flight 1: 12 risers up to the landing bridge'),
  K(700, 150, 'S', [800, 60, 4.0]),
  K(880, 75, 'S', [800, 250, 0.6], 2.2, 'Landing bridge', 'Looking down into the family living'),
  K(1000, 70, 'S', [1095, 200, 4.4]),
  K(1090, 110, 'S', [1090, 300, 4.8], 1.2, 'Upper flight', 'Flight 2: 7 risers from the landing bridge up to the first floor'),
  K(1090, 200, 'S', [1090, 400, 5.1]),
  // ---------------------------------------------------------------- first floor
  // Bedroom 4 beside the stair head, then the upper living, bedroom 3, planter ledge and
  // terrace (west), back past the lift lobby to bedroom 5 and out to the balcony.
  K(1090, 320, 1, [1100, 420, 5.0]),
  K(1100, 410, 1, [1200, 410, 4.8]),
  K(1180, 407, 1, [1300, 400, 4.8]),
  K(1262, 402, 1, [1350, 250, 4.8]),
  K(1275, 330, 1, [1400, 130, 4.2], 2.5, 'Bedroom 4', '420 × 432 cm, same plan as bedroom 2'),
  K(1290, 390, 1, [1290, 640, 4.5]),
  K(1289, 440, 1, [1300, 560, 4.8]),
  K(1300, 535, 1, [1440, 560, 4.8]),
  K(1332, 538, 1, [1420, 535, 4.8]),   // in past the door leaf (hinged at z500)
  K(1420, 535, 1, [1470, 520, 4.8]),
  K(1465, 518, 1, [1370, 678, 4.95], 2, 'Toilet 4', '240 × 202 cm: vanity and mirror, WC, glass shower'),
  K(1420, 535, 1, [1332, 538, 4.8]),
  K(1332, 538, 1, [1300, 535, 4.8]),
  K(1300, 535, 1, [1290, 440, 4.8]),
  K(1289, 440, 1, [1200, 380, 4.8]),
  K(1200, 400, 1, [1100, 410, 4.8]),
  K(1100, 410, 1, [900, 560, 4.8]),
  K(900, 560, 1, [350, 620, 4.6], 2.5, 'Upper living', 'Open hall over the dining, lounge sofas and rug'),
  K(570, 520, 1, [382, 450, 5.0]),
  K(382, 470, 1, [382, 300, 5.0]),
  K(382, 380, 1, [250, 200, 4.6]),
  K(395, 345, 1, [180, 120, 4.2], 2.5, 'Bedroom 3', '420 × 384 cm, same plan as bedroom 1'),
  K(480, 330, 1, [530, 150, 4.6]),
  K(490, 300, 1, [490, 200, 4.8]),
  K(490, 245, 1, [490, 150, 4.8]),   // west half of the door: clear of the east jamb, the leaf folds back along the west wall
  K(520, 195, 1, [446, 115, 5.0], 2, 'Toilet 3', '178 × 218 cm, attached'),
  K(490, 245, 1, [490, 320, 4.8]),
  K(490, 300, 1, [400, 380, 4.8]),
  K(382, 380, 1, [382, 600, 5.0]),
  K(382, 480, 1, [570, 520, 5.0]),
  K(570, 520, 1, [580, 700, 5.0]),
  K(580, 650, 1, [560, 800, 5.0]),
  K(560, 770, 1, [330, 800, 5.0]),
  K(320, 800, 1, [160, 600, 4.4], 2.2, 'Planter ledge', 'Pebble ledge over the wash area, jaali to the courtyard'),
  K(545, 790, 1, [545, 950, 5.0]),
  K(545, 940, 1, [545, 1100, 4.9]),
  K(545, 1115, 1, [430, 1190, 4.9]),
  K(430, 1190, 1, [150, 1080, 4.3], 2.5, 'Open terrace', 'Over the kitchens, pergola and parapet'),
  K(545, 1115, 1, [545, 900, 5.0]),
  K(545, 940, 1, [545, 800, 5.0]),
  K(545, 820, 1, [600, 760, 5.0]),
  K(600, 760, 1, [830, 770, 5.0]),
  K(830, 770, 1, [872, 780, 5.0]),
  K(872, 780, 1, [870, 930, 5.0]),
  K(870, 930, 1, [875, 990, 5.0]),
  K(875, 990, 1, [785, 875, 4.75], 2, 'Lift lobby', 'Lift door and the corridor to the lobby balcony'),
  K(870, 930, 1, [872, 780, 5.0]),
  K(872, 780, 1, [880, 650, 5.0]),
  K(880, 650, 1, [980, 640, 5.0]),
  K(980, 640, 1, [980, 800, 5.0]),
  K(980, 760, 1, [1200, 900, 4.8]),       // square through the bedroom 5 door (x940-1020)
  K(1045, 850, 1, [1250, 980, 4.8]),      // clear of the wardrobe corner (x993, z848)
  K(1080, 980, 1, [1300, 1040, 4.8]),
  K(1370, 1035, 1, [1180, 790, 4.3], 2.5, 'Bedroom 5', '483 × 393 cm, bed with art above the headboard'),
  K(1300, 945, 1, [1170, 1093, 4.6], 1.8, 'Bedroom 5', 'FW6 sliding window and curtains, balcony beyond'),
  K(1400, 1055, 1, [1480, 1060, 5.0]),
  K(1470, 1052, 1, [1485, 900, 4.8]),
  K(1482, 1015, 1, [1490, 800, 4.6], 2, 'Toilet 5', '150 × 240 cm, attached'),
  K(1470, 1052, 1, [1350, 1060, 5.0]),
  K(1320, 1050, 1, [1260, 1200, 5.0]),
  K(1260, 1065, 1, [1260, 1300, 5.0]),
  K(1300, 1180, 1, [700, 1500, 4.4], 2.2, 'Balcony', '993 × 150 cm, glass rail with hedge planter'),
  K(1000, 1190, 1, [1580, 1170, 4.6], 1.5, 'Balcony', 'Hedge planter and glass rail toward the east end'),
  K(1050, 1160, 'E', [1200, 2000, 5.5], 0, null, '', 6.3),   // rise under the roof edge before leaving, well clear of the rail
  // ---------------------------------------------------------------- out
  K(1300, 2200, 'E', [802, 700, 4.5], 0, null, '', 7.5),
  K(802, 3000, 'E', [802, 600, 4.2], 3, 'Front elevation', 'Tour complete: 4010 sq ft over two floors', 6.2),
];

const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const DOLLY = 0.04;           // slow push-in during holds
const SPEED_IN = 1.8, SPEED_EXT = 7.0;   // m/s
const TURN = (65 * Math.PI) / 180;       // rad/s, peak look swing
const SUB = 48;                          // samples per key-to-key segment for the timing tables
const TURN_R = SPEED_IN / TURN;          // metres of walking that count the same as one radian of turn
const ACC_IN = 1.3, ACC_EXT = 2.2;       // m/s², speed build-up and slow-down
const ALAT = 1.5, ALAT_EXT = 1.6;        // m/s², most sideways acceleration allowed in a bend
const JUMP_V = 0.2, JUMP_W = 0.12;      // largest step in walking speed (m/s) and turn rate (rad/s)

// Monotone cubic (PCHIP, Fritsch-Butland) tangents over unevenly spaced knots c: C1-continuous
// through every key, no overshoot between keys, so the view never swings past a key's direction
// and back. Tangents are per unit of c (walked distance), so the turn rate per metre carries on
// smoothly from one segment into the next.
function pchipTangents(y, c) {
  const n = y.length, h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h.push(c[i + 1] - c[i]); d.push((y[i + 1] - y[i]) / h[i]); }
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue;
    m[i] = (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  }
  return m;
}
function hermite(y0, y1, m0, m1, h, f) {
  const f2 = f * f, f3 = f2 * f;
  return (2 * f3 - 3 * f2 + 1) * y0 + (f3 - 2 * f2 + f) * h * m0 + (-2 * f3 + 3 * f2) * y1 + (f3 - f2) * h * m1;
}
const ARC = 16;   // sub-samples per segment for the arc-length tables

export class Tour {
  constructor(keys = KEYS) {
    this.keys = keys;
    const n = keys.length;
    for (const k of keys) k.eye = k.lv === 'E' ? k.y : floorAt(k.x, k.z, k.lv, k.lv) + EYE;
    this.pos = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k.x / 100, k.eye, k.z / 100)), false, 'centripetal');

    // View direction per key as yaw/pitch. Yaw is unwrapped so consecutive keys turn the short
    // way. Interpolating angles (not a look-at point) means the view can never flip when a
    // target passes close to the eye, and turning in place is just a change of angle.
    this.yaw = []; this.pitch = [];
    for (let i = 0; i < n; i++) {
      const k = keys[i];
      const dx = k.look[0] / 100 - k.x / 100, dz = k.look[1] / 100 - k.z / 100, dy = k.look[2] - k.eye;
      let yaw = Math.atan2(dx, dz);
      if (i) { const p = this.yaw[i - 1]; while (yaw - p > Math.PI) yaw -= 2 * Math.PI; while (yaw - p < -Math.PI) yaw += 2 * Math.PI; }
      this.yaw.push(yaw);
      this.pitch.push(Math.max(-1.25, Math.min(1.25, Math.atan2(dy, Math.hypot(dx, dz)))));
    }
    // Knot spacing for the view splines: walked distance along each segment (from an arc-length
    // table), or for a turn on the spot the equivalent turning distance.
    this.arc = []; this.knot = [0];
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i < n - 1; i++) {
      const tab = [0];
      this.pos.getPoint(i / (n - 1), a);
      for (let s = 1; s <= ARC; s++) { this.pos.getPoint((i + s / ARC) / (n - 1), b); tab.push(tab[s - 1] + a.distanceTo(b)); a.copy(b); }
      const L = tab[ARC];
      this.arc.push(L > 0.02 ? tab.map((x) => x / L) : null);
      const turn = Math.hypot(this.yaw[i + 1] - this.yaw[i], this.pitch[i + 1] - this.pitch[i]) * TURN_R;
      this.knot.push(this.knot[i] + Math.max(L > 0.02 ? L : turn, 0.02));
    }
    this.mYaw = pchipTangents(this.yaw, this.knot); this.mPitch = pchipTangents(this.pitch, this.knot);

    // timeline: hold at a key, then one move to the next key that has a hold
    this.events = [];
    let t = 0, i = 0;
    const P = new THREE.Vector3(), Q = new THREE.Vector3();
    while (i < n) {
      const k = keys[i];
      this.events.push({ type: 'hold', key: i, start: t, dur: k.hold });
      t += k.hold;
      if (i === n - 1) break;
      let j = i + 1;
      while (j < n - 1 && keys[j].hold <= 0) j++;
      // Velocity plan for the move. The path is cut into small steps; each step has a length
      // (ds) and a change of view angle (dθ), combined into one distance dl = hypot(ds, R·dθ), so
      // a turn on the spot still has length. Each step gets a speed cap from the walking speed,
      // the turn rate and the bend of the path (people slow down at corners). A forward and a
      // backward pass then limit acceleration, so speed builds up and dies away gradually from
      // rest to rest and never changes abruptly where one waypoint's segment meets the next.
      const N = (j - i) * SUB, us = [], pts = [], ang = [];
      for (let s = 0; s <= N; s++) {
        const u = (i + s / SUB) / (n - 1);
        us.push(u); pts.push(this.pos.getPoint(u)); ang.push(this.angAt(u));
      }
      const dl = [], cap = [], acc = [], ds = [], tha = [], head = [];
      for (let s = 0; s < N; s++) {
        const q = i + Math.floor(s / SUB), f = (s % SUB + 0.5) / SUB;
        const extA = keys[q].lv === 'E', extB = keys[q + 1].lv === 'E';
        const vA = extA ? SPEED_EXT : SPEED_IN, vB = extB ? SPEED_EXT : SPEED_IN;
        const v = vA + (vB - vA) * smooth(f);
        const d = pts[s].distanceTo(pts[s + 1]);
        const th = Math.hypot((ang[s + 1].yaw - ang[s].yaw) * Math.cos((ang[s].pitch + ang[s + 1].pitch) / 2), ang[s + 1].pitch - ang[s].pitch);
        const l = Math.hypot(d, TURN_R * th) + 1e-6;
        const r = Math.max(d / v, th / TURN, 1e-6);
        ds.push(d); tha.push(th); dl.push(l); cap.push(l / r); acc.push(extA || extB ? ACC_EXT : ACC_IN);
        head.push(d > 0.004 ? Math.atan2(pts[s + 1].x - pts[s].x, pts[s + 1].z - pts[s].z) : null);
      }
      // corner cap: lateral acceleration v²/radius stays under ALAT
      for (let s = 1; s < N; s++) {
        if (head[s] == null || head[s - 1] == null) continue;
        let dh = head[s] - head[s - 1];
        while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
        const k = Math.abs(dh) / ((ds[s] + ds[s - 1]) / 2);
        if (k < 1e-3) continue;
        const ext = acc[s] === ACC_EXT, vc = Math.sqrt((ext ? ALAT_EXT : ALAT) / k);
        for (const x of [s - 1, s]) cap[x] = Math.min(cap[x], vc * dl[x] / ds[x]);
      }
      const v = new Array(N + 1).fill(0);
      for (let s = 1; s < N; s++) {
        v[s] = Math.min(cap[s - 1], cap[s]);
        // where the mix of walking and turning changes sharply (a turn on the spot starts or ends),
        // slow down first so neither walking speed nor turn rate jumps
        const jp = Math.abs(ds[s] / dl[s] - ds[s - 1] / dl[s - 1]);
        const ja = Math.abs(tha[s] / dl[s] - tha[s - 1] / dl[s - 1]);
        if (jp > 1e-3) v[s] = Math.min(v[s], JUMP_V / jp);
        if (ja > 1e-3) v[s] = Math.min(v[s], JUMP_W / ja);
      }
      v[0] = 0; v[N] = 0;
      for (let s = 0; s < N; s++) v[s + 1] = Math.min(v[s + 1], Math.sqrt(v[s] * v[s] + 2 * acc[s] * dl[s]));
      for (let s = N - 1; s >= 0; s--) v[s] = Math.min(v[s], Math.sqrt(v[s + 1] * v[s + 1] + 2 * acc[s] * dl[s]));
      const cum = [0];
      for (let s = 0; s < N; s++) cum.push(cum[s] + (2 * dl[s]) / Math.max(1e-3, v[s] + v[s + 1]));
      const T = Math.max(0.3, cum[N]);
      this.events.push({ type: 'move', from: i, to: j, start: t, dur: T, us, cum, v, dl });
      t += T;
      i = j;
    }
    this.total = t;
    this.stops = this.events.filter((e) => e.type === 'hold' && keys[e.key].title)
      .map((e) => ({ i: e.key, title: keys[e.key].title, sub: keys[e.key].sub, t: e.start }));
    // group consecutive stops with one title into a room with numbered views
    this.rooms = [];
    for (const st of this.stops) {
      const r = this.rooms[this.rooms.length - 1];
      if (r && r.title === st.title) { st.room = r; st.view = r.views.push(st); }
      else { const nr = { title: st.title, views: [st], t: st.t }; this.rooms.push(nr); st.room = nr; st.view = 1; }
    }
    this.ySmooth = null;
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
  }

  // Critically damped spring toward the floor-following eye height. Unlike a plain exponential
  // filter, the vertical speed never jumps when the floor steps (sit-out, sunk living, stair
  // nosings), so there is no bump at the start of a step. Stable for any frame time.
  springY(target, dt) {
    const w = 2 / 0.16, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const c = this.ySmooth - target, tmp = (this.yVel + w * c) * dt;
    this.yVel = (this.yVel - w * tmp) * e;
    this.ySmooth = target + (c + tmp) * e;
  }

  // interpolated view angles at curve parameter u (same parameter as the position spline)
  angAt(u) {
    const n = this.keys.length, x = Math.min(n - 1, Math.max(0, u * (n - 1)));
    const i = Math.min(n - 2, Math.floor(x)), f = x - i;
    // fraction of the segment's walked length at f (linear for a turn on the spot)
    let g = f;
    const tab = this.arc[i];
    if (tab) { const k = Math.min(ARC - 1, Math.floor(f * ARC)), r = f * ARC - k; g = tab[k] + (tab[k + 1] - tab[k]) * r; }
    const h = this.knot[i + 1] - this.knot[i];
    return {
      yaw: hermite(this.yaw[i], this.yaw[i + 1], this.mYaw[i], this.mYaw[i + 1], h, g),
      pitch: hermite(this.pitch[i], this.pitch[i + 1], this.mPitch[i], this.mPitch[i + 1], h, g),
    };
  }

  // curve parameter for a time-scaled distance tau along a move
  uOf(ev, tau) {
    const { cum, us } = ev;
    let lo = 0, hi = cum.length - 1;
    if (tau <= 0) return us[0];
    if (tau >= cum[hi]) return us[hi];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= tau) lo = mid; else hi = mid; }
    // constant acceleration inside the step, so speed rises and falls smoothly within it too
    const h = cum[hi] - cum[lo] || 1, x = tau - cum[lo], v0 = ev.v[lo], v1 = ev.v[hi];
    const f = Math.min(1, (v0 * x + (0.5 * (v1 - v0) * x * x) / h) / (ev.dl[lo] || 1));
    return us[lo] + (us[hi] - us[lo]) * f;
  }

  sample(time, out, dt = 0) {
    const n = this.keys.length;
    time = Math.max(0, Math.min(this.total, time));
    let ev = this.events[this.events.length - 1];
    for (const e of this.events) if (time < e.start + e.dur) { ev = e; break; }
    const tl = time - ev.start;
    let u, dolly, holdKey;
    if (ev.type === 'hold') {
      u = ev.key / (n - 1);
      holdKey = ev.key;
      dolly = ev.dur > 0 ? DOLLY * smooth(tl / ev.dur) : 0;
    } else {
      u = this.uOf(ev, tl);
      holdKey = ev.from;
      // ease the hold's push-in back out over the first 1.4 s of the move
      dolly = this.keys[ev.from].hold > 0 ? DOLLY * (1 - smooth(tl / 1.4)) : 0;
    }
    const x = Math.min(n - 1, u * (n - 1)), qi = Math.min(n - 2, Math.floor(x));
    const A = this.keys[qi], B = this.keys[qi + 1];
    const p = this.pos.getPoint(u, out.p);
    const { yaw, pitch } = this.angAt(u);
    if (dolly > 0) {
      // push toward the hold key's own target, measured from the hold key position
      const k = this.keys[holdKey];
      this._a.set(k.x / 100, k.eye, k.z / 100);
      this._b.set(k.look[0] / 100, k.look[2], k.look[1] / 100).sub(this._a);
      // push-in length: 4% of the view distance, but never faster than ~8 cm per second of hold
      const len = this._b.length(), push = Math.min(len * DOLLY, 0.08 * Math.max(k.hold, 1), 0.35);
      this._b.multiplyScalar(len > 1e-6 ? (push * dolly) / (DOLLY * len) : 0);
      this._b.y = 0;
      p.add(this._b);
    }
    if (A.lv !== 'E' && B.lv !== 'E') {
      const fy = floorAt(p.x * 100, p.z * 100, A.lv, B.lv) + EYE;
      if (this.ySmooth == null || !dt) { this.ySmooth = fy; this.yVel = 0; }
      else this.springY(fy, dt);
      p.y = this.ySmooth;
    } else { this.ySmooth = p.y; this.yVel = 0; }
    out.look.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(3).add(p);
    let st = this.stops[0];
    for (const s of this.stops) if (s.t <= time + 0.01) st = s;
    out.stop = st;
    out.holding = ev.type === 'hold';
    // weight for the wide lens pull-back: builds up during a hold, releases early in the next move
    const PW = 2.0, REL = 1.2;
    // a short hold only pulls back part of the way, at the same gentle rate as a long one
    if (ev.type === 'hold') out.pullW = smooth(tl / PW);
    else {
      // release fully within the first half of the move, so a short move never reaches the next
      // view while still pulled back
      const prevHold = this.keys[ev.from].hold, rel = Math.min(REL, ev.dur * 0.5);
      out.pullW = prevHold > 0 ? (1 - smooth(tl / rel)) * smooth(Math.min(1, prevHold / PW)) : 0;
    }
    out.level = A.lv === 'E' && B.lv === 'E' ? 'E' : (A.lv === 1 || B.lv === 1 || p.y > LV.ff + 0.5) ? 1 : 0;
    if (A.lv === 'E' || B.lv === 'E') out.level = p.z * 100 > 1290 || p.x < 0 || p.x > 16.05 ? 'E' : out.level;
    return out;
  }
}
