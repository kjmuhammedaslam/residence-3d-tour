// Role E (continued): scene assembly, modes, HUD and minimap. Rendering lives in render.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildHouse } from './builder.js';
import { furnish, details } from './furniture.js';
import { initMaterials } from './materials.js';
import { overcastEnvironment, windowLights, Pipeline } from './render.js';
import { buildSite, skyTexture } from './site.js';
import { Tour } from './walkthrough.js';
import { GF_WALLS, FF_WALLS, ROOMS } from './plan.js';

const $ = (s) => document.querySelector(s);
const stage = $('#stage');

// ---------------------------------------------------------------- renderer + scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
initMaterials(renderer);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// nothing in the scene moves and the sun is fixed, so the 4K shadow map is drawn once (and again
// only when the quality tier or the dollhouse cutaway changes), not on every frame
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = skyTexture();
scene.fog = new THREE.Fog(0xdde3e2, 32, 105);
scene.environment = overcastEnvironment(renderer);
scene.environmentIntensity = 0.85;

const camera = new THREE.PerspectiveCamera(52, 1, 0.05, 400);
scene.add(camera);

// overcast daylight
scene.add(new THREE.HemisphereLight(0xe8eef0, 0x4a5838, 0.7));
const sun = new THREE.DirectionalLight(0xfff4e6, 2.6);
sun.position.set(30, 38, 48);
sun.target.position.set(8, 0, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 20, far: 110 });
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
// interior fill that travels with the camera, plus warm room lights
const camLight = new THREE.PointLight(0xfff0dc, 0, 10, 1.4);
camera.add(camLight);
for (const [x, y, z] of [[13.4, 3.0, 9.0], [4.8, 3.0, 6.4], [9.4, 3.2, 1.8], [6.0, 6.2, 6.2], [12.0, 6.2, 9.0], [3.8, 3.0, 10.6], [2.2, 3.0, 2.2], [14.0, 3.0, 2.2], [2.2, 6.2, 2.2], [14.0, 6.2, 2.2]]) {
  const l = new THREE.PointLight(0xffdcb2, 1.0, 7, 1.6); l.position.set(x, y, z); scene.add(l);
}
windowLights(scene);

// ---------------------------------------------------------------- model
const { house, g0, g1, roof } = buildHouse();
const shell = new Set(); house.traverse((o) => shell.add(o));
furnish(g0, g1);
details(g0, g1);
house.traverse((o) => { if (!shell.has(o)) o.userData.furn = true; });   // QA: tells furniture from the building shell
scene.add(house, buildSite());
const pipe = new Pipeline(renderer, scene, camera, sun);

// ---------------------------------------------------------------- tour + controls
const tour = new Tour();
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 2; controls.maxDistance = 70;
controls.enabled = false;

const state = { mode: 'tour', playing: true, t: 0, speed: 1, floor: 'all' };
const sample = { p: new THREE.Vector3(), look: new THREE.Vector3(), stop: null, level: 'E' };

const aim = new THREE.PerspectiveCamera();   // camera-type so lookAt faces -Z like the real camera

