// Role A, Plan Analyst.
// Every plan dimension used by the model. Units: centimetres in plan (x = left to right on the
// drawing, z = top to bottom). Heights are metres. The front of the house (sit-out, north) is +z.
// Source: GF + FF plans, "Residential building, Mr. Suresh", Nexora Builders.

export const LV = {
  ground: 0,
  gf: 0.45,        // GF finished floor (plinth)
  sunk: 0.15,      // family living, "-30 GVL" on plan
  ff: 3.65,        // FF finished floor (floor-to-floor 3.20)
  roof: 6.85,      // roof slab top
  slab: 0.15,
};
export const RISERS = 19;
export const R = (LV.ff - LV.gf) / RISERS;      // riser height (m)
export const LANDING_Y = LV.gf + 12 * R;          // mid landing

// Stair geometry (cm)
export const STAIR = {
  f1: { x1: 646, x2: 746, zBottom: 437, zTop: 121, risers: 12 },   // rises toward the back wall
  landing: { x1: 646, x2: 1141, z1: 22, z2: 121 },                  // bridge along the bay window
  f2: { x1: 1040, x2: 1139, zStart: 121, zEnd: 257, risers: 7 },   // descends to the FF (DWN on plan)
};

// Opening presets: s = sill, h = head, cm above finished floor.
const P = {
  W2: { t: 'win', s: 90, h: 225 },
  W3: { t: 'win', s: 90, h: 225 },
  W6: { t: 'win', s: 45, h: 240 },
  KW: { t: 'win', s: 105, h: 215 },
  V: { t: 'win', s: 175, h: 225, small: true },
  D1: { t: 'door', s: 0, h: 210 },
  D2: { t: 'door', s: 0, h: 210, wet: true },
  MD: { t: 'door', s: 0, h: 230, main: true },
  FW: { t: 'fw', s: 0, h: 240 },
  SLIDE: { t: 'slide', s: 0, h: 240 },
  OPEN: { t: 'open', s: 0, h: 240 },
  LOUVER: { t: 'louver', s: 0, h: 320 },
  GLASS: { t: 'fixed', s: 0, h: 320 },
  BAY: { t: 'open', s: 0, h: 320 },
  LIFT: { t: 'lift', s: 0, h: 210 },
};
const o = (code, a, b, extra = {}) => ({ ...P[code], code, a, b, ...extra });
const w = (x1, z1, x2, z2, ops = [], opt = {}) => ({ r: [x1, z1, x2, z2], o: ops, ...opt });

// ---------------------------------------------------------------- GROUND FLOOR walls
export const GF_WALLS = [
  // outer
  w(0, 0, 1605, 22, [o('W2', 40, 160), o('W2', 300, 415), o('V', 500, 570), o('BAY', 760, 1080),
    o('W2', 1190, 1310), o('W2', 1440, 1560)]),
  w(0, 22, 22, 428, [o('W3', 150, 300)]),
  w(0, 428, 22, 856, [o('LOUVER', 440, 845)]),                 // courtyard jaali screen
  w(0, 856, 22, 1287, [o('KW', 980, 1090)]),
  w(0, 1265, 612, 1287, [o('KW', 70, 200), o('KW', 265, 365), o('KW', 470, 570)]),
  w(612, 1265, 846, 1287, [], { h: 95 }),                       // low wall, planter court
  w(612, 1093, 1605, 1115, [o('W2', 640, 760), o('FW', 870, 965), o('MD', 975, 1070, { side: -1 }),
    o('FW', 1165, 1315), o('FW', 1400, 1545)]),
  w(1583, 22, 1605, 1093, [o('W3', 170, 320), o('V', 560, 620), o('W6', 760, 1070)]),
  // left wing: bedroom 1, toilet 1
  w(22, 406, 446, 428, [o('D1', 345, 420, { side: -1 })]),
  w(424, 428, 446, 460),
  w(446, 438, 646, 460),                                       // dressing/toilet block sits 32 cm lower
  w(424, 22, 446, 262),
  w(446, 240, 624, 262, [o('D2', 460, 535, { side: -1 })]),
  w(624, 22, 646, 428),
  // courtyard, wash area, kitchens
  w(126, 428, 136, 856, [o('GLASS', 428, 856)]),
  w(257, 428, 279, 856, [o('SLIDE', 480, 790)]),
  w(22, 856, 612, 878, [o('D1', 30, 110), o('D1', 500, 580)]),
  w(223, 963, 245, 1265),
  w(590, 800, 612, 1265),
  // lift + pooja
  w(612, 800, 790, 812),
  w(778, 812, 790, 940, [o('LIFT', 840, 910)]),
  w(612, 940, 790, 950),
  w(778, 950, 790, 1093, [o('D1', 990, 1060)]),
  // living, right wing
  w(1079, 856, 1101, 1093),
  w(1141, 22, 1163, 700, [o('D1', 365, 450)]),
  w(1163, 454, 1583, 476, [o('OPEN', 1250, 1328)]),
  w(1321, 476, 1343, 678, [o('D2', 500, 575)]),
  w(1141, 678, 1583, 700),
  w(914, 676, 934, 696),                                        // 20x20 column
];

