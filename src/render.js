// Role B, Lighting and Render Engineer (v2).
// Overcast image-based lighting, sun shadows, window daylight (RectAreaLights),
// post-processing (GTAO + bloom + ACES output) and quality tiers.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export const SUN_DIR = new THREE.Vector3(30, 38, 48).normalize();

// Misty overcast sky + green-grey ground, rendered once into a PMREM for reflections and IBL.
export function overcastEnvironment(renderer) {
  const s = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { sun: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      varying vec3 vDir; uniform vec3 sun;
      void main(){
        vec3 d = normalize(vDir);
        vec3 zenith = vec3(0.55,0.62,0.68), horizon = vec3(0.92,0.94,0.93), ground = vec3(0.13,0.17,0.10);
        vec3 col = d.y > 0.0 ? mix(horizon, zenith, smoothstep(0.0, 0.7, d.y)) : mix(horizon*0.55, ground, smoothstep(0.0, 0.25, -d.y));
        float s = max(dot(d, sun), 0.0);
        col += vec3(1.0,0.96,0.9) * (pow(s, 16.0) * 1.2 + pow(s, 3.0) * 0.25);
        gl_FragColor = vec4(col * 1.15, 1.0);
      }`,
  });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), mat));
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0).texture;
  pm.dispose();
  return tex;
}

// Daylight spilling in through the big glazed openings (world metres).
export function windowLights(scene) {
  RectAreaLightUniformsLib.init();
  const L = [
    // [x, y, z, width, height, lookX, lookY, lookZ, intensity]
    [9.2, 3.5, 0.12, 3.2, 5.6, 9.2, 3.0, 5, 2.7],      // bay window, family living
    [13.55, 1.65, 10.86, 3.9, 2.3, 13.55, 1.4, 6, 2.2], // living FW3 pair
    [15.78, 1.7, 9.15, 3.0, 2.2, 10, 1.4, 9.15, 1.8],  // living W6
    [11.7, 4.85, 10.86, 3.6, 2.3, 11.7, 4.6, 6, 2.2],  // bedroom 5 FW6
    [2.86, 1.65, 6.35, 3.1, 2.3, 8, 1.4, 6.35, 1.8],   // dining from courtyard/wash glazing
    [1.45, 5.2, 6.4, 4.2, 2.8, 8, 4.8, 6.4, 1.8],      // upper living, courtyard void
  ];
  for (const [x, y, z, w, h, lx, ly, lz, I] of L) {
    const l = new THREE.RectAreaLight(0xeef3f5, I, w, h);
    l.position.set(x, y, z); l.lookAt(lx, ly, lz);
    scene.add(l);
  }
}

export class Pipeline {
  constructor(renderer, scene, camera, sun) {
    Object.assign(this, { renderer, scene, camera, sun });
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.addPass(new RenderPass(scene, camera));
    this.gtao = new GTAOPass(scene, camera, 2, 2);
    this.gtao.blendIntensity = 1.0;
    this.gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.6, thickness: 1.2, scale: 1.15, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
    this.gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1, rings: 2, samples: 16 });
    // keep glass, rails and curtains out of the AO depth/normal pass
    const g = this.gtao;
    if (g._visibilityCache) {
      g.overrideVisibility = function () {
        const cache = this._visibilityCache;
        this.scene.traverse((o) => {
          cache.set(o, o.visible);
          if (o.isPoints || o.isLine || (o.material && o.material.transparent)) o.visible = false;
        });
      };
    }
    this.composer.addPass(this.gtao);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.4, 0.4, 2.4);   // threshold above sunlit white render: only lamps bloom
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.tier = 'high';
  }
  setTier(tier) {
    this.tier = tier;
    const hi = tier === 'high';
    this.gtao.enabled = hi; this.bloom.enabled = hi;
    const size = hi ? 4096 : 2048;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.resize(this.w || 2, this.h || 2);
  }
  resize(w, h) {
    this.w = w; this.h = h;
    // AO cost scales with pixel count; 1.5 keeps it interactive. `scale` is the adaptive
    // resolution factor that main.js lowers when frames take too long.
    const dpr = (this.tier === 'high' ? Math.min(devicePixelRatio, 1.5) : 1) * (this.scale ?? 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
  }
  setScale(s) {
    if (Math.abs(s - (this.scale ?? 1)) < 0.01) return;
    this.scale = s;
    this.resize(this.w || 2, this.h || 2);
  }
  render() {
    if (this.tier === 'high') this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