// Lenses. Person POV: eye 1.6 m, natural field of view. Wide lens: about 16 mm full-frame
// equivalent, eye lowered to 1.35 m. At each held view the camera eases back up to 1.2 m toward
// the wall behind, like an interior photographer's tripod; a ray keeps it 0.45 m clear of
// anything behind. Between views it travels on the same checked path as Person POV.
// fov is the vertical field of view on a normal landscape screen. On a narrow (portrait) screen
// the vertical fov grows until at least hMin degrees fit across, capped at vMax; on a very wide
// screen it shrinks so no more than hMax fits across, which avoids stretched edges.
const LENS = {
  pov: { fov: 52, hMin: 60, hMax: 92, vMax: 90, pull: 0, drop: 0 },
  wide: { fov: 80, hMin: 84, hMax: 115, vMax: 105, pull: 1.2, drop: 0.25 },
};
const toV = (h, aspect) => (2 * Math.atan(Math.tan((h * Math.PI) / 360) / aspect) * 180) / Math.PI;
function fitFov(L, aspect) { return Math.min(Math.max(L.fov, Math.min(L.vMax, toV(L.hMin, aspect))), toV(L.hMax, aspect)); }
const lens = { mode: 'pov', pull: 0, pullV: 0, drop: 0, back: new THREE.Vector3() };
const ray = new THREE.Raycaster(), back = new THREE.Vector3(), lookAdj = new THREE.Vector3(), tmpEye = new THREE.Vector3(), side = new THREE.Vector3();
function lensFov() { return fitFov(LENS[lens.mode], camera.aspect); }
function setLens(m) {
  lens.mode = m;
  document.querySelectorAll('[data-lens]').forEach((b) => { b.classList.toggle('on', b.dataset.lens === m); b.setAttribute('aria-pressed', b.dataset.lens === m); });
  if (!state.playing) applyTour(0);
}
document.querySelectorAll('[data-lens]').forEach((b) => b.addEventListener('click', () => { setMode('tour'); setLens(b.dataset.lens); }));

function applyTour(dt) {
  tour.sample(state.t, sample, dt);
  const L = LENS[lens.mode], indoor = sample.level !== 'E';
  let want = 0;
  const dropWant = indoor ? L.drop : 0;
  if (L.pull && indoor && sample.pullW > 0.001) {
    const fresh = sample.stop !== lens.stop || dt === 0;
    // free distance behind the (lowered) eye; only used while holding, so moves stay on the
    // checked path and the camera never trails through a door frame
    // the line of retreat is fixed when the view starts: while the pull-back is released at the
    // start of the next move the camera is turning, and a retreat line that turned with it would
    // swing the camera sideways into walls
    if (fresh) { lens.back.copy(sample.look).sub(sample.p); lens.back.y = 0; lens.back.normalize().negate(); }
    back.copy(lens.back);
    // three parallel rays (centre and 25 cm either side) so side walls, door leaves and
    // mullions next to the line of retreat also count
    side.set(back.z, 0, -back.x);
    let free = L.pull;
    // clearance is measured once when the view starts and kept for the hold and the release that
    // follows; re-measuring every frame made the pull-back snap shorter whenever a ray clipped a
    // door frame
    if (fresh) for (const o of [-0.25, 0, 0.25]) {
      ray.set(tmpEye.copy(sample.p).setY(sample.p.y - dropWant).addScaledVector(side, o), back); ray.far = L.pull + 0.45;
      const hit = ray.intersectObject(house, true).find((h) => h.object.visible);
      if (hit) free = Math.min(free, Math.max(0, hit.distance - 0.45));
    }
    if (fresh) { lens.stop = sample.stop; lens.free = free; }
    lens.free = Math.min(lens.free, free);          // never grow inside one stop: no back-and-forth
    want = lens.free * sample.pullW;
  } else back.set(0, 0, 0);
  // critically damped follow, so the wide-lens pull-back can never jump between frames
  if (dt > 0) {
    const w = 2 / 0.35, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const c = lens.pull - want, tmp = (lens.pullV + w * c) * dt;
    lens.pullV = (lens.pullV - w * tmp) * e;
    lens.pull = want + (c + tmp) * e;
  } else { lens.pull = want; lens.pullV = 0; }
  if (dt > 0) lens.drop += (dropWant - lens.drop) * (1 - Math.exp(-dt * 3));
  else lens.drop = dropWant;
  if (back.lengthSq() === 0) back.copy(lens.back);
  camera.position.copy(sample.p).addScaledVector(back, lens.pull);
  camera.position.y -= lens.drop;
  lookAdj.copy(sample.look); lookAdj.y -= lens.drop;
  const f = lensFov();
  if (Math.abs(camera.fov - f) > 0.01) {
    camera.fov = dt > 0 ? camera.fov + (f - camera.fov) * (1 - Math.exp(-dt * 4)) : f;
    camera.updateProjectionMatrix();
  }
  aim.position.copy(camera.position); aim.lookAt(lookAdj);
  // damped look: slerp toward the target orientation while playing, snap when scrubbing
  if (dt > 0) camera.quaternion.slerp(aim.quaternion, 1 - Math.exp(-dt * 5));
  else camera.quaternion.copy(aim.quaternion);
}

