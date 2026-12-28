import * as THREE from '../vendor/three.module.min.js';

import { Guest, SEAT_POS } from './guests.js?v=3';

export { SEAT_POS };
export const SEAT_ANGLE = SEAT_POS.map((p) => Math.atan2(p.x, p.z));
const BOTTLE_CENTER = new THREE.Vector3(0, 0, 0.04);

const v2 = (x, y) => new THREE.Vector2(x, y);
const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

function sph(r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 18) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.75))), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

function rod(a, b, r, mat, seg = 6) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

function tube(points, r, mat, seg = 20) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 8, false), mat);
}

function easeOutBounce(x) {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

function createSkyMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 uv = vUv;
        // Luxury New Year's Eve midnight-sapphire to royal-plum to warm golden skyline glow
        vec3 top = vec3(0.015, 0.025, 0.075);
        vec3 mid = vec3(0.085, 0.055, 0.175);
        vec3 bot = vec3(0.24, 0.12, 0.14);
        vec3 col = mix(bot, mid, smoothstep(0.04, 0.42, uv.y));
        col = mix(col, top, smoothstep(0.38, 0.94, uv.y));
        col += vec3(0.55, 0.28, 0.10) * exp(-max(0.0, uv.y - 0.06) * 8.0) * 0.48;

        // Crisp twinkling New Year night stars
        vec2 g = uv * vec2(66.0, 38.0);
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        float h = hash(id);
        if (h > 0.92 && uv.y > 0.36) {
          vec2 off = (vec2(hash(id + 1.7), hash(id + 3.3)) - 0.5) * 0.55;
          float d = length(f - off);
          col += vec3(1.0, 0.96, 0.85) * smoothstep(0.15, 0.01, d) * (0.55 + 0.45 * sin(uTime * 2.6 + h * 60.0));
        }

        // Far layered skyline
        float x2 = uv.x * 26.0 + 3.4;
        float b2 = floor(x2);
        float fx2 = fract(x2);
        float h2 = 0.20 + hash(vec2(b2, 7.0)) * 0.18;
        float stepTop2 = step(abs(fx2 - 0.5), 0.26) * 0.035;
        float in2 = step(uv.y, h2 + stepTop2);
        col = mix(col, vec3(0.045, 0.038, 0.085), in2 * 0.92);
        vec2 w2 = vec2(fx2 * 4.0, uv.y * 120.0);
        float lit2 = step(0.76, hash(vec2(b2 * 4.0 + floor(w2.x), floor(w2.y)))) * step(uv.y, h2 - 0.01) * step(0.32, fract(w2.x)) * step(0.42, fract(w2.y));
        col += vec3(1.0, 0.74, 0.38) * lit2 * 0.38;

        // Foreground Gatsby stepped Art-Deco skyscrapers + glowing golden spire beacons!
        float x1 = uv.x * 16.0;
        float b1 = floor(x1);
        float fx1 = fract(x1);
        float h1 = 0.11 + hash(vec2(b1, 1.0)) * 0.18;
        float tier = step(abs(fx1 - 0.5), 0.28) * 0.045;
        float spireH = step(0.72, hash(vec2(b1, 5.0))) * 0.11;
        float spire = step(abs(fx1 - 0.5), 0.045) * spireH;
        float in1 = step(uv.y, h1 + tier + spire);
        col = mix(col, vec3(0.018, 0.014, 0.032), in1);
        // Glowing warm gold pinnacle beacon on deco spires
        if (spireH > 0.05) {
          float bDist = length(vec2((fx1 - 0.5) * 1.4, (uv.y - (h1 + tier + spireH)) * 12.0));
          col += vec3(1.0, 0.84, 0.44) * exp(-bDist * 6.5) * 0.85;
        }
        vec2 w1 = vec2(fx1 * 5.0, uv.y * 92.0);
        float lit1 = step(0.72, hash(vec2(b1 * 5.0 + floor(w1.x), floor(w1.y)))) * step(uv.y, h1 - 0.01) * step(0.28, fract(w1.x)) * step(0.38, fract(w1.y));
        vec3 winCol = mix(vec3(1.0, 0.78, 0.42), vec3(0.95, 0.90, 0.78), hash(vec2(b1, floor(w1.y))));
        col += winCol * lit1 * 0.62;

        // Soft warm city-lights horizon bokeh haze
        col += vec3(0.32, 0.18, 0.08) * smoothstep(0.22, 0.0, uv.y) * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

class SpritePool {
  constructor(parent, count, texture, additive) {
    this.items = [];
    this.cursor = 0;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      parent.add(s);
      this.items.push({ s, vel: new THREE.Vector3(), life: 0, ttl: 1, grav: 0, drag: 0, size0: 0.1, size1: 0.1, alpha: 1, active: false });
    }
  }

  spawn(pos, vel, { ttl = 1, grav = -3, drag = 0, size0 = 0.1, size1 = 0.1, color = '#ffffff', alpha = 1 } = {}) {
    const it = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    it.active = true;
    it.s.visible = true;
    it.s.position.copy(pos);
    it.vel.copy(vel);
    it.life = 0;
    it.ttl = ttl;
    it.grav = grav;
    it.drag = drag;
    it.size0 = size0;
    it.size1 = size1;
    it.alpha = alpha;
    it.s.material.color.set(color);
    it.s.material.opacity = alpha;
    it.s.scale.setScalar(size0);
    return it;
  }

  clear() {
    for (const it of this.items) {
      it.active = false;
      it.s.visible = false;
    }
  }

  update(dt) {
    for (const it of this.items) {
      if (!it.active) continue;
      it.life += dt;
      if (it.life >= it.ttl) {
        it.active = false;
        it.s.visible = false;
        continue;
      }
      const k = it.life / it.ttl;
      it.vel.y += it.grav * dt;
      if (it.drag) it.vel.multiplyScalar(Math.max(0, 1 - it.drag * dt));
      it.s.position.addScaledVector(it.vel, dt);
      it.s.scale.setScalar(it.size0 + (it.size1 - it.size0) * k);
      it.s.material.opacity = it.alpha * (1 - k * k);
    }
  }
}

class Confetti {
  constructor(parent, count = 260) {
    const geo = new THREE.PlaneGeometry(0.042, 0.07);
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, metalness: 0.55, roughness: 0.35 });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.data = [];
    this.cursor = 0;
    this.dummy = new THREE.Object3D();
    const palette = ['#f2c14e', '#fbe7b5', '#e6e6ee', '#18171e', '#e8a39b', '#d9a441'];
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      col.set(palette[i % palette.length]);
      this.mesh.setColorAt(i, col);
      this.data.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), rv: new THREE.Vector3(), life: 0, active: false });
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceColor.needsUpdate = true;
    parent.add(this.mesh);
  }

  burst(pos, count, power = 2.6) {
    for (let i = 0; i < count; i++) {
      const d = this.data[this.cursor];
      this.cursor = (this.cursor + 1) % this.data.length;
      d.active = true;
      d.life = 0;
      d.p.copy(pos);
      const a = Math.random() * Math.PI * 2;
      const s = power * (0.35 + Math.random() * 0.65);
      d.v.set(Math.cos(a) * s * 0.6, 1.4 + Math.random() * power, Math.sin(a) * s * 0.6);
      d.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.rv.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    }
  }

  rain(count) {
    for (let i = 0; i < count; i++) {
      const d = this.data[this.cursor];
      this.cursor = (this.cursor + 1) % this.data.length;
      d.active = true;
      d.life = 0;
      d.p.set((Math.random() - 0.5) * 3.6, 2.6 + Math.random() * 1.2, -1.6 + Math.random() * 3.0);
      d.v.set((Math.random() - 0.5) * 0.4, -0.3, 0);
      d.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.rv.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    }
  }

  update(dt, time) {
    let any = false;
    for (let i = 0; i < this.data.length; i++) {
      const d = this.data[i];
      if (!d.active) continue;
      any = true;
      d.life += dt;
      d.v.y = Math.max(d.v.y - 4.2 * dt, -0.75);
      d.v.x *= 1 - 1.6 * dt;
      d.v.z *= 1 - 1.6 * dt;
      d.p.addScaledVector(d.v, dt);
      d.p.x += Math.sin(time * 3 + i) * 0.12 * dt;
      d.r.x += d.rv.x * dt;
      d.r.y += d.rv.y * dt;
      d.r.z += d.rv.z * dt;
      let s = 1;
      if (d.p.y < 0.01 && Math.abs(d.p.x) < 1.3 && Math.abs(d.p.z - 0.0) < 1.3) {
        d.p.y = 0.01;
        d.v.set(0, 0, 0);
        d.rv.set(0, 0, 0);
        d.r.x = -Math.PI / 2;
      }
      if (d.life > 5.5) s = Math.max(0, 1 - (d.life - 5.5) * 2);
      if (d.life > 6 || d.p.y < -1.2) {
        d.active = false;
        s = 0;
      }
      this.dummy.position.copy(d.p);
      this.dummy.rotation.copy(d.r);
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (any || this._wasAny) this.mesh.instanceMatrix.needsUpdate = true;
    this._wasAny = any;
  }
}