// ---------------------------------------------------------------- FIRST FLOOR walls
export const FF_WALLS = [
  w(0, 0, 1605, 22, [o('W2', 40, 160), o('W2', 300, 415), o('V', 500, 570), o('BAY', 760, 1080),
    o('W2', 1190, 1310), o('W2', 1440, 1560)]),
  w(0, 22, 22, 428, [o('W3', 150, 300)]),
  w(0, 428, 22, 856, [o('LOUVER', 440, 845)]),
  w(0, 856, 22, 1287, [], { h: 110 }),                          // terrace parapet
  w(22, 1265, 590, 1287, [], { h: 110 }),
  w(590, 1115, 612, 1287, [], { h: 110 }),
  w(590, 800, 612, 1115),
  w(612, 1093, 909, 1115, [o('D1', 828, 905)], { m: 'grey' }),  // lobby to balcony
  w(909, 1093, 1605, 1115, [o('SLIDE', 990, 1350)]),            // FW6
  w(1583, 22, 1605, 1093, [o('W3', 170, 320), o('V', 560, 620), o('V', 790, 880)]),
  // left wing: bedroom 3, toilet 3
  w(22, 406, 446, 428, [o('D1', 345, 420, { side: -1 })]),
  w(424, 428, 446, 460),
  w(446, 438, 646, 460),                                       // dressing/toilet block sits 32 cm lower
  w(424, 22, 446, 262),
  w(446, 240, 624, 262, [o('D2', 460, 535, { side: -1 })]),
  w(624, 22, 646, 428),
  // upper living edges
  w(257, 428, 279, 856, [], { h: 100 }),                        // low planter wall + rail
  w(137, 856, 590, 878, [o('D1', 502, 587)]),                   // door to open terrace
  // lift + lobby
  w(612, 800, 790, 812),
  w(778, 812, 790, 940, [o('LIFT', 840, 910)]),
  w(612, 940, 790, 950),
  w(909, 700, 933, 1093),
  // right wing: bedroom 4, toilet 4, bedroom 5, toilet 5
  w(1141, 22, 1163, 678, [o('D1', 365, 450)]),
  w(1163, 454, 1583, 476, [o('OPEN', 1250, 1328)]),
  w(1321, 476, 1343, 678, [o('D2', 500, 575)]),
  w(909, 678, 1583, 700, [o('D1', 940, 1020, { side: 1 })]),
  w(1411, 700, 1433, 962),
  w(1433, 940, 1583, 962, [o('D2', 1445, 1520, { side: 1 })]),
];