// ---------------------------------------------------------------- HUD
const chips = $('#chips');
// one chip per room; rooms with several held views show the count
chips.innerHTML = tour.rooms.map((r, k) => `<button class="chip" data-k="${k}">${r.title}${r.views.length > 1 ? `<small>${r.views.length}</small>` : ''}</button>`).join('');
chips.addEventListener('click', (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  setMode('tour');
  state.t = tour.rooms[+b.dataset.k].t; tour.ySmooth = null;
});
const scrub = $('#scrub');
scrub.addEventListener('input', () => { setMode('tour'); state.t = (scrub.value / 1000) * tour.total; tour.ySmooth = null; });
$('#play').addEventListener('click', () => { if (state.mode !== 'tour') setMode('tour'); state.playing = !state.playing; syncPlay(); });
$('#prev').addEventListener('click', () => jump(-1));
$('#next').addEventListener('click', () => jump(1));
$('#speed').addEventListener('change', (e) => { state.speed = +e.target.value; });
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('[data-floor]').forEach((b) => b.addEventListener('click', () => { state.floor = b.dataset.floor; if (state.mode !== 'doll') setMode('doll'); else applyFloors(); }));
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); $('#play').click(); }
  if (e.code === 'ArrowRight') jump(1);
  if (e.code === 'ArrowLeft') jump(-1);
  if (e.code === 'KeyL') { setMode('tour'); setLens(lens.mode === 'pov' ? 'wide' : 'pov'); }
});

function jump(dir) {
  setMode('tour');
  const st = tour.stops;
  let k = st.findIndex((s) => s.t > state.t + 0.05);
  if (k < 0) k = st.length;
  k = dir > 0 ? k : k - 2;
  k = (k + st.length) % st.length;
  state.t = st[k].t; tour.ySmooth = null;
}
function syncPlay() {
  $('#play').textContent = state.playing && state.mode === 'tour' ? 'Pause' : 'Play';
  $('#play').setAttribute('aria-pressed', state.playing);
}
function applyFloors() {
  const doll = state.mode === 'doll';
  roof.visible = !doll;
  g1.visible = !(doll && state.floor === 'gf');
  renderer.shadowMap.needsUpdate = true;
  document.querySelectorAll('[data-floor]').forEach((b) => b.classList.toggle('on', doll && b.dataset.floor === state.floor));
}
function setMode(m) {
  if (m === state.mode) { applyFloors(); return; }
  state.mode = m;
  document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  document.body.dataset.mode = m;
  controls.enabled = m !== 'tour';
  if (m === 'orbit') { controls.target.copy(sample.look); }
  if (m === 'doll') {
    if (state.floor === 'all') state.floor = 'ff';
    camera.position.set(22, 24, 30); controls.target.set(8, 1.5, 6.4);
  }
  if (m === 'tour') { tour.ySmooth = null; }
  else { camera.fov = fitFov(LENS.pov, camera.aspect); camera.updateProjectionMatrix(); }
  applyFloors();
  syncPlay();
}