// ---------------- MAIN PARTY SCENE ----------------
export class PartyScene {
  constructor(scene, tex) {
    this.scene = scene;
    this.t = tex;
    this.time = 0;
    this.root = new THREE.Group();
    scene.add(this.root);

    this._mats();
    this._lights();
    this._room();
    this._table();
    this._bottle();
    this._coupes();
    this.guests = [null,
      new Guest('fox', 1, this.m, tex, this.root),
      new Guest('bear', 2, this.m, tex, this.root),
      new Guest('penguin', 3, this.m, tex, this.root)];

    this.fxPool = new SpritePool(this.root, 240, tex.bubble, false);
    this.glowPool = new SpritePool(this.root, 260, tex.spark, true);
    this.confetti = new Confetti(this.root, 280);
    this.shards = [];
    this.corkFlights = [];
    this.sprays = [];

    this.susanAngle = 0;
    this.susanTarget = 0;
    this.turnDir = 1;
    this.shake = 0;
    this.recoil = 0;
    this.bottleSquash = 0;
    this.pressure = 0;
    this.inDangerZone = false;
    this.chargeLevel = 0;
    this.tabAngle = 0;
    this.tabTarget = 0;
    this.corkAngle = 0;
    this.corkAngleTarget = 0;
    this.corkTargetY = this.corkBaseY;
    this.bottleDrop = null;
    this.activeSeat = 0;
    this.fwTimer = 1.0;
    this.celebrateT = 0;
    this.flashI = 0;
    this.listenT = 0;
    this.listenPop = null;
    this.spinRingT = 0;
    this.toastAnim = null;
    this.dareSeat = -1;
    this.dareT = 0;
    this.dareBolt = null;
  }

