import * as THREE from '../vendor/three.module.min.js';

// Seat 0 = YOU (front), 1 = ROXY (left), 2 = BRUNO (back), 3 = WADDLES (right)
// All 3 guests sit cleanly OUTSIDE the r=1.18 luxury round table rim (ZERO clipping!)
export const SEAT_POS = [
  new THREE.Vector3(0, 0, 1.38),
  new THREE.Vector3(-1.36, 0, -0.84),
  new THREE.Vector3(0, 0, -1.64),
  new THREE.Vector3(1.36, 0, -0.84),
];

const Z = new THREE.Vector3(0, 0, 1);
const tmpV = new THREE.Vector3();
const tmpO = new THREE.Vector3();
const tmpD = new THREE.Vector3();
const ray = new THREE.Raycaster();

function sph(r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 24) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(10, Math.round(seg * 0.75))), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

function smoothLathe(ctrl, segs, mat, phiStart = 0, phiLength = Math.PI * 2) {
  const curve = new THREE.SplineCurve(ctrl.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(30), segs, phiStart, phiLength), mat);
}

// A clothing/fur panel that hugs the exact body silhouette (no z-fighting)
function bodyPanel(ctrl, yMin, yMax, phiStart, phiLength, mat, grow = 1.022) {
  const curve = new THREE.SplineCurve(ctrl.map(([x, y]) => new THREE.Vector2(x, y)));
  const pts = curve.getPoints(60).filter((p) => p.y >= yMin && p.y <= yMax && p.x > 0.02);
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 20, phiStart, phiLength), mat);
  mesh.scale.set(grow, 1, grow);
  return mesh;
}

function dirOn(az, el) {
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
}

function earGeo(w, h, depth = 0.035) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.quadraticCurveTo(-w * 0.42, h * 0.7, 0, h);
  s.quadraticCurveTo(w * 0.42, h * 0.7, w / 2, 0);
  s.quadraticCurveTo(0, -h * 0.1, -w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 4, curveSegments: 18 });
  g.translate(0, 0, -depth / 2);
  return g;
}

const planeCache = new Map();
function plane(w, h) {
  const k = `${w.toFixed(3)}x${h.toFixed(3)}`;
  if (!planeCache.has(k)) planeCache.set(k, new THREE.PlaneGeometry(w, h));
  return planeCache.get(k);
}

let MATS = null;
function guestMats(tex) {
  if (MATS) return MATS;
  const fur = (color, sheenColor, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, sheen: 1, sheenRoughness: 0.45, sheenColor, envMapIntensity: 0.6 });
  const decal = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  MATS = {
    foxOrange: fur('#ef7b2c', '#ffd0a0'),
    foxCream: fur('#fff4e4', '#ffffff'),
    foxDark: new THREE.MeshPhysicalMaterial({ color: '#2a1a18', roughness: 0.45, sheen: 0.8, sheenColor: '#8a6a5a', clearcoat: 0.3, envMapIntensity: 0.7 }),
    bearWhite: fur('#f7f3eb', '#ffffff', 0.75),
    bearCream: fur('#f1e3cb', '#fff6e8'),
    bearPink: fur('#f3b7ae', '#ffe2dc'),
    pengNavy: new THREE.MeshPhysicalMaterial({ color: '#1f2639', roughness: 0.52, clearcoat: 0.18, clearcoatRoughness: 0.5, sheen: 0.7, sheenColor: '#7a8cc0', envMapIntensity: 0.6 }),
    tuxMatte: new THREE.MeshPhysicalMaterial({ color: '#16151c', roughness: 0.68, sheen: 0.8, sheenRoughness: 0.5, sheenColor: '#6a6478', envMapIntensity: 0.45 }),
    pengWhite: fur('#fcfaf5', '#ffffff', 0.6),
    beak: new THREE.MeshPhysicalMaterial({ color: '#f8a62a', roughness: 0.32, clearcoat: 0.7, envMapIntensity: 0.75 }),
    nose: new THREE.MeshPhysicalMaterial({ color: '#1b1218', roughness: 0.16, clearcoat: 1, envMapIntensity: 0.9 }),
    burgundy: new THREE.MeshPhysicalMaterial({ color: '#9c1634', roughness: 0.34, sheen: 0.9, sheenColor: '#ff9ab0', envMapIntensity: 0.75 }),
    velvetEmerald: new THREE.MeshPhysicalMaterial({ color: '#0d4432', roughness: 0.78, sheen: 1, sheenRoughness: 0.45, sheenColor: '#3ec48f', envMapIntensity: 0.45 }),
    velvetRuby: new THREE.MeshPhysicalMaterial({ color: '#4c1020', roughness: 0.78, sheen: 1, sheenRoughness: 0.45, sheenColor: '#d45a76', envMapIntensity: 0.45 }),
    velvetSapphire: new THREE.MeshPhysicalMaterial({ color: '#142048', roughness: 0.78, sheen: 1, sheenRoughness: 0.45, sheenColor: '#5c84d6', envMapIntensity: 0.45 }),
    feather: new THREE.MeshPhysicalMaterial({ color: '#fffaf2', roughness: 0.8, sheen: 1, sheenColor: '#ffffff' }),
    browDark: new THREE.MeshStandardMaterial({ color: '#3a1e12', roughness: 0.7 }),
    browLight: new THREE.MeshStandardMaterial({ color: '#b3a48f', roughness: 0.7 }),
    browBlack: new THREE.MeshStandardMaterial({ color: '#1a1b24', roughness: 0.6 }),
    eyeFox: decal(tex.eyeFox),
    eyeBear: decal(tex.eyeBear),
    eyePeng: decal(tex.eyePeng),
    blush: decal(tex.blush),
    mouths: Object.fromEntries(Object.entries(tex.mouths).map(([k, t]) => [k, decal(t)])),
  };
  return MATS;
}