// ---------------------------------------------------------------- minimap
const map = $('#map'), mx = map.getContext('2d');
// the plan drawing only changes with floor and size, so it is painted once into a cached canvas
// and each frame just copies it and draws the camera wedge on top
const mapBg = document.createElement('canvas'), bx = mapBg.getContext('2d');
let mapKey = '';
function drawMap(level, pos, look) {
  const W = map.clientWidth, H = map.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (map.width !== W * dpr) { map.width = W * dpr; map.height = H * dpr; }
  const pad = 10, sc = Math.min((W - pad * 2) / 1605, (H - pad * 2 - 14) / 1287);
  const ox = (W - 1605 * sc) / 2, oz = pad + 14;
  const X = (x) => ox + x * sc, Z = (z) => oz + z * sc;
  const lv = level === 1 ? 1 : 0;
  const key = `${level}|${W}|${H}|${dpr}`;
  if (key !== mapKey) { mapKey = key; mapBg.width = map.width; mapBg.height = map.height; paintPlan(bx, dpr, W, H, level, lv, pad, sc, X, Z); }
  mx.setTransform(1, 0, 0, 1, 0, 0);
  mx.clearRect(0, 0, map.width, map.height);
  mx.drawImage(mapBg, 0, 0);
  mx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawWedge(pos, look, X, Z);
}
function paintPlan(mx, dpr, W, H, level, lv, pad, sc, X, Z) {
  mx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mx.clearRect(0, 0, W, H);
  mx.fillStyle = 'rgba(255,255,255,0.08)';
  mx.fillRect(X(0), Z(0), 1605 * sc, 1287 * sc);
  for (const r of ROOMS.filter((r) => r.f === lv)) for (const [a, b, c, d] of r.rs) {
    mx.fillStyle = r.sky ? 'rgba(120,170,110,0.35)' : 'rgba(255,255,255,0.13)';
    mx.fillRect(X(a), Z(b), (c - a) * sc, (d - b) * sc);
  }
  mx.fillStyle = '#f4f1ea';
  for (const w of lv ? FF_WALLS : GF_WALLS) {
    const [a, b, c, d] = w.r;
    mx.fillRect(X(a), Z(b), Math.max(1, (c - a) * sc), Math.max(1, (d - b) * sc));
  }
  mx.fillStyle = '#c99a6b';
  mx.font = '600 10px Jost, sans-serif';
  mx.fillText(level === 'E' ? 'Site' : lv ? 'First floor' : 'Ground floor', pad, 12);
}
function drawWedge(pos, look, X, Z) {
  const px = pos.x * 100, pz = pos.z * 100;
  const a = Math.atan2(look.z - pos.z, look.x - pos.x), fov = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);   // half horizontal field of view
  const cx = Math.max(-40, Math.min(1645, px)), cz = Math.max(-40, Math.min(1330, pz));
  mx.fillStyle = 'rgba(201,154,107,0.45)';
  mx.beginPath(); mx.moveTo(X(cx), Z(cz));
  mx.arc(X(cx), Z(cz), 34, a - fov, a + fov); mx.closePath(); mx.fill();
  mx.fillStyle = '#c99a6b';
  mx.beginPath(); mx.arc(X(cx), Z(cz), 4, 0, 7); mx.fill();
}

// ---------------------------------------------------------------- loop
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  pipe.resize(w, h);
  camera.aspect = w / h;
  camera.fov = state.mode === 'tour' ? lensFov() : fitFov(LENS.pov, w / h);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
// the caption sits just above the control bar, whose height changes with screen size and orientation
const barEl = $('#bar');
new ResizeObserver(() => document.documentElement.style.setProperty('--bar-h', `${barEl.offsetHeight}px`)).observe(barEl);
resize();

// write to the DOM only when a value changes, so the HUD causes no layout work on most frames
const setIf = (el, prop, v) => { if (el[prop] !== v) el[prop] = v; };
const timeEl = $('#time'), capFloor = $('#cap-floor');
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let last = performance.now(), lastStop = null;
const camWorld = new THREE.Vector3(), lookWorld = new THREE.Vector3();