// Glass balustrades: [x1,z1,x2,z2, yStart, yEnd]  (y = walking surface at each end)
// One continuous balustrade on the open (right-hand, going up) side of the stair: up flight 1,
// along the landing bridge, up flight 2 and round the first-floor void. Each point is
// [x, z (cm), y (m) of the pitch line]: on the flights that is the tread nosing line, so the
// guard keeps a constant height above the nosings, and joints share one point so nothing gaps.
const T1 = (STAIR.f1.zBottom - STAIR.f1.zTop) / (STAIR.f1.risers - 1);
const T2 = (STAIR.f2.zEnd - STAIR.f2.zStart) / STAIR.f2.risers;
export const STAIR_RAIL = [
  [746, STAIR.f1.zBottom + T1, LV.gf],                         // newel, one going before the first riser
  [746, STAIR.f1.zTop, LANDING_Y],
  [1040, STAIR.f1.zTop, LANDING_Y],
  [1040, STAIR.f2.zEnd - T2, LV.ff],                           // last nosing of flight 2
  [1040, 357, LV.ff],
  [646, 357, LV.ff],
];
// wall-side handrails (no glass): flight 1 on the x 646 wall, flight 2 on the x 1141 wall
export const WALL_RAILS = [
  [[652, STAIR.f1.zBottom + T1, LV.gf], [652, STAIR.f1.zTop, LANDING_Y]],
  [[1135, STAIR.f2.zStart, LANDING_Y + 0], [1135, STAIR.f2.zEnd - T2, LV.ff]],
];
export const RAILS = [
  [137, 428, 137, 856, LV.ff, LV.ff],              // courtyard void edge
  [268, 428, 268, 856, LV.ff + 1.0, LV.ff + 1.0, 0.25],  // top of low wall
];

// Slabs [x1,z1,x2,z2]
export const GF_PLINTH = [
  [0, 0, 746, 1287],
  [746, 359, 1605, 1287],
  [1141, 0, 1605, 359],
];
export const SUNKEN = [746, 22, 1141, 359];
export const FF_SLAB = [
  [0, 0, 646, 428],
  [1141, 0, 1605, 1115],
  [137, 428, 646, 856],
  [646, 357, 1141, 856],
  [1040, 257, 1141, 357],
  [0, 856, 1605, 1287],
];
export const ROOF_SLAB = [
  [0, 0, 646, 428],
  [646, 0, 1605, 1115],
  [137, 428, 646, 878],
  [590, 856, 646, 1115],
];
// Parapets on the flat roof [x1,z1,x2,z2]
export const PARAPETS = [
  [137, 863, 590, 878], [137, 428, 152, 878], [590, 1100, 909, 1115], [646, 0, 909, 15],
];

// Pitched roofs (from the reference): x span, z span, ridge rise (m)
export const GABLES = [
  { x1: 0, x2: 646, zBack: 0, zFront: 428, rise: 3.0, over: 45, glassFront: true },
  { x1: 909, x2: 1605, zBack: 0, zFront: 1115, rise: 3.5, over: 50, glassFront: true },
];

// Slate-clad piers and white frames [x1,z1,x2,z2,y0,y1]
export const PIERS = [
  [846, 1115, 878, 1287, 0, LV.ff],            // GF: full-depth slate wall between planter court and sit-out
  [846, 1240, 878, 1287, LV.ff, 7.25],         // FF: outer-edge column only (FF plan), balcony runs through
];
export const COLUMNS = [
  [1218, 1265, 1240, 1287, LV.gf, LV.ff - LV.slab],
  [1583, 1265, 1605, 1287, LV.gf, LV.ff - LV.slab],
];
export const FRAMES = [
  [600, 1093, 921, 1320, 6.55, 6.95],     // canopy box over lobby balcony
  [600, 1115, 628, 1320, 3.65, 6.95],
  [893, 1245, 921, 1320, 3.65, 6.95],     // front post only, balcony stays continuous (plan: 993 cm)
];