const MOUTH_FOR = {
  idle: 'cat', think: 'flat', nervous: 'wavy', smug: 'smile', laugh: 'grin', shocked: 'open',
  soaked: 'open', cheer: 'grin', twist: 'flat', out: 'wavy', listen: 'flat', toast: 'grin', dare: 'grin', gasp: 'open',
};

export class Guest {
  constructor(kind, seatIdx, shared, tex, parent) {
    this.kind = kind;
    this.seatIdx = seatIdx;
    this.s = shared;
    this.t = tex;
    this.m = guestMats(tex);
    const p = SEAT_POS[seatIdx];
    this.root = new THREE.Group();
    this.baseY = kind === 'bear' ? -0.26 : -0.32;
    this.baseScale = kind === 'bear' ? 1.2 : 1.1;
    this.root.position.set(p.x, this.baseY, p.z);
    // Turn 3/4 toward the player so faces read clearly on a portrait phone
    this.root.rotation.y = Math.atan2(0 - p.x, 2.8 - p.z);
    this.root.scale.setScalar(this.baseScale);
    parent.add(this.root);

    this._buildChair(kind, p, parent);

    this.upper = new THREE.Group();
    this.root.add(this.upper);
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.84, 0);
    this.upper.add(this.headPivot);
    this.R = kind === 'bear' ? 0.36 : (kind === 'fox' ? 0.34 : 0.33);
    this.head = new THREE.Group();
    this.head.position.set(0, this.R * 0.92, 0);
    this.headPivot.add(this.head);

    this.solids = [];
    this.eyes = [];
    this.brows = [];
    this.arms = [];
    this.flippers = [];
    this.mouth = null;
    this.mouthKind = 'cat';
    this.lowerBeak = null;
    this.hat = null;
    this.tail = null;

    this.mood = 'idle';
    this.moodT = 0;
    this.out = false;
    this.lean = 0;
    this.soakT = 0;
    this.twistPulse = 0;
    this.recoilT = 0;
    this.blinkT = 1 + Math.random() * 3;
    this.phase = Math.random() * 6;
    this.cur = { tiltZ: 0, pitch: 0, yaw: 0, brow: 0, eye: 1, beak: 0, armReach: 0, armRaise: 0, armFlail: 0 };

    if (kind === 'fox') this._buildFox();
    else if (kind === 'bear') this._buildBear();
    else this._buildPenguin();
    this._buildCommon();