let dtS = 1 / 60;
function frame(now) {
  // motion advances by a lightly smoothed frame time: the browser's frame timestamps jitter by a
  // few milliseconds, and stepping the camera by the raw value shows as micro-stutter
  const raw = Math.min(0.05, (now - last) / 1000); last = now;
  dtS += (raw - dtS) * 0.15;
  const dt = Math.abs(raw - dtS) > 0.012 ? raw : dtS;
  if (state.mode === 'tour') {
    if (state.playing) {
      state.t += dt * state.speed;
      if (state.t >= tour.total) { state.t = 0; tour.ySmooth = null; }
    }
    applyTour(state.playing ? dt * state.speed : 0);
    setIf(scrub, 'value', String(Math.round((state.t / tour.total) * 1000)));
    setIf(timeEl, 'textContent', `${fmt(state.t)} / ${fmt(tour.total)}`);
  } else controls.update();

  camWorld.copy(camera.position);
  camera.getWorldDirection(lookWorld).multiplyScalar(3).add(camWorld);
  const inside = camWorld.x > -0.2 && camWorld.x < 16.3 && camWorld.z > -0.7 && camWorld.z < 13.0 && camWorld.y < 7.2;
  camLight.intensity += ((inside ? 0.8 : 0) - camLight.intensity) * Math.min(1, dt * 4);
  // the sky probe has no walls, so dim image-based light indoors where walls would block it
  scene.environmentIntensity += ((inside ? 0.38 : 0.85) - scene.environmentIntensity) * Math.min(1, dt * 3);

  // caption
  let level = sample.level;
  if (state.mode !== 'tour') level = state.mode === 'doll' ? (state.floor === 'gf' ? 0 : 1) : camWorld.y > 3.6 && inside ? 1 : inside ? 0 : 'E';
  const stop = state.mode === 'tour' ? sample.stop : null;
  if (stop !== lastStop || state.mode !== 'tour') {
    lastStop = stop;
    $('#cap-title').textContent = stop ? stop.title : state.mode === 'doll' ? 'Dollhouse view' : 'Free orbit';
    $('#cap-sub').textContent = stop ? stop.sub : state.mode === 'doll' ? 'Drag to rotate, scroll to zoom. Pick a floor to cut away.' : 'Drag to rotate, right-drag to pan, scroll to zoom.';
    document.querySelectorAll('.chip').forEach((c, k) => {
      const on = stop && tour.rooms[k] === stop.room;
      c.classList.toggle('on', !!on);
      if (on) chips.scrollTo({ left: c.offsetLeft - chips.clientWidth / 2 + c.clientWidth / 2, behavior: 'smooth' });
    });
  }
  const views = stop && stop.room.views.length > 1 ? ` · view ${stop.view} of ${stop.room.views.length}` : '';
  setIf(capFloor, 'textContent', (level === 'E' ? 'Exterior' : level === 1 ? 'First floor' : 'Ground floor') + views);
  drawMap(level, camWorld, lookWorld);
  const q = gpuBegin();
  pipe.render();
  gpuEnd(q);
  autoTier(dt, raw);
  requestAnimationFrame(frame);
}