// ---------------------------------------------------------------- Rooms
// n name, l plan label, f floor (0/1), rs rects, m floor finish, y floor level
const rm = (n, l, f, rs, m, extra = {}) => ({ n, l, f, rs, m, ...extra });
export const ROOMS = [
  rm('Bedroom 1', '420 × 384 cm', 0, [[22, 22, 424, 406], [446, 262, 624, 438], [424, 406, 446, 428]], 'wood'),
  rm('Toilet 1', '178 × 218 cm', 0, [[446, 22, 624, 240]], 'wet'),
  rm('Family living', '395 × 337 cm, sunken 30 cm', 0, [[746, 22, 1141, 359]], 'tile', { y: LV.sunk }),
  rm('Bedroom 2', '420 × 432 cm', 0, [[1163, 22, 1583, 454], [1163, 476, 1321, 678]], 'wood'),
  rm('Toilet 2', '240 × 202 cm', 0, [[1343, 476, 1583, 678]], 'wet'),
  rm('Courtyard', 'open to sky', 0, [[22, 428, 126, 856]], 'pebble', { sky: true }),
  rm('Wash area', '235 × 246 cm', 0, [[136, 428, 257, 856]], 'wet'),
  rm('Dining', '508 × 392 cm', 0, [[279, 428, 1163, 856], [646, 359, 1141, 428], [1101, 700, 1163, 856]], 'tile'),
  rm('Work kitchen', '201 × 387 cm', 0, [[22, 878, 223, 1265], [223, 878, 245, 963]], 'tile'),
  rm('Main kitchen', '345 × 387 cm', 0, [[245, 878, 590, 1265]], 'tile'),
  rm('Lift', '165 × 120 cm', 0, [[612, 812, 778, 940]], 'steel'),
  rm('Pooja', '165 × 135 cm', 0, [[612, 950, 778, 1093]], 'wood'),
  rm('Passage', '279 cm wide', 0, [[790, 856, 1079, 1093]], 'tile'),
  rm('Living', '483 × 393 cm', 0, [[1101, 700, 1583, 1093]], 'tile'),
  rm('Planter court', 'under the balcony', 0, [[612, 1115, 846, 1265]], 'pebble', { sky: true }),
  rm('Sit-out', '749 × 150 cm', 0, [[878, 1115, 1605, 1287]], 'stone'),

  rm('Bedroom 3', '420 × 384 cm', 1, [[22, 22, 424, 406], [446, 262, 624, 438], [424, 406, 446, 428]], 'wood'),
  rm('Toilet 3', '178 × 218 cm', 1, [[446, 22, 624, 240]], 'wet'),
  rm('Bedroom 4', '420 × 432 cm', 1, [[1163, 22, 1583, 454], [1163, 476, 1321, 678]], 'wood'),
  rm('Toilet 4', '240 × 202 cm', 1, [[1343, 476, 1583, 678]], 'wet'),
  rm('Upper living', 'open hall over dining', 1, [[279, 428, 646, 856], [646, 357, 1141, 856], [1040, 257, 1141, 357], [790, 856, 909, 940]], 'tile'),
  rm('Planter ledge', '', 1, [[137, 428, 257, 856]], 'pebble'),
  rm('Bedroom 5', '483 × 393 cm', 1, [[933, 700, 1411, 1093], [1411, 962, 1583, 1093]], 'wood'),
  rm('Toilet 5', '150 × 240 cm', 1, [[1433, 700, 1583, 940]], 'wet'),
  rm('Lift lobby', '114 cm corridor', 1, [[612, 950, 909, 1093]], 'tile'),
  rm('Open terrace', '', 1, [[22, 878, 590, 1265]], 'stone', { sky: true }),
  rm('Balcony', '993 × 150 cm', 1, [[612, 1115, 1583, 1265]], 'stone'),
];

// Height of the walking surface (m) at plan point (x,z cm). lvA/lvB: levels of the two
// keyframes the camera moves between (0 = GF, 1 = FF, 'S' = on the stair).
export function floorAt(x, z, lvA, lvB) {
  const onStair = lvA === 'S' || lvB === 'S';
  const { f1, landing, f2 } = STAIR;
  if (onStair) {
    if (x >= f1.x1 - 5 && x <= f1.x2 && z <= f1.zBottom + 10 && z >= f1.zTop)
      return LV.gf + Math.min(1, Math.max(0, (f1.zBottom - z) / (f1.zBottom - f1.zTop))) * 12 * R;
    if (x >= f2.x1 && x <= f2.x2 + 5 && z >= f2.zStart && z <= f2.zEnd + 10)
      return LANDING_Y + Math.min(1, Math.max(0, (z - f2.zStart) / (f2.zEnd - f2.zStart))) * 7 * R;
    if (x >= landing.x1 && x <= landing.x2 && z >= landing.z1 && z <= landing.z2) return LANDING_Y;
  }
  if (lvA === 1 || lvB === 1) return LV.ff;
  const [sx1, sz1, sx2, sz2] = SUNKEN;
  if (x > sx1 && x < sx2 && z > sz1 && z < sz2) {
    if (x > 1051 && z > 309) return LV.sunk + Math.min(1, (z - 309) / 50) * (LV.gf - LV.sunk);
    return LV.sunk;
  }
  return LV.gf;
}