    this.root.traverse((o) => {
      if (o.isMesh && !o.material.transparent) o.castShadow = true;
    });
  }

  _solid(mesh, parent = this.head) {
    parent.add(mesh);
    this.solids.push(mesh);
    return mesh;
  }

  // Projects a decal straight onto the sculpted head surface (works over muzzles, masks & cheeks)
  _stick(az, el, off = 0.004) {
    this.root.updateWorldMatrix(true, true);
    const d = dirOn(az, el);
    tmpO.copy(d).multiplyScalar(1.2);
    this.head.localToWorld(tmpO);
    const c = this.head.localToWorld(tmpV.set(0, 0, 0));
    tmpD.subVectors(c, tmpO).normalize();
    ray.set(tmpO, tmpD);
    const hits = ray.intersectObjects(this.solids, false);
    const g = new THREE.Group();
    let pLocal;
    if (hits.length) pLocal = this.head.worldToLocal(hits[0].point.clone());
    else pLocal = d.clone().multiplyScalar(this.R);
    g.position.copy(pLocal).addScaledVector(d, off);
    g.quaternion.setFromUnitVectors(Z, d);
    this.head.add(g);
    return g;
  }

  _eyes(mat, az, el, w, h) {
    [-1, 1].forEach((s) => {
      const g = this._stick(s * az, el, 0.004);
      const m = new THREE.Mesh(plane(w, h), mat);
      if (s < 0) m.scale.x = -1;
      g.add(m);
      this.eyes.push({ g, m, side: s });
    });
  }

  _blush(az, el, w) {
    [-1, 1].forEach((s) => {
      const g = this._stick(s * az, el, 0.003);
      g.add(new THREE.Mesh(plane(w, w * 0.62), this.m.blush));
    });
  }

  _brows(mat, az, el, len) {
    [-1, 1].forEach((s) => {
      const g = this._stick(s * az, el, 0.012);
      const b = sph(len, mat, 0, 0, 0, 1, 0.3, 0.35, 14);
      b.userData.side = s;
      g.add(b);
      this.brows.push(b);
    });
  }

  _mouthAt(el, w) {
    const g = this._stick(0, el, 0.005);
    this.mouth = new THREE.Mesh(plane(w, w * 0.62), this.m.mouths.cat);
    g.add(this.mouth);
  }

  _buildChair(kind, pos, parent) {
    // Plush Art-Deco Scalloped Velvet Lounge Chair framing each guest cleanly behind the table!
    const velvet = kind === 'fox' ? this.m.velvetEmerald : (kind === 'bear' ? this.m.velvetRuby : this.m.velvetSapphire);
    const cg = new THREE.Group();
    cg.position.set(pos.x, -0.36, pos.z);
    cg.rotation.y = Math.atan2(0 - pos.x, 2.8 - pos.z);

    // Velvet cushion base
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.40, 0.16, 24), velvet);
    seat.position.set(0, 0.04, -0.05);
    cg.add(seat);

    // 5 scalloped Art-Deco fluted shell backrest ribs curving behind the guest!
    for (let i = -2; i <= 2; i++) {
      const ang = i * 0.34;
      const ribH = 0.92 - Math.abs(i) * 0.07;
      const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, ribH, 8, 14), velvet);
      rib.position.set(Math.sin(ang) * 0.44, 0.50 - Math.abs(i) * 0.03, -0.44 * Math.cos(ang));
      rib.rotation.x = -0.10;
      rib.rotation.z = -ang * 0.16;
      cg.add(rib);
    }

    // Gleaming curved gold-brass Art-Deco backrest rail
    const archPts = [];
    for (let k = 0; k <= 12; k++) {
      const a = -0.78 + (k / 12) * 1.56;
      const h = 1.04 - Math.pow(a / 0.8, 2) * 0.22;
      archPts.push(new THREE.Vector3(Math.sin(a) * 0.50, h, -0.48 * Math.cos(a) - 0.02));
    }
    const archRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 24, 0.024, 8, false),
      this.s.gold
    );
    cg.add(archRail);

    // Gold base trim & pedestal leg down to floor
    const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.018, 6, 28), this.s.gold);
    baseTrim.rotation.x = Math.PI / 2;
    baseTrim.position.set(0, -0.04, -0.05);
    cg.add(baseTrim);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.85, 14), this.s.gold);
    leg.position.set(0, -0.46, -0.05);
    cg.add(leg);

    parent.add(cg);
    this.chair = cg;
  }

  _arms(sleeve, paw, pawScale = 1) {
    // Seamless curved plush TubeGeometry arms (ZERO doll-joint shoulder seams!)
    [-1, 1].forEach((s) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(s * 0.20, 0.68, 0.02);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-s * 0.03, 0.02, -0.01),
        new THREE.Vector3(s * 0.07, -0.08, 0.08),
        new THREE.Vector3(s * 0.08, -0.22, 0.24),
        new THREE.Vector3(s * 0.04, -0.25, 0.36),
      ]);
      const sleeveMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.074, 12, false), sleeve);
      shoulder.add(sleeveMesh);
      shoulder.add(sph(0.084 * pawScale, paw, s * 0.04, -0.25, 0.39, 1.08, 0.78, 1.15, 20));
      this.upper.add(shoulder);
      this.arms.push({ g: shoulder, side: s });
    });
  }

  _buildFox() {
    const m = this.m;
    const s = this.s;
    const R = this.R;
    // Gold sequin flapper dress, fluffy cream neck ruff & pearls
    const foxBody = [[0.001, 0], [0.3, 0.02], [0.31, 0.22], [0.25, 0.48], [0.22, 0.66], [0.15, 0.8], [0.06, 0.86], [0.001, 0.87]];
    this.upper.add(smoothLathe(foxBody, 36, s.sequin));
    this.upper.add(sph(0.14, m.foxCream, 0, 0.82, 0.05, 1.25, 0.62, 0.95, 24));
    for (let k = 0; k < 13; k++) {
      const a = -1.15 + (k / 12) * 2.3;
      const y = 0.73 - (1 - Math.cos(a)) * 0.05;
      const r = 0.22 - (y - 0.66) * 0.5 + 0.014;
      this.upper.add(sph(0.017, s.pearl, Math.sin(a) * r, y, Math.cos(a) * r, 1, 1, 1, 10));
    }
    this._arms(m.foxOrange, m.foxOrange);
    // Big fluffy tail curling up behind her outer shoulder
    const tail = new THREE.Group();
    tail.position.set(-0.3, 0.5, -0.22);
    tail.rotation.set(-0.3, 0, 0.55);
    tail.add(sph(0.16, m.foxOrange, 0, 0.16, 0, 0.9, 1.7, 0.9, 24));
    tail.add(sph(0.12, m.foxCream, 0, 0.43, 0, 0.85, 0.95, 0.85, 20));
    this.upper.add(tail);
    this.tail = tail;

    const h = this.head;
    this._solid(sph(R, m.foxOrange, 0, 0, 0, 1.06, 0.96, 1, 40));
    this._solid(sph(0.25, m.foxCream, 0, -0.105, 0.11, 1.18, 0.7, 0.88, 32));
    this._solid(sph(0.105, m.foxCream, 0, -0.09, 0.275, 1.2, 0.8, 0.95, 28));
    h.add(sph(0.034, m.nose, 0, -0.05, 0.375, 1.35, 0.9, 1, 16));
    [-1, 1].forEach((sd) => {
      // Soft rounded cheek fluff (no spiky cones)
      this._solid(sph(0.08, m.foxCream, sd * 0.28, -0.11, 0.07, 1.25, 0.7, 0.85, 22));
      this._solid(sph(0.055, m.foxCream, sd * 0.31, -0.15, 0.03, 1.15, 0.68, 0.8, 18));
      const ear = new THREE.Group();
      ear.position.set(sd * 0.19, 0.24, -0.04);
      ear.rotation.set(-0.12, sd * -0.15, -sd * 0.34);
      ear.add(new THREE.Mesh(earGeo(0.21, 0.3), m.foxOrange));
      const inner = new THREE.Mesh(earGeo(0.13, 0.2, 0.02), m.foxCream);
      inner.position.set(0, 0.03, 0.03);
      ear.add(inner);
      h.add(ear);
    });
    this._eyes(m.eyeFox, 0.34, 0.03, 0.115, 0.15);
    this._brows(m.browDark, 0.32, 0.28, 0.044);
    this._blush(0.6, -0.12, 0.11);
    this._mouthAt(-0.42, 0.1);

    // Snug flapper headband with a front emerald & a side feather pinned by a gold brooch
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.318, 0.016, 10, 48), s.gold);
    band.rotation.x = Math.PI / 2 - 0.22;
    band.position.set(0, 0.11, -0.005);
    band.scale.set(1.06, 1, 1);
    h.add(band);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), s.emerald);
    gem.position.set(0, 0.165, 0.33);
    gem.scale.set(1, 1.3, 0.6);
    h.add(gem);
    const plume = new THREE.Group();
    plume.position.set(-0.32, 0.12, 0.03);
    plume.rotation.set(-0.15, 0, 0.6);
    plume.add(sph(0.03, s.gold, 0, 0, 0, 1, 1, 1, 14));
    [[0, 0.15, 0], [0.045, 0.12, 0.38], [-0.04, 0.11, -0.32]].forEach(([x, y, rz]) => {
      const f = sph(0.05, m.feather, x, y, -0.01, 0.4, 2.1, 0.2, 16);
      f.rotation.z = rz;
      plume.add(f);
    });
    h.add(plume);
    this.hat = plume;
  }

  _buildBear() {
    const m = this.m;
    const s = this.s;
    const R = this.R;
    const bearBody = [[0.001, 0], [0.33, 0.02], [0.34, 0.25], [0.29, 0.52], [0.25, 0.7], [0.16, 0.82], [0.05, 0.88], [0.001, 0.885]];
    this.upper.add(smoothLathe(bearBody, 36, m.tuxMatte));
    this.upper.add(bodyPanel(bearBody, 0.36, 0.87, -0.3, 0.6, s.shirt));
    [-1, 1].forEach((sd) => this.upper.add(bodyPanel(bearBody, 0.46, 0.87, sd > 0 ? 0.27 : -0.45, 0.18, s.silkBlack, 1.034)));
    [0.55, 0.65].forEach((y) => this.upper.add(sph(0.016, s.gold, 0, y, 0.302, 1, 1, 0.6, 10)));
    const bow = new THREE.Group();
    bow.position.set(0, 0.8, 0.19);
    [-1, 1].forEach((sd) => {
      const w = sph(0.058, s.gold, sd * 0.058, 0, 0, 1.25, 0.8, 0.45, 18);
      w.rotation.z = sd * 0.25;
      bow.add(w);
    });
    bow.add(sph(0.026, s.gold, 0, 0, 0.012, 1, 1, 1, 12));
    this.upper.add(bow);
    this._arms(m.tuxMatte, m.bearWhite, 1.12);

    const h = this.head;
    this._solid(sph(R, m.bearWhite, 0, 0, 0, 1.08, 0.95, 1, 40));
    this._solid(sph(0.14, m.bearCream, 0, -0.1, 0.265, 1.22, 0.82, 0.95, 32));
    h.add(sph(0.05, m.nose, 0, -0.055, 0.395, 1.45, 0.95, 1, 18));
    [-1, 1].forEach((sd) => {
      this._solid(sph(0.11, m.bearWhite, sd * 0.25, 0.25, -0.03, 1, 1, 0.62, 22));
      h.add(sph(0.065, m.bearPink, sd * 0.25, 0.25, 0.018, 1, 1, 0.4, 18));
    });
    this._eyes(m.eyeBear, 0.33, 0.04, 0.085, 0.108);
    this._brows(m.browLight, 0.33, 0.23, 0.045);
    this._blush(0.55, -0.1, 0.11);
    this._mouthAt(-0.42, 0.09);

    const hat = new THREE.Group();
    hat.position.set(0.08, R * 0.93, 0.03);
    hat.rotation.set(0.12, 0, -0.24);
    hat.add(new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.4, 36), s.hatStripe));
    hat.add(sph(0.055, s.gold, 0, 0.21, 0, 1, 1, 1, 16));
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.143, 0.016, 8, 32), s.gold);
    brim.rotation.x = Math.PI / 2;
    brim.position.y = -0.195;
    hat.add(brim);
    h.add(hat);
    this.hat = hat;
  }

  _buildPenguin() {
    const m = this.m;
    const s = this.s;
    const R = this.R;
    const pengBody = [[0.001, 0], [0.33, 0.02], [0.35, 0.25], [0.31, 0.52], [0.25, 0.72], [0.15, 0.84], [0.001, 0.88]];
    this.upper.add(smoothLathe(pengBody, 36, m.pengNavy));
    this.upper.add(bodyPanel(pengBody, 0.03, 0.84, -0.8, 1.6, m.pengWhite));
    const bow = new THREE.Group();
    bow.position.set(0, 0.78, 0.2);
    [-1, 1].forEach((sd) => {
      const w = sph(0.052, m.burgundy, sd * 0.052, 0, 0, 1.25, 0.8, 0.45, 16);
      w.rotation.z = sd * 0.25;
      bow.add(w);
    });
    bow.add(sph(0.026, s.gold, 0, 0, 0.015, 1, 1, 1, 12));
    this.upper.add(bow);
    [-1, 1].forEach((sd) => {
      const fl = new THREE.Group();
      fl.position.set(sd * 0.27, 0.66, 0.04);
      const wing = sph(0.17, m.pengNavy, 0, -0.14, 0.06, 0.3, 1, 0.55, 20);
      wing.rotation.x = -0.6;
      fl.add(wing);
      fl.rotation.z = sd * 0.35;
      this.upper.add(fl);
      this.flippers.push({ g: fl, side: sd });
    });

    const h = this.head;
    this._solid(sph(R, m.pengNavy, 0, 0, 0, 1.04, 0.98, 1, 40));
    [-1, 1].forEach((sd) => this._solid(sph(0.20, m.pengWhite, sd * 0.082, -0.04, 0.148, 1.02, 1.06, 0.84, 36)));
    h.add(sph(0.075, m.beak, 0, -0.065, 0.315, 1.3, 0.52, 1.25, 20));
    this.lowerBeak = new THREE.Group();
    this.lowerBeak.position.set(0, -0.085, 0.27);
    this.lowerBeak.add(sph(0.058, m.beak, 0, -0.008, 0.04, 1.2, 0.42, 1.1, 18));
    h.add(this.lowerBeak);
    this._eyes(m.eyePeng, 0.3, 0.07, 0.088, 0.112);
    this._brows(m.browBlack, 0.29, 0.31, 0.038);
    this._blush(0.5, -0.1, 0.1);
    // Gold monocle around the right eye + fine dangling gold monocle chain!
    const eyeG = this.eyes[1].g;
    const mono = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 8, 28), s.gold);
    mono.position.copy(eyeG.position);
    mono.quaternion.copy(eyeG.quaternion);
    mono.translateZ(0.01);
    mono.translateY(0.006);
    h.add(mono);
    const chainPts = [
      eyeG.position.clone().add(new THREE.Vector3(0.055, -0.015, 0.01)),
      eyeG.position.clone().add(new THREE.Vector3(0.085, -0.12, 0.02)),
      eyeG.position.clone().add(new THREE.Vector3(0.05, -0.25, -0.02)),
    ];
    h.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chainPts), 14, 0.0045, 6, false), s.gold));

    const hat = new THREE.Group();
    hat.position.set(0.02, R * 0.86, -0.02);
    hat.rotation.set(-0.1, 0, -0.14);
    hat.add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.018, 32), s.silkBlack));
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.27, 32), s.silkBlack);
    crown.position.y = 0.14;
    hat.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.139, 0.139, 0.045, 32), s.gold);
    band.position.y = 0.04;
    hat.add(band);
    h.add(hat);
    this.hat = hat;
  }

  _buildCommon() {
    const R = this.R;
    this.sweat = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.t.bubble, color: '#bfe6ff', transparent: true, depthWrite: false }));
    this.sweat.scale.set(0.06, 0.09, 1);
    this.sweat.position.set(R * 0.85, R * 0.35, R * 0.3);
    this.sweat.visible = false;
    this.head.add(this.sweat);

    this.foam = new THREE.Group();
    const k = R / 0.3;
    [[0, 0.27, 0.02, 0.12], [0.12, 0.23, 0.05, 0.09], [-0.12, 0.24, 0.04, 0.1], [0.05, 0.25, 0.14, 0.08], [-0.07, 0.2, 0.18, 0.07], [0.18, 0.12, 0.12, 0.06], [-0.18, 0.1, 0.1, 0.065]]
      .forEach(([x, y, z, r]) => this.foam.add(sph(r * k, this.s.foam, x * k, y * k, z * k, 1, 0.8, 1, 14)));
    this.foam.scale.setScalar(0.001);
    this.foam.visible = false;
    this.head.add(this.foam);

    this.anchor = new THREE.Object3D();
    this.anchor.position.set(0, R + (this.kind === 'fox' ? 0.27 : 0.36), 0);
    this.head.add(this.anchor);
    this.hatBase = this.hat ? { pos: this.hat.position.clone(), rot: this.hat.rotation.clone() } : null;
    this.tailBase = this.tail ? this.tail.rotation.z : 0;
  }

  setMood(mood, dur = 1.2) {
    if (this.out && mood !== 'cheer' && mood !== 'out') return;
    this.mood = mood;
    this.moodT = dur;
  }

  soak() {
    this.soakT = 1;
    this.recoilT = 1;
    this.foam.visible = true;
    this.setMood('soaked', 2.2);
  }

  twistPunch() {
    this.twistPulse = 1;
  }

  setOut(out) {
    this.out = out;
    this.mood = out ? 'out' : 'idle';
    this.moodT = out ? 999 : 0;
  }

  reset() {
    this.out = false;
    this.mood = 'idle';
    this.moodT = 0;
    this.soakT = 0;
    this.recoilT = 0;
    this.twistPulse = 0;
    this.foam.visible = false;
    this.foam.scale.setScalar(0.001);
  }

  update(dt, t, lookTarget) {
    this.moodT -= dt;
    if (this.moodT <= 0 && this.mood !== 'idle') {
      this.mood = this.out ? 'out' : 'idle';
      this.moodT = this.out ? 999 : 0;
    }
    this.twistPulse = Math.max(0, this.twistPulse - dt * 4.5);
    this.recoilT = Math.max(0, this.recoilT - dt * 1.4);

    let leanT = 0;
    let tiltZ = Math.sin(t * 0.9 + this.phase) * 0.05;
    let pitch = 0;
    let yaw = 0;
    let bounce = 0;
    let jitter = 0;
    let brow = 0;
    let eye = 1;
    let beak = 0;
    let sweat = false;
    let armReach = 0;
    let armRaise = 0;
    let armFlail = 0;

    switch (this.mood) {
      case 'think': tiltZ = 0.22; brow = 0.28; pitch = -0.06; armRaise = 0.25; break;
      case 'listen': leanT = 0.26; tiltZ = 0.44; yaw = -0.25; brow = 0.35; eye = 0.72; armRaise = 0.65; break;
      case 'toast': leanT = -0.06; bounce = 0.65; pitch = -0.18; eye = 0.55; armRaise = 1.25; break;
      case 'dare': leanT = 0.28; pitch = -0.12; brow = -0.65; eye = 1.15; armReach = 1.2; break;
      case 'gasp': leanT = -0.16; pitch = -0.1; brow = 0.7; eye = 1.28; beak = 0.85; armRaise = 0.9; break;
      case 'nervous': jitter = 0.014; brow = 0.65; sweat = true; leanT = -0.1; beak = 0.3; armRaise = 0.4; break;
      case 'smug': tiltZ = -0.18; pitch = -0.12; brow = -0.45; eye = 0.62; break;
      case 'laugh': bounce = 1.15; eye = 0.26; pitch = -0.22; beak = 0.75; armFlail = 0.75; break;
      case 'shocked': eye = 1.32; brow = 0.75; leanT = -0.2; beak = 0.95; armRaise = 1.15; break;
      case 'soaked': jitter = 0.022; brow = 0.65; eye = 0.85; beak = 0.65; leanT = -0.34 * Math.sin(this.recoilT * Math.PI) - 0.14; armFlail = 1.35; break;
      case 'cheer': bounce = 1.6; eye = 0.35; pitch = -0.24; beak = 0.85; armRaise = 1.35; armFlail = 0.8; break;
      case 'twist': leanT = 0.32 + this.twistPulse * 0.12; brow = -0.35; pitch = 0.14; armReach = 1.15 + this.twistPulse * 0.35; break;
      case 'out': leanT = -0.18; pitch = 0.36; eye = 0.32; brow = 0.45; tiltZ = 0.16; break;
      default: break;
    }

    const k = Math.min(1, dt * 10);
    this.lean += (leanT - this.lean) * Math.min(1, dt * 8);
    this.upper.rotation.x = this.lean;
    const c = this.cur;
    c.tiltZ += (tiltZ - c.tiltZ) * k;
    c.pitch += (pitch - c.pitch) * k;
    c.yaw += (yaw - c.yaw) * k;
    c.brow += (brow - c.brow) * k;
    c.eye += (eye - c.eye) * k;
    c.beak += (beak - c.beak) * k;
    c.armReach += (armReach - c.armReach) * k;
    c.armRaise += (armRaise - c.armRaise) * k;
    c.armFlail += (armFlail - c.armFlail) * k;

    const breath = Math.sin(t * 2.1 + this.phase);
    const hop = Math.abs(Math.sin(t * 11.5)) * bounce;
    const squash = this.twistPulse * 0.08 + hop * 0.05;
    this.root.position.y = this.baseY + breath * 0.006 + hop * 0.065;
    this.root.scale.set(
      this.baseScale * (1 - hop * 0.03 + this.twistPulse * 0.05),
      this.baseScale * (1 + breath * 0.008 + squash - this.twistPulse * 0.06),
      this.baseScale * (1 - hop * 0.03 + this.twistPulse * 0.05)
    );
    this.headPivot.rotation.z = c.tiltZ + (jitter ? (Math.random() - 0.5) * jitter * 6.5 : 0);
    this.headPivot.rotation.x = c.pitch;
    this.headPivot.rotation.y = c.yaw;
    this.root.position.x = SEAT_POS[this.seatIdx].x + (jitter ? (Math.random() - 0.5) * jitter : 0);

    // Expressive articulated arm/paw choreography (reaching, wrenching, toasting, flailing!)
    const wrench = Math.sin(this.twistPulse * Math.PI) * 0.35;
    for (const a of this.arms) {
      const wave = Math.sin(t * 16 + a.side * 1.4) * c.armFlail * 0.45;
      const sideBias = this.mood === 'toast' || this.mood === 'listen' ? (a.side > 0 ? 1 : 0.15) : 1;
      a.g.rotation.x = -c.armReach * 0.45 - c.armRaise * 0.85 * sideBias + wave - wrench;
      a.g.rotation.y = -a.side * c.armReach * 0.42 + a.side * wrench * 0.6;
      a.g.rotation.z = a.side * (c.armRaise * 0.35 * sideBias + Math.abs(wave) * 0.5);
    }

    for (const b of this.brows) {
      b.rotation.z = -b.userData.side * c.brow * 0.6;
      b.position.y = Math.abs(c.brow) * 0.01;
    }

    this.blinkT -= dt;
    let blink = 1;
    if (this.blinkT < 0.12) blink = 0.1;
    if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 3.5;
    let lx = 0;
    let ly = 0;
    if (lookTarget) {
      tmpV.copy(lookTarget);
      this.head.worldToLocal(tmpV);
      tmpV.normalize();
      lx = THREE.MathUtils.clamp(tmpV.x, -1, 1) * 0.008;
      ly = THREE.MathUtils.clamp(tmpV.y, -1, 1) * 0.008;
    }
    for (const e of this.eyes) {
      e.g.scale.y = Math.max(0.08, c.eye * blink);
      e.m.position.set(lx, ly, 0);
    }

    if (this.mouth) {
      const want = MOUTH_FOR[this.mood] || 'cat';
      if (want !== this.mouthKind) {
        this.mouthKind = want;
        this.mouth.material = this.m.mouths[want];
      }
    }
    if (this.lowerBeak) {
      this.lowerBeak.rotation.x = c.beak * 0.5 + (this.mood === 'laugh' || this.mood === 'cheer' ? Math.abs(Math.sin(t * 14)) * 0.3 : 0);
    }
    for (const f of this.flippers) {
      const flap = (this.mood === 'laugh' || this.mood === 'cheer' || this.mood === 'soaked')
        ? Math.sin(t * 18 + f.side) * 0.48
        : (this.mood === 'shocked' || this.mood === 'gasp' || this.mood === 'toast'
          ? 0.62
          : (this.mood === 'twist' ? 0.35 + wrench : Math.sin(t * 1.6 + f.side) * 0.04));
      f.g.rotation.z = f.side * (0.35 + Math.max(0, flap));
      f.g.rotation.x = -c.armReach * 0.55 - wrench * 0.5;
    }
    if (this.tail) {
      const wag = (this.mood === 'cheer' || this.mood === 'laugh' || this.mood === 'toast') ? 0.36 : (this.mood === 'twist' ? 0.24 : 0.1);
      this.tail.rotation.z = this.tailBase + Math.sin(t * (wag > 0.2 ? 10 : 2.6) + this.phase) * wag;
    }

    this.sweat.visible = sweat;
    if (sweat) {
      const ph = (t * 1.4 + this.phase) % 1;
      this.sweat.position.y = this.R * 0.4 - ph * 0.14;
      this.sweat.material.opacity = 1 - ph;
    }

    if (this.soakT > 0) {
      this.soakT = Math.max(this.out ? 0.45 : 0, this.soakT - dt * 0.16);
      this.foam.scale.setScalar(Math.max(0.001, Math.min(1, this.soakT * 1.6)));
      if (this.soakT <= 0.001) this.foam.visible = false;
    }
    if (this.hat && this.hatBase) {
      const popLift = Math.sin(this.recoilT * Math.PI) * 0.26;
      const knock = Math.min(1, this.soakT * 1.4);
      this.hat.position.set(this.hatBase.pos.x + knock * 0.08, this.hatBase.pos.y + knock * 0.06 + popLift, this.hatBase.pos.z - knock * 0.05);
      this.hat.rotation.set(this.hatBase.rot.x - knock * 0.3 - popLift * 0.9, this.hatBase.rot.y, this.hatBase.rot.z - knock * 0.55);
    }
  }
}
