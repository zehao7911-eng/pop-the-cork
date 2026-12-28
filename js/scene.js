import * as THREE from '../vendor/three.module.min.js';

// Seat 0 = YOU (front, camera side), 1 = ROXY (left), 2 = BRUNO (back), 3 = WADDLES (right)
export const SEAT_POS = [
  new THREE.Vector3(0, 0, 1.32),
  new THREE.Vector3(-1.0, 0, -0.68),
  new THREE.Vector3(0, 0, -1.5),
  new THREE.Vector3(1.0, 0, -0.68),
];
export const SEAT_ANGLE = SEAT_POS.map((p) => Math.atan2(p.x, p.z));
const BOTTLE_CENTER = new THREE.Vector3(0, 0, 0.16);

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
        vec3 top = vec3(0.015, 0.02, 0.06);
        vec3 bot = vec3(0.09, 0.06, 0.14);
        vec3 col = mix(bot, top, smoothstep(0.05, 0.95, uv.y));
        col += vec3(0.34, 0.17, 0.06) * exp(-uv.y * 7.0) * 0.55;

        vec2 g = uv * vec2(70.0, 40.0);
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        float h = hash(id);
        if (h > 0.935 && uv.y > 0.42) {
          vec2 off = (vec2(hash(id + 1.7), hash(id + 3.3)) - 0.5) * 0.6;
          float d = length(f - off);
          col += vec3(1.0, 0.95, 0.85) * smoothstep(0.14, 0.0, d) * (0.55 + 0.45 * sin(uTime * 2.3 + h * 60.0));
        }

        // Far skyline
        float x2 = uv.x * 30.0 + 3.0;
        float b2 = floor(x2);
        float h2 = 0.20 + hash(vec2(b2, 7.0)) * 0.16;
        float in2 = step(uv.y, h2);
        col = mix(col, vec3(0.055, 0.045, 0.09), in2 * 0.92);
        vec2 w2 = vec2(fract(x2) * 3.0, uv.y * 110.0);
        float lit2 = step(0.80, hash(vec2(b2 * 3.0 + floor(w2.x), floor(w2.y)))) * in2 * step(0.35, fract(w2.x)) * step(0.4, fract(w2.y));
        col += vec3(1.0, 0.7, 0.36) * lit2 * 0.28;

        // Near skyline with a deco spire
        float x1 = uv.x * 18.0;
        float b1 = floor(x1);
        float h1 = 0.10 + hash(vec2(b1, 1.0)) * 0.17;
        float spire = step(abs(fract(x1) - 0.5), 0.06) * step(0.86, hash(vec2(b1, 5.0))) * 0.10;
        float in1 = step(uv.y, h1 + spire);
        col = mix(col, vec3(0.02, 0.016, 0.03), in1);
        vec2 w1 = vec2(fract(x1) * 4.0, uv.y * 80.0);
        float lit1 = step(0.74, hash(vec2(b1 * 4.0 + floor(w1.x), floor(w1.y)))) * step(uv.y, h1) * step(0.3, fract(w1.x)) * step(0.35, fract(w1.y));
        col += vec3(1.0, 0.74, 0.38) * lit1 * 0.5;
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

// ---------------- PARTY GUESTS ----------------
class Guest {
  constructor(kind, seatIdx, mats, tex, parent) {
    this.kind = kind;
    this.seatIdx = seatIdx;
    this.m = mats;
    this.t = tex;
    const p = SEAT_POS[seatIdx];
    this.root = new THREE.Group();
    this.baseY = kind === 'bear' ? -0.34 : -0.36;
    this.root.position.set(p.x, this.baseY, p.z);
    this.root.rotation.y = Math.atan2(-p.x, -p.z);
    this.root.scale.setScalar(kind === 'bear' ? 1.16 : 1.0);
    parent.add(this.root);

    this.upper = new THREE.Group();
    this.root.add(this.upper);
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 1.02, 0);
    this.upper.add(this.headPivot);
    this.head = new THREE.Group();
    this.head.position.set(0, 0.27, 0);
    this.headPivot.add(this.head);