// quality tiers: High (AO, bloom, 4K shadows, DPR<=1.5) / Fast. Steady frame rate matters more
// than pixel count for a smooth walk, so the render resolution adapts: it drops in steps when
// frames run slower than ~50 fps and climbs back when there is headroom. Only if even the lowest
// resolution is too slow does High fall back to Fast (once, and never after the user picks).
const qBtn = $('#quality');
function setTier(t) { pipe.setTier(t); qBtn.textContent = t === 'high' ? 'Quality: High' : 'Quality: Fast'; qBtn.setAttribute('aria-pressed', t === 'high'); }
qBtn.addEventListener('click', () => { autoDone = true; setTier(pipe.tier === 'high' ? 'fast' : 'high'); });
// GPU time per frame from a timer query where the browser offers one: unlike frame intervals it
// is not fooled by a display or browser that caps the frame rate
const gl = renderer.getContext(), tq = gl.getExtension && gl.getExtension('EXT_disjoint_timer_query_webgl2');
const queries = [];
let gpuMs = 0, gpuN = 0;
function gpuBegin() {
  if (!tq || queries.length > 3) return null;
  const q = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, q); return q;
}
function gpuEnd(q) {
  if (q) { gl.endQuery(tq.TIME_ELAPSED_EXT); queries.push(q); }
  while (queries.length && gl.getQueryParameter(queries[0], gl.QUERY_RESULT_AVAILABLE)) {
    const r = queries.shift();
    if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) { gpuMs += gl.getQueryParameter(r, gl.QUERY_RESULT) / 1e6; gpuN++; }
    gl.deleteQuery(r);
  }
}
let autoDone = false, warm = 0, winT = 0, winN = 0, winQ = 0, cool = 0, scale = 1;
function autoTier(dt, raw) {
  warm += raw; if (warm < 2.5 || document.hidden) return;
  winT += raw; winN++; winQ += raw * raw; cool -= raw;
  if (winT < 1) return;
  const ms = (winT / winN) * 1000, sd = Math.sqrt(Math.max(0, winQ / winN - (winT / winN) ** 2)) * 1000;
  winT = 0; winN = 0; winQ = 0;
  window.__fps = Math.round(1000 / ms);
  const gpu = gpuN ? gpuMs / gpuN : null; gpuMs = 0; gpuN = 0;
  window.__gpu = gpu;
  if (gpu != null) {
    // judge by GPU time: keep it under ~14 ms so 60 fps holds with room for the CPU side
    if (cool > 0) return;
    if (gpu > 14 && scale > 0.56) { scale = Math.max(0.55, scale * 0.85); pipe.setScale(scale); cool = 2; }
    else if (gpu > 16 && !autoDone && pipe.tier === 'high') { autoDone = true; setTier('fast'); cool = 2; }
    else if (gpu < 8 && scale < 1) { scale = Math.min(1, scale * 1.12); pipe.setScale(scale); cool = 4; }
    return;
  }
  // no GPU timer: judge by frame intervals. Dead-steady frames are the browser or display capping
  // the rate (battery saver, a 30 Hz screen, a background window), not the GPU running out of
  // time, so quality is left alone then.
  const capped = sd < 1.2;
  if (cool > 0) return;
  if (capped) return;
  if (ms > 20 && scale > 0.56) { scale = Math.max(0.55, scale * 0.85); pipe.setScale(scale); cool = 2; }
  else if (ms > 24 && !autoDone && pipe.tier === 'high') { autoDone = true; setTier('fast'); cool = 2; }
  else if (ms < 12.5 && scale < 1) { scale = Math.min(1, scale * 1.12); pipe.setScale(scale); cool = 4; }
}
setTier('high');

applyTour(0);
syncPlay();
// QA hook: jump to a stop and render at once (used for screenshots)
window.__qa = { scene, pipe, tour, house, camera, sample,
  // QA: play the tour headless at a fixed step and record camera position + orientation
  sim(t0, t1, dt = 1 / 60) {
    if (state.mode !== 'tour') setMode('tour');
    state.playing = false; syncPlay(); state.t = t0; tour.ySmooth = null; applyTour(0);
    const P = [], Q = [];
    for (; state.t < t1; state.t += dt) { applyTour(dt); P.push(camera.position.x, camera.position.y, camera.position.z); Q.push(camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w); }
    return { P, Q };
  }, at(t) { if (state.mode !== 'tour') setMode('tour'); state.playing = false; state.t = t; tour.ySmooth = null; applyTour(0); camera.updateMatrixWorld(); return camera; }, view(px, py, pz, tx, ty, tz) { setMode('orbit'); state.playing = false; syncPlay(); camera.position.set(px, py, pz); controls.target.set(tx, ty, tz); controls.update(); pipe.render(); return 'ok'; }, lens: (m) => { setLens(m); }, rooms: tour.rooms.map((r) => r.title), tier: (t) => setTier(t), fps() { return new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }); }, go(k) { setMode('tour'); state.playing = false; syncPlay(); state.t = tour.stops[k].t + 0.01; tour.ySmooth = null; applyTour(0); { const c = camera.position; scene.environmentIntensity = c.x > -0.2 && c.x < 16.3 && c.z > -0.7 && c.z < 13.0 && c.y < 7.2 ? 0.38 : 0.85; } pipe.render(); pipe.render(); return tour.stops[k].title; }, stops: tour.stops.map((s) => s.title) };
// compile every material's shader up front (all floors visible), so walking into a room never
// stalls a frame while the GPU driver builds a shader it has not seen yet
{
  const v1 = g1.visible, vr = roof.visible; g1.visible = true; roof.visible = true;
  const done = () => { g1.visible = v1; roof.visible = vr; pipe.render(); document.body.classList.add('ready'); requestAnimationFrame(frame); };
  (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(done, done);
}