  _mats() {
    const t = this.t;
    this.m = {
      gold: new THREE.MeshPhysicalMaterial({ color: '#e8c169', metalness: 1, roughness: 0.24, clearcoat: 0.4, envMapIntensity: 1.35 }),
      goldGlow: new THREE.MeshPhysicalMaterial({ color: '#ffe18a', emissive: '#c98a1c', emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.2 }),
      lacquer: new THREE.MeshPhysicalMaterial({ map: t.tableTop, roughness: 0.2, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.7 }),
      lacquerPlain: new THREE.MeshPhysicalMaterial({ color: '#0b0a10', roughness: 0.25, metalness: 0.1, clearcoat: 0.8, envMapIntensity: 0.6 }),
      susan: new THREE.MeshPhysicalMaterial({ map: t.susan, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.2 }),
      bottle: new THREE.MeshPhysicalMaterial({ color: '#0d4024', roughness: 0.08, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.7 }),
      label: new THREE.MeshStandardMaterial({ map: t.label, roughness: 0.62, envMapIntensity: 0.5 }),
      neckLabel: new THREE.MeshStandardMaterial({ map: t.neckLabel, roughness: 0.4, metalness: 0.3, envMapIntensity: 0.8 }),
      foil: new THREE.MeshStandardMaterial({ map: t.foil, metalness: 0.85, roughness: 0.36, envMapIntensity: 1.3 }),
      cork: new THREE.MeshStandardMaterial({ map: t.cork, roughness: 0.92, envMapIntensity: 0.3 }),
      wire: new THREE.MeshStandardMaterial({ color: '#dcd6c8', metalness: 1, roughness: 0.3, envMapIntensity: 1.2 }),
      cap: new THREE.MeshStandardMaterial({ map: t.cap, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.2 }),
      coupeGlass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, clearcoat: 1, envMapIntensity: 2.0, depthWrite: false }),
      champagne: new THREE.MeshPhysicalMaterial({ color: '#f2c75c', emissive: '#7a560e', emissiveIntensity: 0.45, roughness: 0.12, transparent: true, opacity: 0.88, envMapIntensity: 1.2 }),
      furWhite: new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: 0.82, envMapIntensity: 0.45 }),
      furCream: new THREE.MeshStandardMaterial({ color: '#fbf1dc', roughness: 0.85, envMapIntensity: 0.4 }),
      furOrange: new THREE.MeshStandardMaterial({ color: '#df6d28', roughness: 0.78, envMapIntensity: 0.45 }),
      earPink: new THREE.MeshStandardMaterial({ color: '#e5c3b6', roughness: 0.8 }),
      penguinBlack: new THREE.MeshPhysicalMaterial({ color: '#16171e', roughness: 0.42, clearcoat: 0.35, envMapIntensity: 0.6 }),
      penguinWhite: new THREE.MeshStandardMaterial({ color: '#f6f3ec', roughness: 0.6, envMapIntensity: 0.45 }),
      cheekGold: new THREE.MeshStandardMaterial({ color: '#f0b530', roughness: 0.5 }),
      beak: new THREE.MeshPhysicalMaterial({ color: '#f29a1e', roughness: 0.4, clearcoat: 0.5 }),
      eyeWhite: new THREE.MeshPhysicalMaterial({ color: '#fffdf8', roughness: 0.25, clearcoat: 0.8 }),
      pupil: new THREE.MeshPhysicalMaterial({ color: '#08080c', roughness: 0.18, clearcoat: 0.6, envMapIntensity: 0.5 }),
      glint: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      irisGreen: new THREE.MeshPhysicalMaterial({ color: '#2f9a5c', roughness: 0.15, clearcoat: 1 }),
      nose: new THREE.MeshPhysicalMaterial({ color: '#16121a', roughness: 0.2, clearcoat: 1 }),
      mouth: new THREE.MeshStandardMaterial({ color: '#2a0f14', roughness: 0.6 }),
      browDark: new THREE.MeshStandardMaterial({ color: '#6a2c10', roughness: 0.8 }),
      browLight: new THREE.MeshStandardMaterial({ color: '#b9ad9a', roughness: 0.8 }),
      sequin: new THREE.MeshStandardMaterial({ map: t.sequin, metalness: 0.75, roughness: 0.3, envMapIntensity: 1.4 }),
      tux: new THREE.MeshPhysicalMaterial({ color: '#121118', roughness: 0.45, clearcoat: 0.3, sheen: 0.6, sheenColor: '#5a5466', envMapIntensity: 0.6 }),
      shirt: new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.55 }),
      silkBlack: new THREE.MeshPhysicalMaterial({ color: '#0b0b10', roughness: 0.35, clearcoat: 0.6, envMapIntensity: 0.7 }),
      pearl: new THREE.MeshPhysicalMaterial({ color: '#f6f0e4', roughness: 0.18, clearcoat: 1, envMapIntensity: 1.2 }),
      emerald: new THREE.MeshPhysicalMaterial({ color: '#1bb36a', emissive: '#0a5c34', emissiveIntensity: 0.5, roughness: 0.08, clearcoat: 1 }),
      hatStripe: new THREE.MeshStandardMaterial({ map: t.hatStripe, metalness: 0.5, roughness: 0.4, envMapIntensity: 1.0 }),
      foam: new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.75, emissive: '#3c3428', emissiveIntensity: 0.35 }),
      balloonGold: new THREE.MeshPhysicalMaterial({ color: '#e9c15f', metalness: 1, roughness: 0.16, clearcoat: 1, envMapIntensity: 1.5 }),
      balloonBlack: new THREE.MeshPhysicalMaterial({ color: '#141219', metalness: 0.4, roughness: 0.15, clearcoat: 1, envMapIntensity: 1.3 }),
      balloonPearl: new THREE.MeshPhysicalMaterial({ color: '#f3dfc0', metalness: 0.6, roughness: 0.2, clearcoat: 1, envMapIntensity: 1.3 }),
      curtain: new THREE.MeshPhysicalMaterial({ color: '#141a38', roughness: 0.85, sheen: 0.8, sheenColor: '#3a4c8c', envMapIntensity: 0.4 }),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a').multiplyScalar(2.2) }),
      sconceGlass: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2a8').multiplyScalar(1.55) }),
      frameBrass: new THREE.MeshStandardMaterial({ color: '#cfa54a', metalness: 0.78, roughness: 0.44, envMapIntensity: 0.68 }),
      sillWood: new THREE.MeshStandardMaterial({ color: '#13101a', roughness: 0.58, metalness: 0.08, envMapIntensity: 0.22 }),
      floor: new THREE.MeshStandardMaterial({ map: t.floor, roughness: 0.56, metalness: 0.08, envMapIntensity: 0.34 }),
    };
  }

  _lights() {
    this.hemi = new THREE.HemisphereLight('#ffe2b8', '#160d0a', 0.5);
    this.scene.add(this.hemi);

    this.key = new THREE.SpotLight('#ffe3bd', 60, 20, Math.PI * 0.26, 0.6, 1.6);
    this.key.position.set(0.8, 6.8, 3.6);
    this.key.target.position.set(0, 0.3, -0.3);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -0.0006;
    this.scene.add(this.key);
    this.scene.add(this.key.target);

    this.rim = new THREE.DirectionalLight('#7a94df', 0.46);
    this.rim.position.set(-1.5, 3.2, -5.5);
    this.scene.add(this.rim);

    // Soft frontal face light so the guests read clearly & warmly
    this.faceFill = new THREE.DirectionalLight('#fff0dc', 1.1);
    this.faceFill.position.set(0.4, 3.6, 6.0);
    this.faceFill.target.position.set(0, 0.9, -1.0);
    this.scene.add(this.faceFill);
    this.scene.add(this.faceFill.target);

    this.lampL = new THREE.PointLight('#ffb35c', 6, 9, 1.6);
    this.lampL.position.set(-2.3, 1.8, -1.4);
    this.scene.add(this.lampL);
    this.lampR = new THREE.PointLight('#ffb35c', 6, 9, 1.6);
    this.lampR.position.set(2.3, 1.8, -1.4);
    this.scene.add(this.lampR);

    this.fwLight = new THREE.PointLight('#ffd27a', 0, 12, 1.4);
    this.fwLight.position.set(0, 2.2, -3.4);
    this.scene.add(this.fwLight);
  }

  _room() {
    const m = this.m;
    // Back wall with a grand window opening
    const wallZ = -4.0;
    const WX = 2.1;
    const WB = 0.35;
    const WT = 2.85;
    const addWall = (x, y, w, h) => {
      const mat = new THREE.MeshStandardMaterial({ map: this.t.makeWallTex(w / 1.4, h / 1.4), roughness: 0.82, envMapIntensity: 0.35 });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      p.position.set(x, y, wallZ);
      this.root.add(p);
    };
    addWall(-(6 + WX) / 2, 2.5, 6 - WX, 7);
    addWall((6 + WX) / 2, 2.5, 6 - WX, 7);
    addWall(0, (WT + 6) / 2, WX * 2, 6 - WT);
    addWall(0, (WB - 1) / 2, WX * 2, WB + 1);

    this.skyMat = createSkyMat();
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(11, 6.5), this.skyMat);
    sky.position.set(0, 2.0, -5.3);
    this.root.add(sky);

    // Satin antique-brass deco window frame & mullions (refined gleam, ZERO hot bloom!)
    const bar = (x, y, w, h, d = 0.1) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.frameBrass);
      b.position.set(x, y, wallZ + 0.03);
      this.root.add(b);
    };
    bar(0, WT, WX * 2 + 0.16, 0.12);
    // Matte obsidian-lacquer window sill with slim gold lip (ZERO blown-out white glare bar!)
    const sill = new THREE.Mesh(new THREE.BoxGeometry(WX * 2 + 0.34, 0.16, 0.22), m.sillWood);
    sill.position.set(0, WB, wallZ + 0.04);
    this.root.add(sill);
    bar(0, WB + 0.075, WX * 2 + 0.34, 0.025, 0.23);
    bar(-WX, (WB + WT) / 2, 0.12, WT - WB);
    bar(WX, (WB + WT) / 2, 0.12, WT - WB);
    [-1.05, 0, 1.05].forEach((x) => bar(x, (WB + WT) / 2, 0.045, WT - WB, 0.05));
    bar(0, 2.2, WX * 2, 0.045, 0.05);
    // Stepped crown
    [[1.8, 0.08, WT + 0.11], [1.1, 0.08, WT + 0.19], [0.5, 0.08, WT + 0.27]].forEach(([w, h, y]) => bar(0, y, w, h, 0.08));
    // Sunburst rays above window
    for (let i = 0; i < 13; i++) {
      const a = (i / 12) * Math.PI;
      const ray = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.9, 0.02), m.gold);
      ray.position.set(Math.cos(a) * 0.95, WT + 0.3 + Math.sin(a) * 0.45, wallZ + 0.01);
      ray.rotation.z = a - Math.PI / 2;
      this.root.add(ray);
    }

    // Art-Deco Fluted Frosted-Glass & Brass Wall Sconces flanking both sides of the lounge!
    [-1, 1].forEach((s) => {
      const sg = new THREE.Group();
      sg.position.set(s * 2.72, 1.65, wallZ + 0.22);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.04), m.gold);
      sg.add(back);
      [-0.045, 0, 0.045].forEach((ox, idx) => {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.44 - Math.abs(idx - 1) * 0.08, 10), m.sconceGlass);
        cyl.position.set(ox, 0.04, 0.05);
        sg.add(cyl);
      });
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.t.softCircle, color: '#ffca72', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.set(0.9, 1.1, 1);
      halo.position.z = 0.08;
      sg.add(halo);
      this.root.add(sg);
    });

    // Brass Champagne Ice Bucket on Side Stand in rear-right penthouse corner
    const bucket = new THREE.Group();
    bucket.position.set(2.05, -0.35, -2.25);
    bucket.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.28, 20), m.gold));
    bucket.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 0.72, 14), m.gold).translateY(-0.50));
    const ice = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#ddf4ff', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.78 }));
    ice.scale.set(1, 0.45, 1);
    ice.position.y = 0.12;
    bucket.add(ice);
    this.root.add(bucket);

    // Floating Golden Champagne Stardust Motes drifting through the chandelier light!
    const moteCount = 56;
    const motePos = new Float32Array(moteCount * 3);
    this.moteData = [];
    for (let i = 0; i < moteCount; i++) {
      const mx = (Math.random() - 0.5) * 4.8;
      const my = 0.15 + Math.random() * 2.9;
      const mz = -3.0 + Math.random() * 4.2;
      motePos[i * 3] = mx; motePos[i * 3 + 1] = my; motePos[i * 3 + 2] = mz;
      this.moteData.push({ x: mx, y: my, z: mz, ph: Math.random() * 6.28, spd: 0.12 + Math.random() * 0.18 });
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    this.dustMotes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
      map: this.t.softCircle,
      color: '#ffe6a6',
      size: 0.065,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.root.add(this.dustMotes);

    // Midnight velvet drapes
    [-1, 1].forEach((s) => {
      for (let p = 0; p < 3; p++) {
        const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 3.6, 12), m.curtain);
        pleat.position.set(s * (2.22 + p * 0.22), 1.75, wallZ + 0.22 + p * 0.03);
        this.root.add(pleat);
      }
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 18), m.gold);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(s * 2.42, 1.1, wallZ + 0.3);
      this.root.add(tie);
    });

    // Floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), m.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.2, 0);
    this.root.add(floor);

    // String lights (two catenary strands)
    this.bulbs = [];
    [[2.62, 0.38, -3.85], [2.35, 0.3, -3.6]].forEach(([y0, sag, z], strand) => {
      const N = 15;
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const x = -2.4 + u * 4.8;
        const y = y0 - sag * 4 * u * (1 - u);
        pts.push(new THREE.Vector3(x, y, z));
        if (i > 0 && i < N) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), m.bulb);
          b.position.set(x, y - 0.04, z);
          this.root.add(b);
          const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.t.softCircle, color: '#ffcf7a', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
          glow.position.copy(b.position);
          glow.scale.setScalar(0.24);
          this.root.add(glow);
          this.bulbs.push({ glow, phase: i * 1.3 + strand * 2 });
        }
      }
      const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2a2218' }));
      this.root.add(wire);
    });

    // Balloons
    this.balloons = [];
    const bdefs = [
      [-1.95, 1.55, -2.9, m.balloonGold], [-2.25, 2.05, -3.25, m.balloonBlack], [-1.62, 2.15, -3.4, m.balloonPearl],
      [1.95, 1.6, -2.9, m.balloonBlack], [2.25, 2.1, -3.25, m.balloonGold], [1.6, 2.2, -3.4, m.balloonPearl],
    ];
    bdefs.forEach(([x, y, z, mat], i) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.add(sph(0.22, mat, 0, 0, 0, 1, 1.16, 1, 22));
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 8), mat);
      knot.position.y = -0.27;
      knot.rotation.x = Math.PI;
      g.add(knot);
      const str = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.29, 0), new THREE.Vector3(0.05, -0.8, 0.02), new THREE.Vector3(-0.03, -1.4, 0)]),
        new THREE.LineBasicMaterial({ color: '#cfb27a', transparent: true, opacity: 0.6 })
      );
      g.add(str);
      this.root.add(g);
      this.balloons.push({ g, baseY: y, phase: i * 1.7 });
    });

    // Gold foil "2027" balloons — the hero New Year centerpiece
    this.digits = new THREE.Group();
    this.digits.position.set(0, 2.3, -3.55);
    const P = (x, y) => new THREE.Vector3(x, y, 0);
    const shapes = {
      2: [P(-0.15, 0.13), P(-0.06, 0.23), P(0.07, 0.23), P(0.15, 0.13), P(0.1, 0.01), P(-0.15, -0.22), P(0.17, -0.22)],
      0: null,
      7: [P(-0.16, 0.22), P(0.0, 0.225), P(0.16, 0.22), P(0.07, 0.04), P(-0.03, -0.23)],
    };
    const makeDigit = (d, x) => {
      const g = new THREE.Group();
      g.position.x = x;
      let pts;
      if (d === 0) {
        const curve = new THREE.EllipseCurve(0, 0, 0.14, 0.22, 0, Math.PI * 2, false, 0);
        const m2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve.getPoints(28).slice(0, -1).map((p) => P(p.x, p.y)), true), 48, 0.068, 10, true), m.balloonGold);
        g.add(m2);
      } else {
        pts = shapes[d];
        g.add(tube(pts, 0.068, m.balloonGold, 48));
        g.add(sph(0.068, m.balloonGold, pts[0].x, pts[0].y, 0, 1, 1, 1, 12));
        g.add(sph(0.068, m.balloonGold, pts[pts.length - 1].x, pts[pts.length - 1].y, 0, 1, 1, 1, 12));
      }
      this.digits.add(g);
      return g;
    };
    this.digitMeshes = [makeDigit(2, -0.63), makeDigit(0, -0.21), makeDigit(2, 0.21), makeDigit(7, 0.63)];
    this.root.add(this.digits);
  }

  _table() {
    const m = this.m;
    // Sleek r=1.18 Obsidian-Marble & Gold Art-Deco Table (100% clear of all 3 seated guests!)
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.08, 64), [m.lacquerPlain, m.lacquer, m.lacquerPlain]);
    top.position.y = -0.04;
    top.receiveShadow = true;
    this.root.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.032, 12, 72), m.gold);
    rim.rotation.x = Math.PI / 2;
    this.root.add(rim);
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(1.19, 1.19, 0.034, 64, 1, true), m.gold);
    apron.position.y = -0.074;
    this.root.add(apron);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 1.1, 24), m.lacquerPlain);
    pedestal.position.y = -0.65;
    this.root.add(pedestal);
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 32), m.gold);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = -0.95;
    this.root.add(pedRing);

    // Scattered gleaming gold New Year confetti stars resting flat on the marble table
    const starGeo = new THREE.OctahedronGeometry(0.022, 0);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.399 + 0.5;
      const r = 0.58 + (i % 4) * 0.14;
      const st = new THREE.Mesh(starGeo, m.goldGlow);
      st.scale.set(1, 0.2, 1);
      st.position.set(Math.cos(a) * r, 0.005, Math.sin(a) * r);
      this.root.add(st);
    }

    // Compact r=0.42 Engraved Brass Lazy Susan (zero clipping with coupes even when tipped!)
    this.susan = new THREE.Group();
    this.susan.position.copy(BOTTLE_CENTER);
    this.root.add(this.susan);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 48), [m.gold, m.susan, m.gold]);
    disc.position.y = 0.02;
    disc.receiveShadow = true;
    this.susan.add(disc);
    const susanLip = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.016, 8, 48), m.gold);
    susanLip.rotation.x = Math.PI / 2;
    susanLip.position.y = 0.042;
    this.susan.add(susanLip);

    // Sleek outer-rim seat glow arcs cleanly outside the glasses (ZERO white blowout!)
    this.seatArcs = SEAT_ANGLE.map((a, i) => {
      const half = 0.32;
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#f4c658'), transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const r0 = 1.07;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 0.055, 40, 1, a - Math.PI / 2 - half, half * 2), mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.004;
      this.root.add(ring);
      return ring;
    });

    // Orbiting directional turn-order chevrons hugging the lazy susan rim (r=0.49, 100% clear of coupes!)
    this.dirRing = new THREE.Group();
    this.dirRing.position.set(BOTTLE_CENTER.x, 0.016, BOTTLE_CENTER.z);
    this.dirArrowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffd97a').multiplyScalar(1.35),
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const arrowGeo = new THREE.ConeGeometry(0.036, 0.095, 3);
    arrowGeo.rotateZ(-Math.PI / 2);
    this.dirArrows = [];
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const ar = new THREE.Mesh(arrowGeo, this.dirArrowMat);
      ar.position.set(Math.sin(a) * 0.49, 0, Math.cos(a) * 0.49);
      ar.rotation.y = a;
      this.dirRing.add(ar);
      this.dirArrows.push(ar);
    }
    this.root.add(this.dirRing);

    // Expanding violet-gold vortex ring for SPIN prop!
    this.spinRing = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.48, 48),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#d89eff').multiplyScalar(1.7), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    );
    this.spinRing.rotation.x = -Math.PI / 2;
    this.spinRing.position.set(BOTTLE_CENTER.x, 0.03, BOTTLE_CENTER.z);
    this.root.add(this.spinRing);
  }

  _bottle() {
    const m = this.m;
    this.bottleRig = new THREE.Group();
    this.bottleRig.position.y = 0.04;
    this.susan.add(this.bottleRig);
    const S = 0.96;
    this.bottleRig.scale.setScalar(S);

    const prof = [v2(0, 0), v2(0.25, 0), v2(0.29, 0.015), v2(0.305, 0.05), v2(0.305, 0.5), v2(0.295, 0.56), v2(0.26, 0.64), v2(0.19, 0.74), v2(0.135, 0.82), v2(0.11, 0.9), v2(0.104, 0.98), v2(0.112, 1.0), v2(0.114, 1.03), v2(0.1, 1.045), v2(0.08, 1.045)];
    const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 44), m.bottle);
    glass.castShadow = true;
    this.bottleRig.add(glass);

    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.309, 0.309, 0.3, 48, 1, true, -1.25, 2.5), m.label);
    label.position.y = 0.29;
    this.bottleRig.add(label);
    // Embossed 3D gold-foil crest medallion on the bottle shoulder
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), m.goldGlow);
    crest.scale.set(1, 1.3, 0.35);
    crest.position.set(0, 0.58, 0.29);
    crest.rotation.x = -0.35;
    this.bottleRig.add(crest);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.13, 0.06, 32, 1, true), m.neckLabel);
    neck.position.y = 0.855;
    this.bottleRig.add(neck);
    const foil = new THREE.Mesh(new THREE.LatheGeometry([v2(0.119, 0.885), v2(0.112, 0.93), v2(0.11, 0.98), v2(0.118, 1.0), v2(0.12, 1.035), v2(0.106, 1.052), v2(0.07, 1.054)], 32), m.foil);
    this.bottleRig.add(foil);

    this.corkBaseY = 1.045;
    this.corkGroup = new THREE.Group();
    this.corkGroup.position.y = this.corkBaseY;
    this.bottleRig.add(this.corkGroup);
    const corkMesh = new THREE.Mesh(new THREE.LatheGeometry([v2(0, 0), v2(0.085, 0), v2(0.088, 0.03), v2(0.1, 0.045), v2(0.112, 0.08), v2(0.105, 0.11), v2(0.07, 0.13), v2(0, 0.135)], 24), m.cork);
    corkMesh.castShadow = true;
    this.corkGroup.add(corkMesh);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 24), [m.wire, m.cap, m.wire]);
    cap.position.y = 0.14;
    this.corkGroup.add(cap);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const p1 = new THREE.Vector3(Math.sin(a) * 0.066, 0.138, Math.cos(a) * 0.066);
      const p2 = new THREE.Vector3(Math.sin(a) * 0.113, 0.07, Math.cos(a) * 0.113);
      const p3 = new THREE.Vector3(Math.sin(a) * 0.12, -0.03, Math.cos(a) * 0.12);
      this.corkGroup.add(rod(p1, p2, 0.005, m.wire));
      this.corkGroup.add(rod(p2, p3, 0.005, m.wire));
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.121, 0.006, 6, 28), m.wire);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.03;
    this.corkGroup.add(ring);
    this.tab = new THREE.Group();
    this.tab.position.set(0, -0.05, 0.128);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 14), m.wire);
    loop.position.y = -0.024;
    this.tab.add(loop);
    this.corkGroup.add(this.tab);
    this.corkProto = this.corkGroup;

    // Listen sonar ring + Red-Zone pressurized neck aura + Hold-charge halo!
    this.listenRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fe8ff').multiplyScalar(1.7), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.listenRing.rotation.x = Math.PI / 2;
    this.listenRing.position.y = 0.96;
    this.bottleRig.add(this.listenRing);

    this.pressureGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff6a3a').multiplyScalar(1.8),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.pressureGlow = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 32), this.pressureGlowMat);
    this.pressureGlow.rotation.x = Math.PI / 2;
    this.pressureGlow.position.y = 1.01;
    this.bottleRig.add(this.pressureGlow);

    this.chargeHaloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffe590').multiplyScalar(1.9),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.chargeHalo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 36), this.chargeHaloMat);
    this.chargeHalo.rotation.x = Math.PI / 2;
    this.chargeHalo.position.y = 1.08;
    this.bottleRig.add(this.chargeHalo);
  }

  _coupes() {
    const m = this.m;
    const glassGeo = new THREE.LatheGeometry([v2(0, 0), v2(0.068, 0), v2(0.072, 0.008), v2(0.013, 0.02), v2(0.011, 0.12), v2(0.02, 0.135), v2(0.088, 0.15), v2(0.112, 0.175), v2(0.116, 0.182)], 24);
    const liquidGeo = new THREE.LatheGeometry([v2(0, 0.142), v2(0.078, 0.152), v2(0.102, 0.172), v2(0, 0.172)], 20);
    const goldRimGeo = new THREE.TorusGeometry(0.114, 0.005, 6, 24);
    goldRimGeo.rotateX(Math.PI / 2);
    this.coupes = SEAT_POS.map((p, seat) => {
      const dir = new THREE.Vector3(p.x, 0, p.z).normalize();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      // Placed cleanly at r=0.84..0.88: 0.35 units outside turntable & 0.32 inside table rim (ZERO clipping!)
      const base = dir.clone().multiplyScalar(seat === 0 ? 0.88 : 0.84);
      return [-1, 1].map((s) => {
        const g = new THREE.Group();
        g.position.copy(base).addScaledVector(perp, s * (seat === 0 ? 0.15 : 0.135));
        const glass = new THREE.Mesh(glassGeo, m.coupeGlass);
        glass.renderOrder = 5;
        const rim = new THREE.Mesh(goldRimGeo, m.gold);
        rim.position.y = 0.181;
        const liquid = new THREE.Mesh(liquidGeo, m.champagne);
        g.add(liquid, glass, rim);
        const spill = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), new THREE.MeshPhysicalMaterial({ color: '#e7bd56', roughness: 0.05, transparent: true, opacity: 0.52, clearcoat: 1, depthWrite: false }));
        spill.rotation.x = -Math.PI / 2;
        spill.position.y = 0.003;
        spill.visible = false;
        this.root.add(spill);
        spill.position.x = g.position.x + dir.x * 0.04;
        spill.position.z = g.position.z + dir.z * 0.04;
        this.root.add(g);
        return { g, liquid, spill, up: true, t: 1, fall: new THREE.Vector3(-dir.z * s, 0, dir.x * s) };
      });
    });
  }

  // -------- Public API --------
  faceSeat(i) {
    const target = SEAT_ANGLE[i];
    let d = target - (((this.susanTarget % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.susanTarget += d;
    this.activeSeat = i;
  }

  spinFlourish(dir) {
    this.turnDir = dir;
    this.susanTarget += dir * Math.PI * 2;
    this.spinRingT = 1.0;
    this.dirArrows.forEach((ar, k) => {
      const a = (k / 4) * Math.PI * 2;
      ar.rotation.y = a + (dir < 0 ? Math.PI : 0);
    });
    const center = new THREE.Vector3(BOTTLE_CENTER.x, 0.25, BOTTLE_CENTER.z);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.glowPool.spawn(center, new THREE.Vector3(Math.cos(a) * 1.4, 0.5 + Math.random() * 0.6, Math.sin(a) * 1.4), { ttl: 0.6, grav: -1.2, size0: 0.14, size1: 0.02, color: i % 2 ? '#e2b8ff' : '#ffe394', alpha: 1 });
    }
  }

  setPressure(ratio, danger = false) {
    this.pressure = ratio;
    this.inDangerZone = danger;
  }

  setCharge(level) {
    this.chargeLevel = level;
  }

  twistClick(danger, actorSeat = 0) {
    this.tabTarget += (Math.PI * 2) / 3;
    this.corkAngleTarget += Math.PI * 0.65;
    this.corkTargetY = Math.min(this.corkTargetY + (danger ? 0.022 : 0.015), this.corkBaseY + 0.165);
    this.shake = Math.max(this.shake, danger ? 0.85 : 0.42);
    this.bottleSquash = danger ? 1.0 : 0.65;
    if (actorSeat > 0 && this.guests[actorSeat] && this.guests[actorSeat].twistPunch) this.guests[actorSeat].twistPunch();
    const top = this.corkWorld(tmpV2);
    const sparkCount = danger ? 14 : 7;
    for (let i = 0; i < sparkCount; i++) {
      const a = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.4;
      const sp = (danger ? 1.05 : 0.65) + Math.random() * 0.5;
      this.glowPool.spawn(top, new THREE.Vector3(Math.cos(a) * sp, 0.55 + Math.random() * 0.85, Math.sin(a) * sp), {
        ttl: danger ? 0.55 : 0.38,
        grav: -2.2,
        size0: danger ? 0.13 : 0.09,
        size1: 0.015,
        color: danger ? (i % 2 ? '#ff8b4a' : '#ffe896') : '#ffeaa8',
        alpha: 1,
      });
    }
    if (danger) {
      for (let i = 0; i < 8; i++) {
        this.fxPool.spawn(top, new THREE.Vector3((Math.random() - 0.5) * 0.75, 0.55 + Math.random() * 0.7, (Math.random() - 0.5) * 0.75), { ttl: 0.65, grav: -1.1, size0: 0.035, size1: 0.085, color: '#fff8ea', alpha: 0.92 });
      }
    }
  }

  corkWorld(out) {
    return this.corkGroup.getWorldPosition(out).add(tmpV.set(0, 0.08, 0));
  }

  guestHeadWorld(i, out) {
    return this.guests[i].head.getWorldPosition(out);
  }

  playerTarget(out) {
    return out.set(0, 1.85, 2.9);
  }

  popCork(seat, onImpact) {
    const from = this.corkWorld(new THREE.Vector3());
    const to = seat === 0 ? this.playerTarget(new THREE.Vector3()) : this.guestHeadWorld(seat, new THREE.Vector3()).add(new THREE.Vector3(0, 0.12, 0));
    const fly = this.corkGroup.clone(true);
    this.corkGroup.visible = false;
    fly.position.copy(from);
    fly.scale.setScalar(0.96);
    this.root.add(fly);
    this.corkFlights.push({ mesh: fly, from, to, t: 0, dur: seat === 0 ? 0.3 : 0.36, onImpact, seat, phase: 'fly', vel: new THREE.Vector3(), life: 0 });
    this.sprays.push({ t: 0, dur: 0.95, from: from.clone(), to: to.clone() });
    this.shake = 1.2;
    this.recoil = 1;
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      this.glowPool.spawn(from, new THREE.Vector3(Math.cos(a) * 1.6, 1 + Math.random() * 2, Math.sin(a) * 1.6), { ttl: 0.55, grav: -3, size0: 0.14, size1: 0.02, color: i % 2 ? '#ffe7a0' : '#ffffff', alpha: 1 });
    }
    this.confetti.burst(from, 80, 2.8);
    this.flashI = 3;
    this.fwLight.color.set('#ffe6a8');
  }

  resetBottle() {
    for (const f of this.corkFlights) f.mesh.parent && f.mesh.parent.remove(f.mesh);
    this.corkFlights = [];
    this.corkGroup.visible = true;
    this.corkGroup.position.y = this.corkBaseY;
    this.corkTargetY = this.corkBaseY;
    this.corkAngle = 0;
    this.corkAngleTarget = 0;
    this.corkGroup.rotation.y = 0;
    this.tabAngle = 0;
    this.tabTarget = 0;
    this.tab.rotation.z = 0;
    this.pressure = 0;
    this.inDangerZone = false;
    this.chargeLevel = 0;
    this.bottleSquash = 0;
    this.bottleDrop = { t: 0 };
    this.bottleRig.position.y = 1.6;
  }

  setActiveSeat(i) {
    this.activeSeat = i;
  }

  listenFx(isPop = null) {
    this.listenT = 1.25;
    this.listenPop = isPop;
    const col = isPop === true ? '#ff6a55' : (isPop === false ? '#7ef0b2' : '#9fe8ff');
    this.listenRing.material.color.set(col).multiplyScalar(1.8);
  }

  toastFx(seat) {
    const row = this.coupes[seat] || [];
    const alive = row.filter((c) => c.up);
    if (!alive.length) return;
    this.toastAnim = { seat, coupes: alive, t: 0 };
    const p = alive[0].g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.42, 0));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.glowPool.spawn(p, new THREE.Vector3(Math.cos(a) * 0.9, 0.5 + Math.random() * 0.7, Math.sin(a) * 0.9), { ttl: 0.65, grav: -1.6, size0: 0.13, size1: 0.02, color: '#ffe89c', alpha: 1 });
    }
  }

  dareFx(toSeat, fromSeat = -1) {
    this.dareSeat = toSeat;
    this.dareT = 1.6;
    const to = SEAT_POS[toSeat].clone().setY(0.55);
    const from = fromSeat >= 0 ? SEAT_POS[fromSeat].clone().setY(0.55) : BOTTLE_CENTER.clone().setY(0.6);
    this.dareBolt = { from, to, t: 0 };
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      this.glowPool.spawn(to, new THREE.Vector3(Math.cos(a) * 1.1, 0.6 + Math.random() * 0.9, Math.sin(a) * 1.1), { ttl: 0.55, grav: -2.2, size0: 0.14, size1: 0.02, color: i % 2 ? '#ff6a45' : '#ffd878', alpha: 1 });
    }
  }

  rewardBurst(big = false) {
    const top = this.corkWorld(new THREE.Vector3());
    const n = big ? 28 : 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const sp = (big ? 1.5 : 1.0) + Math.random() * 0.7;
      this.glowPool.spawn(top, new THREE.Vector3(Math.cos(a) * sp, 1.0 + Math.random() * 1.4, Math.sin(a) * sp), { ttl: 0.75, grav: -2.6, size0: 0.16, size1: 0.02, color: i % 2 ? '#ffe684' : '#8ff5be', alpha: 1 });
    }
    this.confetti.burst(top, big ? 75 : 30, big ? 2.8 : 1.9);
    this._firework(big);
    if (big) setTimeout(() => this._firework(true), 220);
  }

  setLives(seat, lives, animate) {
    this.coupes[seat].forEach((c, k) => {
      const shouldUp = k < lives;
      if (c.up && !shouldUp) {
        c.up = false;
        if (animate) {
          c.t = 0;
          const p = c.g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.12, 0));
          this._shatter(p);
        } else {
          c.t = 1;
        }
        c.spill.visible = true;
      } else if (!c.up && shouldUp) {
        c.up = true;
        c.t = 1;
        c.spill.visible = false;
        c.g.rotation.set(0, 0, 0);
        c.g.position.y = 0;
        c.liquid.visible = true;
      }
    });
  }

  resetAll() {
    for (let s = 0; s < 4; s++) this.setLives(s, 2, false);
    for (let i = 1; i < 4; i++) this.guests[i].reset();
    this.turnDir = 1;
    this.dirArrows.forEach((ar, k) => { ar.rotation.y = (k / 4) * Math.PI * 2; });
    this.spinRingT = 0;
    this.toastAnim = null;
    this.dareBolt = null;
    this.celebrateT = 0;
    this.fxPool.clear();
    this.resetBottle();
  }

  _shatter(pos) {
    const geo = new THREE.OctahedronGeometry(0.03, 0);
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(geo, this.m.coupeGlass);
      mesh.position.copy(pos);
      this.root.add(mesh);
      const a = Math.random() * Math.PI * 2;
      this.shards.push({ mesh, vel: new THREE.Vector3(Math.cos(a) * (0.6 + Math.random()), 1 + Math.random() * 1.4, Math.sin(a) * (0.6 + Math.random())), life: 0 });
    }
    for (let i = 0; i < 10; i++) {
      this.fxPool.spawn(pos, new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.6 + Math.random(), (Math.random() - 0.5) * 1.2), { ttl: 0.6, grav: -4, size0: 0.04, size1: 0.02, color: '#f6d27a', alpha: 0.9 });
    }
  }

  confettiBurst(pos, n = 60, power = 2.6) {
    this.confetti.burst(pos, n, power);
  }

  celebrate(dur = 7) {
    this.celebrateT = dur;
    this.confetti.rain(120);
  }

  _firework(big = false) {
    const center = new THREE.Vector3((Math.random() - 0.5) * 3.6, 1.45 + Math.random() * 1.15, -4.75);
    const palettes = [['#ffd36e', '#fff3cc'], ['#ffffff', '#cfe0ff'], ['#ff8a7a', '#ffd0b8'], ['#9be6b8', '#e9fff1'], ['#f2b8ff', '#fff']];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    const n = big ? 34 : 24;
    const sp = big ? 1.15 : 0.85;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const b = (Math.random() - 0.5) * 0.6;
      this.glowPool.spawn(center, new THREE.Vector3(Math.cos(a) * sp, Math.sin(a) * sp + b, 0), { ttl: 1.3 + Math.random() * 0.4, grav: -0.55, drag: 0.9, size0: big ? 0.16 : 0.12, size1: 0.03, color: pal[i % 2], alpha: 1 });
    }
    this.flashI = Math.max(this.flashI, big ? 4 : 2.2);
    this.fwLight.color.set(pal[0]);
    return center;
  }

  update(dt, lookTarget, audio) {
    this.time += dt;
    const t = this.time;
    this.skyMat.uniforms.uTime.value = t;

    for (const b of this.bulbs) b.glow.material.opacity = 0.32 + Math.sin(t * 3 + b.phase) * 0.14;
    for (const b of this.balloons) {
      b.g.position.y = b.baseY + Math.sin(t * 0.9 + b.phase) * 0.05;
      b.g.rotation.z = Math.sin(t * 0.7 + b.phase) * 0.08;
    }
    this.digitMeshes.forEach((d, i) => {
      d.position.y = Math.sin(t * 1.2 + i * 0.9) * 0.035;
      d.rotation.z = Math.sin(t * 0.9 + i) * 0.05;
    });
    if (this.dustMotes) {
      const arr = this.dustMotes.geometry.attributes.position.array;
      for (let i = 0; i < this.moteData.length; i++) {
        const m2 = this.moteData[i];
        m2.y += dt * m2.spd;
        if (m2.y > 3.1) m2.y = 0.15;
        arr[i * 3] = m2.x + Math.sin(t * 0.7 + m2.ph) * 0.14;
        arr[i * 3 + 1] = m2.y;
        arr[i * 3 + 2] = m2.z + Math.cos(t * 0.6 + m2.ph) * 0.1;
      }
      this.dustMotes.geometry.attributes.position.needsUpdate = true;
    }

    // Lazy susan turning to face the active guest + orbiting turn-direction arrows
    this.susanAngle += (this.susanTarget - this.susanAngle) * Math.min(1, dt * 6.5);
    this.susan.rotation.y = this.susanAngle;
    this.dirRing.rotation.y += dt * this.turnDir * (this.spinRingT > 0 ? 4.5 : 0.75);
    if (this.spinRingT > 0) {
      this.spinRingT = Math.max(0, this.spinRingT - dt * 1.4);
      const k = 1 - this.spinRingT;
      this.spinRing.scale.setScalar(0.8 + k * 2.1);
      this.spinRing.material.opacity = Math.sin(k * Math.PI) * 0.9;
      this.dirArrowMat.color.set('#e2b8ff').multiplyScalar(1.8);
    } else {
      this.spinRing.material.opacity = 0;
      this.dirArrowMat.color.set('#ffd97a').multiplyScalar(1.35);
    }

    // Bottle drop-in + squash-and-stretch + visible cork wrenching
    if (this.bottleDrop) {
      this.bottleDrop.t = Math.min(1, this.bottleDrop.t + dt / 0.55);
      this.bottleRig.position.y = 0.04 + (1 - easeOutBounce(this.bottleDrop.t)) * 1.6;
      if (this.bottleDrop.t >= 1) this.bottleDrop = null;
    }

    this.bottleSquash = Math.max(0, this.bottleSquash - dt * 5.2);
    const sq = Math.sin(this.bottleSquash * Math.PI) * 0.11;
    const chSq = this.chargeLevel * 0.045;
    this.bottleRig.scale.set(0.96 * (1 + sq + chSq), 0.96 * (1 - sq * 1.15 - chSq * 1.2), 0.96 * (1 + sq + chSq));

    // Shudder, recoil & cork twist
    this.shake = Math.max(0, this.shake - dt * 2.4);
    const tremble = this.shake * 0.024 + this.pressure * (this.inDangerZone ? 0.011 : 0.003) + this.chargeLevel * 0.012;
    this.bottleRig.position.x = (Math.random() - 0.5) * tremble;
    this.bottleRig.position.z = (Math.random() - 0.5) * tremble;
    this.recoil = Math.max(0, this.recoil - dt * 3);
    this.bottleRig.rotation.x = -Math.sin(this.recoil * Math.PI) * 0.2;
    this.bottleRig.rotation.z = (Math.random() - 0.5) * tremble * 2.4;
    this.tabAngle += (this.tabTarget - this.tabAngle) * Math.min(1, dt * 16);
    this.tab.rotation.z = this.tabAngle;
    this.corkAngle += (this.corkAngleTarget - this.corkAngle) * Math.min(1, dt * 14);
    this.corkGroup.rotation.y = this.corkAngle;
    this.corkGroup.position.y += (this.corkTargetY - this.corkGroup.position.y) * Math.min(1, dt * 14);

    // Pressurized red-zone glow & hissing mist puffs around the cork!
    if (this.inDangerZone && this.corkGroup.visible) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (6 + this.pressure * 12));
      this.pressureGlowMat.opacity = (0.35 + this.pressure * 0.55) * (0.65 + pulse * 0.45);
      this.pressureGlow.scale.setScalar(0.95 + pulse * 0.28);
      if (Math.random() < dt * (2.5 + this.pressure * 6)) {
        const top = this.corkWorld(tmpV2);
        this.fxPool.spawn(top, new THREE.Vector3((Math.random() - 0.5) * 0.45, 0.4 + Math.random() * 0.45, (Math.random() - 0.5) * 0.45), { ttl: 0.45, grav: -0.4, size0: 0.025, size1: 0.075, color: '#fff4e0', alpha: 0.72 });
      }
    } else {
      this.pressureGlowMat.opacity *= Math.max(0, 1 - dt * 8);
    }

    // Hold-charge golden halo while player presses twist
    if (this.chargeLevel > 0.01 && this.corkGroup.visible) {
      this.chargeHaloMat.opacity = 0.35 + this.chargeLevel * 0.65;
      this.chargeHalo.scale.setScalar(0.75 + this.chargeLevel * 0.95);
    } else {
      this.chargeHaloMat.opacity *= Math.max(0, 1 - dt * 12);
    }

    // Listen sonar ring
    if (this.listenT > 0) {
      this.listenT -= dt;
      const k = Math.max(0, this.listenT / 1.25);
      const wave = (1 - k) * 2 % 1;
      this.listenRing.material.opacity = Math.sin(wave * Math.PI) * 0.95;
      this.listenRing.scale.setScalar(0.85 + wave * 1.45);
    } else {
      this.listenRing.material.opacity = 0;
    }

    // Toast clink animation (levitates coupe glasses into midair!)
    if (this.toastAnim) {
      this.toastAnim.t += dt * 1.55;
      const k = Math.min(1, this.toastAnim.t);
      const lift = Math.sin(k * Math.PI);
      this.toastAnim.coupes.forEach((c, idx) => {
        if (!c.up) return;
        c.g.position.y = lift * 0.34;
        c.g.rotation.z = (idx === 0 ? -1 : 1) * lift * 0.24;
      });
      if (k >= 1) {
        this.toastAnim.coupes.forEach((c) => { if (c.up) { c.g.position.y = 0; c.g.rotation.z = 0; } });
        this.toastAnim = null;
      }
    }

    // Dare fiery bolt streaking across the table
    if (this.dareBolt) {
      this.dareBolt.t += dt * 2.8;
      const k = Math.min(1, this.dareBolt.t);
      tmpV2.lerpVectors(this.dareBolt.from, this.dareBolt.to, k);
      tmpV2.y += Math.sin(k * Math.PI) * 0.45;
      this.glowPool.spawn(tmpV2, new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.2, (Math.random() - 0.5) * 0.3), { ttl: 0.3, grav: -0.6, size0: 0.16, size1: 0.02, color: '#ff7048', alpha: 1 });
      if (k >= 1) this.dareBolt = null;
    }

    // Seat arcs
    this.dareT = Math.max(0, this.dareT - dt);
    this.seatArcs.forEach((arc, i) => {
      const active = i === this.activeSeat;
      const target = active ? 0.56 + Math.sin(t * 5) * 0.14 : 0.08;
      arc.material.opacity += (target - arc.material.opacity) * Math.min(1, dt * 8);
      if (i === this.dareSeat && this.dareT > 0) arc.material.color.setRGB(1.45, 0.38, 0.25);
      else arc.material.color.setRGB(0.96, 0.78, 0.34);
    });

    for (let i = 1; i < 4; i++) this.guests[i].update(dt, t, lookTarget);

    // Coupes tipping over
    for (const row of this.coupes) {
      for (const c of row) {
        if (!c.up && c.t < 1) {
          c.t = Math.min(1, c.t + dt * 3.2);
          const e = 1 - (1 - c.t) * (1 - c.t);
          c.g.rotation.x = c.fall.z * e * 1.45;
          c.g.rotation.z = -c.fall.x * e * 1.45;
          c.g.position.y = Math.sin(e * Math.PI) * 0.06;
          if (c.t > 0.3) c.liquid.visible = false;
        }
      }
    }

    // Glass shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life += dt;
      s.vel.y -= 6 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += dt * 9;
      s.mesh.rotation.y += dt * 7;
      if (s.mesh.position.y < 0.01) {
        s.mesh.position.y = 0.01;
        s.vel.multiplyScalar(0.3);
        s.vel.y = Math.abs(s.vel.y) * 0.3;
      }
      if (s.life > 1.6) {
        this.root.remove(s.mesh);
        this.shards.splice(i, 1);
      }
    }

    // Flying corks
    for (let i = this.corkFlights.length - 1; i >= 0; i--) {
      const f = this.corkFlights[i];
      f.life += dt;
      if (f.phase === 'fly') {
        f.t = Math.min(1, f.t + dt / f.dur);
        f.mesh.position.lerpVectors(f.from, f.to, f.t);
        f.mesh.position.y += Math.sin(f.t * Math.PI) * 0.3;
        f.mesh.rotation.x += dt * 18;
        f.mesh.rotation.z += dt * 11;
        if (f.t >= 1) {
          if (f.onImpact) f.onImpact();
          if (f.seat === 0) {
            this.root.remove(f.mesh);
            this.corkFlights.splice(i, 1);
            continue;
          }
          f.phase = 'fall';
          f.vel.set((Math.random() - 0.5) * 1.2, 1.4, 0.0).add(tmpV.copy(f.from).sub(f.to).setY(0).normalize().multiplyScalar(0.9));
        }
      } else {
        f.vel.y -= 7 * dt;
        f.mesh.position.addScaledVector(f.vel, dt);
        f.mesh.rotation.x += dt * 8;
        const r = Math.hypot(f.mesh.position.x, f.mesh.position.z);
        if (f.mesh.position.y < 0.08 && r < 1.25) {
          f.mesh.position.y = 0.08;
          f.vel.y = Math.abs(f.vel.y) * 0.35;
          f.vel.x *= 0.7;
          f.vel.z *= 0.7;
        }
        if (f.life > 4 || f.mesh.position.y < -1.2) {
          this.root.remove(f.mesh);
          this.corkFlights.splice(i, 1);
        }
      }
    }

    // Champagne spray streams
    for (let i = this.sprays.length - 1; i >= 0; i--) {
      const s = this.sprays[i];
      s.t += dt;
      if (s.t > s.dur) {
        this.sprays.splice(i, 1);
        continue;
      }
      const dir = tmpV.subVectors(s.to, s.from);
      const dist = dir.length();
      dir.normalize();
      const n = 4;
      for (let k = 0; k < n; k++) {
        const speed = dist * (1.6 + Math.random() * 0.6);
        const v = new THREE.Vector3(
          dir.x * speed + (Math.random() - 0.5) * 0.8,
          dir.y * speed + 1.2 + Math.random() * 0.8,
          dir.z * speed + (Math.random() - 0.5) * 0.8
        );
        this.fxPool.spawn(s.from, v, { ttl: 0.55 + Math.random() * 0.25, grav: -4, drag: 0.6, size0: 0.05, size1: 0.2, color: Math.random() < 0.35 ? '#f7dc93' : '#fffaf0', alpha: 0.95 });
      }
    }

    // Drips from soaked guests
    for (let i = 1; i < 4; i++) {
      const g = this.guests[i];
      if (g.soakT > 0.3 && Math.random() < dt * 6) {
        const p = g.head.getWorldPosition(tmpV2).add(tmpV.set((Math.random() - 0.5) * 0.3, 0.1, 0.1));
        this.fxPool.spawn(p, new THREE.Vector3(0, -0.2, 0), { ttl: 0.8, grav: -3, size0: 0.035, size1: 0.02, color: '#fff6dc', alpha: 0.85 });
      }
    }

    this.fxPool.update(dt);
    this.glowPool.update(dt);
    this.confetti.update(dt, t);

    // Fireworks over the skyline
    this.fwTimer -= dt;
    if (this.celebrateT > 0) {
      this.celebrateT -= dt;
      if (this.fwTimer <= 0) {
        this._firework(true);
        if (audio) audio.fireworkBoom(0.8);
        this.fwTimer = 0.22 + Math.random() * 0.3;
      }
      if (Math.random() < dt * 3) this.confetti.rain(6);
    } else if (this.fwTimer <= 0) {
      this._firework(false);
      if (audio) audio.fireworkBoom(0.25);
      this.fwTimer = 2.2 + Math.random() * 2.4;
    }
    this.flashI = Math.max(0, this.flashI - dt * 5);
    this.fwLight.intensity = this.flashI * 6;
  }
}