    this.eyes = [];
    this.pupils = [];
    this.brows = [];
    this.hat = null;
    this.smile = null;
    this.oMouth = null;
    this.lowerBeak = null;

    this.mood = 'idle';
    this.moodT = 0;
    this.out = false;
    this.lean = 0;
    this.soakT = 0;
    this.blinkT = 1.5 + Math.random() * 3;
    this.phase = Math.random() * 6;
    this.cur = { tiltZ: 0, pitch: 0, brow: 0, mouth: 0, smile: 0.5, eye: 1 };

    if (kind === 'fox') this._buildFox();
    else if (kind === 'bear') this._buildBear();
    else this._buildPenguin();
    this._buildCommon();

    this.root.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
  }

  _arm(side, mat, pawMat, pawScale = 1) {
    const s = side;
    const arm = tube([
      new THREE.Vector3(s * 0.27, 0.9, 0.02),
      new THREE.Vector3(s * 0.38, 0.62, 0.18),
      new THREE.Vector3(s * 0.3, 0.42, 0.36),
    ], 0.085, mat, 16);
    this.upper.add(arm);
    const paw = sph(0.1 * pawScale, pawMat, s * 0.29, 0.4, 0.4, 1.1, 0.75, 1.25);
    this.upper.add(paw);
    return paw;
  }

  _eye(side, x, y, z, opts) {
    const eg = new THREE.Group();
    eg.position.set(side * x, y, z);
    eg.rotation.y = side * 0.32;
    if (opts.white) eg.add(sph(opts.white, this.m.eyeWhite, 0, 0, 0, opts.wsx || 1, opts.wsy || 1, 0.6, 14));
    const pg = new THREE.Group();
    pg.position.z = opts.pupilZ || 0.03;
    if (opts.iris) pg.add(sph(opts.iris, opts.irisMat, 0, 0, 0, 1, 1, 0.45, 12));
    pg.add(sph(opts.pupil, this.m.pupil, 0, 0, opts.iris ? 0.014 : 0, 1, 1, opts.iris ? 0.5 : 0.8, 12));
    pg.add(sph(opts.pupil * 0.36, this.m.glint, opts.pupil * 0.35, opts.pupil * 0.45, opts.pupil * 0.8, 1, 1, 1, 6));
    eg.add(pg);
    this.head.add(eg);
    this.eyes.push(eg);
    this.pupils.push({ g: pg, base: pg.position.clone() });
    return eg;
  }

  _brow(side, x, y, z, mat, w = 0.075) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, 0.022), mat);
    b.position.set(side * x, y, z);
    b.userData.side = side;
    b.userData.baseY = y;
    this.head.add(b);
    this.brows.push(b);
  }

  _mouth(y, z, r = 0.04) {
    this.smile = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 6, 14, Math.PI), this.m.mouth);
    this.smile.rotation.z = Math.PI;
    this.smile.position.set(0, y, z);
    this.head.add(this.smile);
    this.oMouth = sph(r * 0.8, this.m.mouth, 0, y - 0.01, z - 0.005, 1, 1, 0.5, 12);
    this.oMouth.visible = false;
    this.head.add(this.oMouth);
  }

  _buildFox() {
    const m = this.m;
    const torso = new THREE.Mesh(new THREE.LatheGeometry([
      v2(0, 0), v2(0.34, 0), v2(0.36, 0.22), v2(0.29, 0.52), v2(0.33, 0.74), v2(0.29, 0.9), v2(0.16, 0.99), v2(0.08, 1.04), v2(0, 1.05),
    ], 30), m.sequin);
    this.upper.add(torso);
    this.upper.add(sph(0.14, m.furCream, 0, 0.98, 0.04, 1.1, 0.75, 1.0));
    for (let k = 0; k < 13; k++) {
      const a = -1.35 + (k / 12) * 2.7;
      this.upper.add(sph(0.021, m.pearl, Math.sin(a) * 0.2, 0.9 - (1 - Math.cos(a)) * 0.07, Math.cos(a) * 0.2 + 0.02, 1, 1, 1, 8));
    }
    this._arm(1, m.furOrange, m.furOrange);
    this._arm(-1, m.furOrange, m.furOrange);

    const h = this.head;
    h.add(sph(0.27, m.furOrange, 0, 0, 0, 1, 0.92, 0.95, 24));
    h.add(sph(0.15, m.furCream, 0, -0.09, 0.16, 1.05, 0.72, 1.1));
    h.add(sph(0.12, m.furOrange, 0, -0.035, 0.22, 0.8, 0.66, 1.4));
    h.add(sph(0.1, m.furCream, 0, -0.085, 0.26, 0.75, 0.5, 1.25));
    h.add(sph(0.042, m.nose, 0, -0.005, 0.385, 1.2, 0.9, 1));
    [-1, 1].forEach((s) => {
      h.add(sph(0.095, m.furCream, s * 0.2, -0.1, 0.07, 1.25, 0.8, 0.9));
      const ear = new THREE.Group();
      ear.position.set(s * 0.15, 0.25, -0.03);
      ear.rotation.z = -s * 0.34;
      ear.add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.27, 14), m.furOrange));
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 12), m.furCream);
      inner.position.set(0, -0.02, 0.04);
      ear.add(inner);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.09, 12), m.nose);
      tip.position.y = 0.1;
      ear.add(tip);
      h.add(ear);
      this._eye(s, 0.1, 0.06, 0.215, { white: 0.06, wsx: 1.15, wsy: 0.85, iris: 0.038, irisMat: m.irisGreen, pupil: 0.02, pupilZ: 0.03 });
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.012), m.nose);
      lash.position.set(s * 0.105, 0.105, 0.235);
      lash.rotation.z = -s * 0.2;
      h.add(lash);
      this._brow(s, 0.1, 0.15, 0.22, m.browDark, 0.07);
    });
    this._mouth(-0.125, 0.3, 0.032);

    // Flapper headband with feather & emerald
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.016, 8, 32), m.gold);
    band.rotation.x = Math.PI / 2 - 0.28;
    band.position.y = 0.09;
    h.add(band);
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), m.emerald);
    jewel.position.set(-0.17, 0.17, 0.15);
    h.add(jewel);
    const feather = new THREE.Group();
    feather.position.set(-0.19, 0.24, 0.08);
    feather.rotation.z = 0.5;
    [m.silkBlack, m.gold, m.silkBlack].forEach((fm, i) => {
      const f = sph(0.05, fm, (i - 1) * 0.035, 0.1, 0, 0.35, 1.9, 0.25, 10);
      f.rotation.z = (i - 1) * 0.35;
      feather.add(f);
    });
    h.add(feather);
    this.hat = feather;
  }

  _buildBear() {
    const m = this.m;
    const pts = [v2(0, 0), v2(0.4, 0), v2(0.42, 0.25), v2(0.38, 0.6), v2(0.4, 0.8), v2(0.33, 0.94), v2(0.18, 1.02), v2(0, 1.04)];
    this.upper.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 30), m.tux));
    const shirt = new THREE.Mesh(new THREE.LatheGeometry([
      v2(0.39, 0.38), v2(0.384, 0.6), v2(0.404, 0.8), v2(0.335, 0.94), v2(0.19, 1.02),
    ], 12, -0.42, 0.84), m.shirt);
    shirt.scale.set(1.015, 1, 1.015);
    this.upper.add(shirt);
    [0.66, 0.78].forEach((y) => this.upper.add(sph(0.018, m.gold, 0, y, 0.395, 1, 1, 0.6, 8)));
    // Gold bow tie
    const bow = new THREE.Group();
    bow.position.set(0, 0.95, 0.24);
    [-1, 1].forEach((s) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 10), m.gold);
      c.rotation.z = s * Math.PI / 2;
      c.position.x = -s * 0.058;
      bow.add(c);
    });
    bow.add(sph(0.026, m.gold, 0, 0, 0.01, 1, 1, 1, 10));
    this.upper.add(bow);
    this._arm(1, m.tux, m.furWhite, 1.15);
    this._arm(-1, m.tux, m.furWhite, 1.15);

    const h = this.head;
    h.add(sph(0.31, m.furWhite, 0, 0, 0, 1.06, 0.95, 1, 24));
    h.add(sph(0.15, m.furCream, 0, -0.08, 0.235, 1.15, 0.82, 1.0));
    h.add(sph(0.055, m.nose, 0, -0.02, 0.375, 1.35, 0.9, 0.9));
    [-1, 1].forEach((s) => {
      h.add(sph(0.1, m.furWhite, s * 0.24, 0.23, -0.03, 1, 1, 0.65));
      h.add(sph(0.058, m.earPink, s * 0.24, 0.23, 0.01, 1, 1, 0.4));
      this._eye(s, 0.12, 0.075, 0.27, { pupil: 0.044, pupilZ: 0.0 });
      this._brow(s, 0.12, 0.155, 0.285, m.browLight, 0.08);
    });
    this._mouth(-0.155, 0.325, 0.04);

    const hat = new THREE.Group();
    hat.position.set(0.09, 0.31, -0.02);
    hat.rotation.z = -0.3;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 22), m.hatStripe);
    hat.add(cone);
    hat.add(sph(0.045, m.gold, 0, 0.18, 0, 1, 1, 1, 12));
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.014, 6, 22), m.gold);
    brim.rotation.x = Math.PI / 2;
    brim.position.y = -0.165;
    hat.add(brim);
    h.add(hat);
    this.hat = hat;
  }

  _buildPenguin() {
    const m = this.m;
    this.upper.add(new THREE.Mesh(new THREE.LatheGeometry([
      v2(0, 0), v2(0.36, 0), v2(0.39, 0.25), v2(0.37, 0.6), v2(0.31, 0.88), v2(0.21, 1.0), v2(0, 1.04),
    ], 30), m.penguinBlack));
    const belly = new THREE.Mesh(new THREE.LatheGeometry([
      v2(0.3, 0.1), v2(0.375, 0.26), v2(0.36, 0.6), v2(0.305, 0.86), v2(0.205, 0.98),
    ], 14, -0.78, 1.56), m.penguinWhite);
    belly.scale.set(1.02, 1, 1.02);
    this.upper.add(belly);
    const bow = new THREE.Group();
    bow.position.set(0, 0.9, 0.29);
    [-1, 1].forEach((s) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.11, 10), m.silkBlack);
      c.rotation.z = s * Math.PI / 2;
      c.position.x = -s * 0.052;
      bow.add(c);
    });
    bow.add(sph(0.022, m.gold, 0, 0, 0.012, 1, 1, 1, 8));
    this.upper.add(bow);
    [-1, 1].forEach((s) => {
      const fl = sph(0.2, m.penguinBlack, s * 0.37, 0.56, 0.16, 0.26, 1, 0.5, 14);
      fl.rotation.z = s * 0.28;
      fl.rotation.x = -0.65;
      this.upper.add(fl);
    });

    const h = this.head;
    h.add(sph(0.26, m.penguinBlack, 0, 0, 0, 1, 0.98, 1, 24));
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.263, 22, 14, Math.PI / 2 - 0.85, 1.7, 0.72, 1.25), m.penguinWhite);
    h.add(mask);
    [-1, 1].forEach((s) => {
      h.add(sph(0.06, m.cheekGold, s * 0.19, -0.03, 0.13, 0.55, 0.95, 0.4, 10));
      this._eye(s, 0.09, 0.055, 0.215, { white: 0.05, wsx: 1, wsy: 1.05, pupil: 0.026, pupilZ: 0.028 });
      this._brow(s, 0.09, 0.125, 0.235, m.silkBlack, 0.065);
    });
    const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 12), m.beak);
    upperBeak.rotation.x = Math.PI / 2;
    upperBeak.position.set(0, -0.035, 0.3);
    upperBeak.scale.set(1, 1, 0.75);
    h.add(upperBeak);
    this.lowerBeak = new THREE.Group();
    this.lowerBeak.position.set(0, -0.065, 0.235);
    const lb = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 10), m.beak);
    lb.rotation.x = Math.PI / 2;
    lb.position.z = 0.05;
    lb.scale.set(1, 1, 0.6);
    this.lowerBeak.add(lb);
    h.add(this.lowerBeak);
    // Gold monocle
    const mono = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 6, 20), m.gold);
    mono.position.set(0.092, 0.055, 0.252);
    mono.rotation.y = 0.32;
    h.add(mono);

    const hat = new THREE.Group();
    hat.position.set(0, 0.23, -0.01);
    hat.rotation.x = -0.12;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.018, 24), m.silkBlack);
    hat.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.27, 24), m.silkBlack);
    crown.position.y = 0.14;
    hat.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.139, 0.139, 0.045, 24), m.gold);
    band.position.y = 0.04;
    hat.add(band);
    h.add(hat);
    this.hat = hat;
  }

  _buildCommon() {
    this.sweat = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.t.bubble, color: '#bfe6ff', transparent: true, depthWrite: false }));
    this.sweat.scale.set(0.06, 0.09, 1);
    this.sweat.position.set(0.24, 0.12, 0.12);
    this.sweat.visible = false;
    this.head.add(this.sweat);

    this.foam = new THREE.Group();
    const spots = [[0, 0.27, 0.02, 0.12], [0.12, 0.23, 0.05, 0.09], [-0.12, 0.24, 0.04, 0.1], [0.05, 0.25, 0.14, 0.08], [-0.07, 0.2, 0.18, 0.07], [0.18, 0.12, 0.12, 0.06], [-0.18, 0.1, 0.1, 0.065]];
    spots.forEach(([x, y, z, r]) => this.foam.add(sph(r, this.m.foam, x, y, z, 1, 0.8, 1, 12)));
    this.foam.scale.setScalar(0.001);
    this.foam.visible = false;
    this.head.add(this.foam);

    this.anchor = new THREE.Object3D();
    this.anchor.position.set(0, 0.5, 0);
    this.head.add(this.anchor);
    this.hatBase = this.hat ? { pos: this.hat.position.clone(), rot: this.hat.rotation.clone() } : null;
  }

  setMood(mood, dur = 1.2) {
    if (this.out && mood !== 'cheer' && mood !== 'out') return;
    this.mood = mood;
    this.moodT = dur;
  }

  soak() {
    this.soakT = 1;
    this.foam.visible = true;
    this.setMood('soaked', 2.2);
  }

  setOut(out) {
    this.out = out;
    if (out) {
      this.mood = 'out';
      this.moodT = 999;
    } else {
      this.mood = 'idle';
      this.moodT = 0;
    }
  }

  reset() {
    this.out = false;
    this.mood = 'idle';
    this.moodT = 0;
    this.soakT = 0;
    this.foam.visible = false;
    this.foam.scale.setScalar(0.001);
  }

  update(dt, t, lookTarget) {
    this.moodT -= dt;
    if (this.moodT <= 0 && this.mood !== 'idle') {
      this.mood = this.out ? 'out' : 'idle';
      this.moodT = this.out ? 999 : 0;
    }
    let leanT = 0;
    let tiltZ = Math.sin(t * 0.9 + this.phase) * 0.04;
    let pitch = 0;
    let bounce = 0;
    let jitter = 0;
    let brow = 0;
    let mouth = 0;
    let smile = 0.5;
    let eye = 1;
    let sweat = false;
    switch (this.mood) {
      case 'think': tiltZ = 0.2; brow = 0.25; smile = 0.15; pitch = -0.05; break;
      case 'nervous': jitter = 0.012; brow = 0.6; mouth = 0.35; smile = 0; sweat = true; leanT = -0.08; break;
      case 'smug': tiltZ = -0.14; pitch = -0.1; brow = -0.45; smile = 1.0; eye = 0.72; break;
      case 'laugh': bounce = 1; smile = 1.25; eye = 0.3; pitch = -0.18; break;
      case 'shocked': mouth = 1; eye = 1.3; brow = 0.65; leanT = -0.16; smile = 0; break;
      case 'soaked': jitter = 0.018; brow = 0.6; mouth = 0.55; smile = 0; eye = 0.85; break;
      case 'cheer': bounce = 1.5; smile = 1.3; eye = 0.45; pitch = -0.2; break;
      case 'twist': leanT = 0.24; brow = -0.25; smile = 0.1; mouth = 0.12; pitch = 0.12; break;
      case 'out': leanT = -0.16; pitch = 0.34; eye = 0.35; smile = 0; brow = 0.45; tiltZ = 0.12; break;
      default: break;
    }
    const k = Math.min(1, dt * 9);
    this.lean += (leanT - this.lean) * Math.min(1, dt * 6);
    this.upper.rotation.x = this.lean;
    const c = this.cur;
    c.tiltZ += (tiltZ - c.tiltZ) * k;
    c.pitch += (pitch - c.pitch) * k;
    c.brow += (brow - c.brow) * k;
    c.mouth += (mouth - c.mouth) * k;
    c.smile += (smile - c.smile) * k;
    c.eye += (eye - c.eye) * k;

    const breath = Math.sin(t * 2.1 + this.phase) * 0.008;
    this.root.position.y = this.baseY + breath + Math.abs(Math.sin(t * 11)) * 0.05 * bounce;
    this.headPivot.rotation.z = c.tiltZ + (jitter ? (Math.random() - 0.5) * jitter * 6 : 0);
    this.headPivot.rotation.x = c.pitch;
    this.root.position.x = SEAT_POS[this.seatIdx].x + (jitter ? (Math.random() - 0.5) * jitter : 0);

    for (const b of this.brows) {
      const s = b.userData.side;
      b.rotation.z = -s * c.brow * 0.55;
      b.position.y = b.userData.baseY + Math.abs(c.brow) * 0.012;
    }

    // Blink
    this.blinkT -= dt;
    let blink = 1;
    if (this.blinkT < 0.12) blink = 0.12;
    if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 3.5;
    for (const e of this.eyes) e.scale.y = Math.max(0.08, c.eye * blink);

    if (lookTarget) {
      tmpV.copy(lookTarget);
      this.head.worldToLocal(tmpV);
      tmpV.normalize();
      for (const p of this.pupils) {
        p.g.position.x = p.base.x + THREE.MathUtils.clamp(tmpV.x, -1, 1) * 0.014;
        p.g.position.y = p.base.y + THREE.MathUtils.clamp(tmpV.y, -1, 1) * 0.012;
      }
    }

    if (this.smile) {
      this.smile.visible = c.mouth < 0.3;
      this.smile.scale.set(0.8 + c.smile * 0.45, 0.35 + c.smile * 0.75, 1);
      this.oMouth.visible = c.mouth >= 0.3;
      const ms = 0.5 + c.mouth * 0.9;
      this.oMouth.scale.set(ms * 0.9, ms * 1.15, 0.5);
    }
    if (this.lowerBeak) {
      this.lowerBeak.rotation.x = c.mouth * 0.55 + (this.mood === 'laugh' ? 0.25 + Math.abs(Math.sin(t * 14)) * 0.3 : 0) + c.smile * 0.05;
    }

    this.sweat.visible = sweat;
    if (sweat) {
      const ph = (t * 1.4 + this.phase) % 1;
      this.sweat.position.y = 0.14 - ph * 0.14;
      this.sweat.material.opacity = 1 - ph;
    }

    // Soaked foam & knocked hat
    if (this.soakT > 0) {
      this.soakT = Math.max(this.out ? 0.45 : 0, this.soakT - dt * 0.16);
      const s = Math.min(1, this.soakT * 1.6);
      this.foam.scale.setScalar(Math.max(0.001, s));
      if (this.soakT <= 0.001) this.foam.visible = false;
    }
    if (this.hat && this.hatBase) {
      const knock = Math.min(1, this.soakT * 1.4);
      this.hat.position.set(this.hatBase.pos.x + knock * 0.08, this.hatBase.pos.y + knock * 0.06, this.hatBase.pos.z - knock * 0.05);
      this.hat.rotation.set(this.hatBase.rot.x - knock * 0.3, this.hatBase.rot.y, this.hatBase.rot.z - knock * 0.55);
    }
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
    this.shake = 0;
    this.recoil = 0;
    this.pressure = 0;
    this.tabAngle = 0;
    this.tabTarget = 0;
    this.bottleDrop = null;
    this.activeSeat = 0;
    this.fwTimer = 1.0;
    this.celebrateT = 0;
    this.flashI = 0;
    this.listenT = 0;
    this.dareSeat = -1;
    this.dareT = 0;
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
      curtain: new THREE.MeshStandardMaterial({ color: '#141a34', roughness: 0.88, envMapIntensity: 0.4 }),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a').multiplyScalar(2.2) }),
      floor: new THREE.MeshStandardMaterial({ color: '#0a0709', roughness: 0.85, metalness: 0.0, envMapIntensity: 0.2 }),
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

    this.rim = new THREE.DirectionalLight('#7f9cff', 0.9);
    this.rim.position.set(-1.5, 3.2, -5.5);
    this.scene.add(this.rim);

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

    // Gilded deco window frame & mullions
    const bar = (x, y, w, h, d = 0.1) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.gold);
      b.position.set(x, y, wallZ + 0.03);
      this.root.add(b);
    };
    bar(0, WT, WX * 2 + 0.16, 0.12);
    bar(0, WB, WX * 2 + 0.3, 0.16, 0.2);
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
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.08, 64), [m.lacquerPlain, m.lacquer, m.lacquerPlain]);
    top.position.y = -0.04;
    top.receiveShadow = true;
    this.root.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.035, 10, 72), m.gold);
    rim.rotation.x = Math.PI / 2;
    this.root.add(rim);
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(1.31, 1.31, 0.035, 64, 1, true), m.gold);
    apron.position.y = -0.075;
    this.root.add(apron);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 1.1, 24), m.lacquerPlain);
    pedestal.position.y = -0.65;
    this.root.add(pedestal);

    // Lazy susan
    this.susan = new THREE.Group();
    this.susan.position.copy(BOTTLE_CENTER);
    this.root.add(this.susan);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.04, 48), [m.gold, m.susan, m.gold]);
    disc.position.y = 0.02;
    disc.receiveShadow = true;
    this.susan.add(disc);

    // Seat glow arcs
    this.seatArcs = SEAT_ANGLE.map((a, i) => {
      const half = 0.36;
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd877').multiplyScalar(1.4), transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const r0 = i === 0 ? 1.0 : 0.98;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 0.1, 40, 1, a - Math.PI / 2 - half, half * 2), mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.004;
      this.root.add(ring);
      return ring;
    });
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

    // Listen glow ring around neck
    this.listenRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fe8ff').multiplyScalar(1.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.listenRing.rotation.x = Math.PI / 2;
    this.listenRing.position.y = 0.95;
    this.bottleRig.add(this.listenRing);
  }

  _coupes() {
    const m = this.m;
    const glassGeo = new THREE.LatheGeometry([v2(0, 0), v2(0.07, 0), v2(0.074, 0.008), v2(0.014, 0.02), v2(0.011, 0.12), v2(0.02, 0.135), v2(0.09, 0.15), v2(0.116, 0.175), v2(0.12, 0.182)], 24);
    const liquidGeo = new THREE.LatheGeometry([v2(0, 0.142), v2(0.08, 0.152), v2(0.105, 0.172), v2(0, 0.172)], 20);
    this.coupes = SEAT_POS.map((p, seat) => {
      const dir = new THREE.Vector3(p.x, 0, p.z).normalize();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      const base = dir.clone().multiplyScalar(seat === 0 ? 0.98 : 0.68);
      return [-1, 1].map((s) => {
        const g = new THREE.Group();
        g.position.copy(base).addScaledVector(perp, s * (seat === 0 ? 0.16 : 0.13));
        const glass = new THREE.Mesh(glassGeo, m.coupeGlass);
        glass.renderOrder = 5;
        const liquid = new THREE.Mesh(liquidGeo, m.champagne);
        g.add(liquid, glass);
        const spill = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), new THREE.MeshPhysicalMaterial({ color: '#e7bd56', roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false }));
        spill.rotation.x = -Math.PI / 2;
        spill.position.y = 0.003;
        spill.visible = false;
        this.root.add(spill);
        spill.position.x = g.position.x + dir.x * 0.05;
        spill.position.z = g.position.z + dir.z * 0.05;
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
    this.susanTarget += dir * Math.PI * 2;
  }

  setPressure(ratio) {
    this.pressure = ratio;
  }

  twistClick(danger) {
    this.tabTarget += (Math.PI * 2) / 3;
    this.corkGroup.position.y = Math.min(this.corkGroup.position.y + 0.007, this.corkBaseY + 0.09);
    this.shake = Math.max(this.shake, danger ? 0.55 : 0.28);
    if (danger) {
      const top = this.corkWorld(tmpV2);
      for (let i = 0; i < 5; i++) {
        this.fxPool.spawn(top, new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.4 + Math.random() * 0.5, (Math.random() - 0.5) * 0.5), { ttl: 0.6, grav: -1.2, size0: 0.03, size1: 0.06, color: '#fff8ea', alpha: 0.9 });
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
    this.tabAngle = 0;
    this.tabTarget = 0;
    this.tab.rotation.z = 0;
    this.pressure = 0;
    this.bottleDrop = { t: 0 };
    this.bottleRig.position.y = 1.6;
  }

  setActiveSeat(i) {
    this.activeSeat = i;
  }

  listenFx() {
    this.listenT = 1.2;
  }

  dareFx(seat) {
    this.dareSeat = seat;
    this.dareT = 1.4;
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

    // Lazy susan turning to face the active guest
    this.susanAngle += (this.susanTarget - this.susanAngle) * Math.min(1, dt * 5.5);
    this.susan.rotation.y = this.susanAngle;

    // Bottle drop-in
    if (this.bottleDrop) {
      this.bottleDrop.t = Math.min(1, this.bottleDrop.t + dt / 0.6);
      this.bottleRig.position.y = 0.04 + (1 - easeOutBounce(this.bottleDrop.t)) * 1.6;
      if (this.bottleDrop.t >= 1) this.bottleDrop = null;
    }

    // Shudder & recoil
    this.shake = Math.max(0, this.shake - dt * 2.4);
    const tremble = this.shake * 0.02 + this.pressure * 0.004;
    this.bottleRig.position.x = (Math.random() - 0.5) * tremble;
    this.bottleRig.position.z = (Math.random() - 0.5) * tremble;
    this.recoil = Math.max(0, this.recoil - dt * 3);
    this.bottleRig.rotation.x = -Math.sin(this.recoil * Math.PI) * 0.18;
    this.bottleRig.rotation.z = (Math.random() - 0.5) * tremble * 2;
    this.tabAngle += (this.tabTarget - this.tabAngle) * Math.min(1, dt * 14);
    this.tab.rotation.z = this.tabAngle;

    // Listen ring
    if (this.listenT > 0) {
      this.listenT -= dt;
      const k = Math.max(0, this.listenT / 1.2);
      this.listenRing.material.opacity = Math.sin(k * Math.PI) * 0.9;
      this.listenRing.scale.setScalar(1 + (1 - k) * 0.8);
    } else {
      this.listenRing.material.opacity = 0;
    }

    // Seat arcs
    this.dareT = Math.max(0, this.dareT - dt);
    this.seatArcs.forEach((arc, i) => {
      const active = i === this.activeSeat;
      const target = active ? 0.75 + Math.sin(t * 5) * 0.2 : 0.1;
      arc.material.opacity += (target - arc.material.opacity) * Math.min(1, dt * 8);
      if (i === this.dareSeat && this.dareT > 0) arc.material.color.setRGB(2.0, 0.5, 0.35);
      else arc.material.color.setRGB(1.4, 1.2, 0.65);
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
