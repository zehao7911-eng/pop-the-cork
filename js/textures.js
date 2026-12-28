import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTex(c, { srgb = true, repeat = null } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function rand(i) {
  return Math.abs((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);
}

// Warm Art-Deco penthouse reflection map: amber chandeliers, gold sconces, cool midnight window.
function createEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#07060a');

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float h = vDir.y * 0.5 + 0.5;
          vec3 bot = vec3(0.02, 0.015, 0.02);
          vec3 mid = vec3(0.16, 0.09, 0.04);
          vec3 top = vec3(0.03, 0.035, 0.07);
          vec3 col = mix(bot, mid, smoothstep(0.2, 0.5, h));
          col = mix(col, top, smoothstep(0.55, 0.95, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  envScene.add(dome);

  const addPanel = (w, h, color, mult, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(mult), side: THREE.DoubleSide })
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  addPanel(4.8, 3.2, '#ffd89e', 2.2, [4.6, 6.0, 6.2]);
  addPanel(3.6, 4.2, '#ffae58', 1.45, [-6.8, 3.4, 4.4]);
  addPanel(6.2, 3.2, '#5c78cf', 0.8, [0, 3.2, -8.5]);
  addPanel(0.9, 4.5, '#fff6e4', 3.4, [2.2, 4.2, 4.5]);
  addPanel(0.8, 4.0, '#ffeed2', 2.6, [-2.6, 4.0, 4.8]);

  const rt = pmrem.fromScene(envScene, 0.02);
  pmrem.dispose();
  return rt.texture;
}

function createTableTopTex() {
  const S = 1024;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const cx = S / 2;

  // Deep veined obsidian-emerald luxury Art-Deco marble
  const rad = g.createRadialGradient(cx, cx, 40, cx, cx, cx);
  rad.addColorStop(0, '#1e202c');
  rad.addColorStop(0.42, '#131622');
  rad.addColorStop(0.78, '#0c0d16');
  rad.addColorStop(1, '#07060b');
  g.fillStyle = rad;
  g.fillRect(0, 0, S, S);

  // Delicate diagonal gold-and-ivory marble veins
  for (let v = 0; v < 22; v++) {
    g.strokeStyle = v % 3 === 0 ? 'rgba(232, 195, 114, 0.075)' : 'rgba(180, 196, 224, 0.045)';
    g.lineWidth = 1 + rand(v + 31) * 2.5;
    g.beginPath();
    let vx = rand(v * 7) * S;
    let vy = rand(v * 13) * S;
    g.moveTo(vx, vy);
    for (let s = 0; s < 10; s++) {
      vx += (rand(v * 19 + s) - 0.35) * 140;
      vy += (rand(v * 23 + s) - 0.35) * 140;
      g.lineTo(vx, vy);
    }
    g.stroke();
  }

  // Gatsby gold-leaf sunburst rays radiating smoothly from turntable ring
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const major = i % 4 === 0;
    g.strokeStyle = major ? 'rgba(246, 206, 118, 0.34)' : 'rgba(232, 192, 108, 0.13)';
    g.lineWidth = major ? 2.5 : 1.2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 206, cx + Math.sin(a) * 206);
    g.lineTo(cx + Math.cos(a) * (major ? 442 : 426), cx + Math.sin(a) * (major ? 442 : 426));
    g.stroke();
  }

  const ring = (r, w, a) => {
    g.strokeStyle = `rgba(246, 208, 120, ${a})`;
    g.lineWidth = w;
    g.beginPath();
    g.arc(cx, cx, r, 0, Math.PI * 2);
    g.stroke();
  };
  ring(194, 4, 0.85);
  ring(208, 1.8, 0.55);
  ring(316, 1.5, 0.32);
  ring(444, 3, 0.72);
  ring(458, 1.5, 0.45);
  ring(498, 6, 0.9);

  // Clockwise gilded Roman New Year clock markers (XII top, III right, VI bottom, IX left) inside coupe ring!
  g.fillStyle = 'rgba(250, 218, 134, 0.72)';
  g.font = '700 24px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [['XII', Math.PI], ['III', -Math.PI / 2], ['VI', 0], ['IX', Math.PI / 2]].forEach(([txt, ang]) => {
    g.save();
    g.translate(cx + Math.cos(ang) * 264, cx + Math.sin(ang) * 264);
    g.rotate(ang + Math.PI / 2);
    g.fillText(txt, 0, 0);
    g.restore();
  });

  // Art-Deco scalloped fan border near outer gold rim
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    g.save();
    g.translate(cx + Math.cos(a) * 476, cx + Math.sin(a) * 476);
    g.rotate(a + Math.PI / 2);
    g.strokeStyle = 'rgba(246, 208, 120, 0.65)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(0, 8, 16, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
    g.fillStyle = 'rgba(255, 232, 160, 0.65)';
    g.beginPath();
    g.arc(0, -1, 2.8, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  return toTex(c);
}

function createFloorTex() {
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#140f18';
  g.fillRect(0, 0, S, S);

  // Rich Art-Deco dark-walnut & satin-obsidian diamond parquet with subtle brass grout!
  const step = 64;
  for (let y = -step; y < S + step; y += step) {
    for (let x = -step; x < S + step; x += step) {
      const alt = ((x / step + y / step) & 1) === 0;
      g.fillStyle = alt ? '#1b141e' : '#120e17';
      g.beginPath();
      g.moveTo(x + step / 2, y);
      g.lineTo(x + step, y + step / 2);
      g.lineTo(x + step / 2, y + step);
      g.lineTo(x, y + step / 2);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(222, 178, 92, 0.22)';
      g.lineWidth = 1.5;
      g.stroke();
    }
  }
  // Subtle wood-grain sheen lines
  for (let i = 0; i < 600; i++) {
    g.fillStyle = i % 2 ? 'rgba(255, 224, 170, 0.025)' : 'rgba(0, 0, 0, 0.05)';
    g.fillRect(rand(i) * S, rand(i + 400) * S, 18, 1.5);
  }
  return toTex(c, { repeat: [7, 5] });
}

function createSusanTex() {
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const cx = S / 2;
  const rad = g.createRadialGradient(cx * 0.8, cx * 0.8, 10, cx, cx, cx);
  rad.addColorStop(0, '#fbe6a6');
  rad.addColorStop(0.55, '#d9ad55');
  rad.addColorStop(1, '#9c6f26');
  g.fillStyle = rad;
  g.fillRect(0, 0, S, S);

  g.strokeStyle = 'rgba(70, 40, 8, 0.55)';
  [70, 150, 182, 238, 250].forEach((r, i) => {
    g.lineWidth = i === 4 ? 6 : 2;
    g.beginPath();
    g.arc(cx, cx, r, 0, Math.PI * 2);
    g.stroke();
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 70, cx + Math.sin(a) * 70);
    g.lineTo(cx + Math.cos(a) * 150, cx + Math.sin(a) * 150);
    g.stroke();
  }
  // Engraved ring text
  const text = 'MIDNIGHT  \u2022  2027  \u2022  MIDNIGHT  \u2022  2027  \u2022  ';
  g.fillStyle = 'rgba(70, 40, 8, 0.75)';
  g.font = '700 22px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < text.length; i++) {
    const a = (i / text.length) * Math.PI * 2 - Math.PI / 2;
    g.save();
    g.translate(cx + Math.cos(a) * 210, cx + Math.sin(a) * 210);
    g.rotate(a + Math.PI / 2);
    g.fillText(text[i], 0, 0);
    g.restore();
  }
  return toTex(c);
}

function createWallTex() {
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#141126');
  grad.addColorStop(1, '#0c0a16');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);

  // Gatsby Art-Deco gilded scallop fan wallpaper!
  const step = 64;
  for (let row = 0; row <= S / step + 1; row++) {
    const y = row * step;
    const xOff = (row % 2) * (step / 2);
    for (let x = -step; x <= S + step; x += step) {
      [28, 20, 12].forEach((r, idx) => {
        g.strokeStyle = idx === 0 ? 'rgba(232, 190, 102, 0.24)' : 'rgba(232, 190, 102, 0.13)';
        g.lineWidth = idx === 0 ? 2 : 1.2;
        g.beginPath();
        g.arc(x + xOff, y, r, Math.PI, 0);
        g.stroke();
      });
    }
  }
  // Vertical antique gold architectural trim bars
  [[124, 0.36], [132, 0.18], [380, 0.36], [388, 0.18]].forEach(([x, a]) => {
    g.fillStyle = `rgba(232, 190, 102, ${a})`;
    g.fillRect(x, 0, 2.5, S);
  });
  return c;
}

function createLabelTex() {
  const W = 1024;
  const H = 400;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#d9c493');
  grad.addColorStop(0.5, '#f4e8c8');
  grad.addColorStop(1, '#d9c493');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // Black deco bands
  g.fillStyle = '#121016';
  g.fillRect(0, 0, W, 52);
  g.fillRect(0, H - 52, W, 52);
  g.fillStyle = '#d7aa4c';
  g.fillRect(0, 52, W, 5);
  g.fillRect(0, H - 57, W, 5);
  for (let x = 20; x < W; x += 44) {
    g.beginPath();
    g.moveTo(x, 40);
    g.lineTo(x + 12, 14);
    g.lineTo(x + 24, 40);
    g.fill();
    g.beginPath();
    g.moveTo(x, H - 40);
    g.lineTo(x + 12, H - 14);
    g.lineTo(x + 24, H - 40);
    g.fill();
  }

  // Stepped central frame
  const fx = 300;
  const fw = W - 600;
  g.strokeStyle = '#b8862f';
  g.lineWidth = 4;
  g.strokeRect(fx, 80, fw, 240);
  g.lineWidth = 2;
  g.strokeRect(fx + 12, 92, fw - 24, 216);

  // Sunburst fans on both sides
  [[180, 1], [W - 180, -1]].forEach(([sx]) => {
    for (let i = 0; i < 11; i++) {
      const a = Math.PI + (i / 10) * Math.PI;
      g.strokeStyle = 'rgba(160, 112, 36, 0.75)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(sx, 290);
      g.lineTo(sx + Math.cos(a) * 110, 290 + Math.sin(a) * 110);
      g.stroke();
    }
    g.fillStyle = '#121016';
    g.beginPath();
    g.arc(sx, 290, 26, Math.PI, 0);
    g.fill();
  });

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#7a5418';
  g.font = '700 32px Georgia, serif';
  g.fillText('CUV\u00c9E DE MINUIT', W / 2, 122);
  g.font = '900 140px Georgia, serif';
  g.lineWidth = 8;
  g.strokeStyle = '#d9ae52';
  g.strokeText('2027', W / 2, 212);
  g.fillStyle = '#121016';
  g.fillText('2027', W / 2, 212);
  g.font = '700 28px Georgia, serif';
  g.fillStyle = '#7a5418';
  g.fillText('POP THE CORK  \u00b7  BRUT', W / 2, 290);
  return toTex(c);
}

function createNeckLabelTex() {
  const c = makeCanvas(512, 96);
  const g = c.getContext('2d');
  g.fillStyle = '#121016';
  g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#d7aa4c';
  g.fillRect(0, 8, 512, 4);
  g.fillRect(0, 84, 512, 4);
  g.font = '800 46px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let k = 0; k < 2; k++) {
    const x = 128 + k * 256;
    g.fillText('2027', x, 50);
    g.save();
    g.translate(x + 128, 48);
    g.rotate(Math.PI / 4);
    g.fillRect(-7, -7, 14, 14);
    g.restore();
  }
  return toTex(c);
}

function createFoilTex() {
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#d6ad55';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    const x = rand(i) * S;
    const y = rand(i + 333) * S;
    const len = 10 + rand(i + 77) * 40;
    const a = rand(i + 51) * Math.PI;
    g.strokeStyle = i % 2 === 0 ? 'rgba(255, 240, 190, 0.35)' : 'rgba(100, 66, 14, 0.32)';
    g.lineWidth = 1 + rand(i + 9) * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }
  return toTex(c);
}

function createCorkTex() {
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#c49558';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = i % 3 === 0 ? 'rgba(90, 54, 20, 0.45)' : 'rgba(240, 206, 150, 0.25)';
    const s = 1 + rand(i + 3) * 3;
    g.fillRect(rand(i) * S, rand(i + 700) * S, s, s);
  }
  return toTex(c);
}

function createCapTex() {
  const S = 128;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(50, 50, 4, 64, 64, 64);
  rad.addColorStop(0, '#fff0b8');
  rad.addColorStop(1, '#b07d28');
  g.fillStyle = rad;
  g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(80, 48, 8, 0.7)';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(64, 64, 52, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = 'rgba(80, 48, 8, 0.85)';
  g.font = '900 46px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('27', 64, 68);
  return toTex(c);
}

function createSequinTex() {
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#7d561b';
  g.fillRect(0, 0, S, S);
  let k = 0;
  for (let row = 0; row < 24; row++) {
    for (let col = 0; col < 24; col++) {
      const x = col * 11 + (row % 2 ? 5.5 : 0);
      const y = row * 11;
      const b = rand(k++);
      const r = Math.round(170 + b * 85);
      const gg = Math.round(120 + b * 100);
      const bb = Math.round(40 + b * 80);
      g.fillStyle = `rgb(${r}, ${gg}, ${bb})`;
      g.beginPath();
      g.arc(x, y, 4.8, 0, Math.PI * 2);
      g.fill();
    }
  }
  return toTex(c, { repeat: [3, 2] });
}

function createHatStripeTex() {
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#141218';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#e2b858';
  for (let i = -S; i < S * 2; i += 48) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 22, 0);
    g.lineTo(i + 22 + S, S);
    g.lineTo(i + S, S);
    g.closePath();
    g.fill();
  }
  for (let i = 0; i < 60; i++) {
    g.fillStyle = 'rgba(255, 246, 214, 0.8)';
    g.fillRect(rand(i) * S, rand(i + 40) * S, 2, 2);
  }
  return toTex(c);
}

function createSoftCircleTex() {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 64, 64);
  return toTex(c);
}

function createSparkTex() {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  g.moveTo(32, 2);
  g.lineTo(35, 29);
  g.lineTo(62, 32);
  g.lineTo(35, 35);
  g.lineTo(32, 62);
  g.lineTo(29, 35);
  g.lineTo(2, 32);
  g.lineTo(29, 29);
  g.closePath();
  g.fill();
  return toTex(c);
}

function createBubbleTex() {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(26, 24, 2, 32, 32, 30);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.6, 'rgba(255,250,238,0.92)');
  rad.addColorStop(0.9, 'rgba(240,230,210,0.6)');
  rad.addColorStop(1, 'rgba(240,230,210,0)');
  g.fillStyle = rad;
  g.beginPath();
  g.arc(32, 32, 30, 0, Math.PI * 2);
  g.fill();
  return toTex(c);
}

// Big glossy toy-style eyes (vertical oval, gradient iris, twin catch-lights)
function createEyeTex(dark, light, lashes = false) {
  const W = 128;
  const H = 168;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const cx = 64;
  const cy = lashes ? 96 : 86;
  const rx = 44;
  const ry = 58;
  g.fillStyle = '#0d0706';
  g.beginPath();
  g.ellipse(cx, cy, rx + 4, ry + 4, 0, 0, Math.PI * 2);
  g.fill();
  const grad = g.createLinearGradient(0, cy - ry, 0, cy + ry);
  grad.addColorStop(0, '#0b0605');
  grad.addColorStop(0.42, dark);
  grad.addColorStop(1, light);
  g.fillStyle = grad;
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(4, 2, 3, 0.92)';
  g.beginPath();
  g.ellipse(cx, cy - 6, rx * 0.52, ry * 0.56, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(cx - 15, cy - 25, 15, 17, -0.3, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(cx + 17, cy + 24, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.beginPath();
  g.arc(cx + 8, cy - 34, 4, 0, Math.PI * 2);
  g.fill();
  if (lashes) {
    g.strokeStyle = '#0d0706';
    g.lineCap = 'round';
    g.lineWidth = 9;
    g.beginPath();
    g.ellipse(cx, cy, rx + 3, ry + 3, 0, Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
    g.lineWidth = 7;
    [[0.0, -1], [0.14, -0.6], [0.28, -0.2]].forEach(([a, k]) => {
      const ang = Math.PI * 1.88 + a;
      const x0 = cx + Math.cos(ang) * (rx + 3);
      const y0 = cy + Math.sin(ang) * (ry + 3);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + 16, y0 - 10 + k * 6);
      g.stroke();
    });
  }
  return toTex(c);
}

function createBlushTex() {
  const c = makeCanvas(96, 64);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(48, 32, 2, 48, 32, 30);
  rad.addColorStop(0, 'rgba(255, 105, 130, 0.9)');
  rad.addColorStop(0.6, 'rgba(255, 120, 145, 0.45)');
  rad.addColorStop(1, 'rgba(255, 140, 160, 0)');
  g.fillStyle = rad;
  g.save();
  g.scale(1.5, 1);
  g.beginPath();
  g.arc(32, 32, 30, 0, Math.PI * 2);
  g.restore();
  g.fill();
  return toTex(c);
}

function createMouthTex(kind) {
  const c = makeCanvas(128, 80);
  const g = c.getContext('2d');
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = '#3b1712';
  g.lineWidth = 7;
  const tongue = (x, y, rx, ry) => {
    g.fillStyle = '#ec7f86';
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  g.beginPath();
  if (kind === 'cat') {
    g.moveTo(28, 28);
    g.quadraticCurveTo(46, 54, 64, 30);
    g.quadraticCurveTo(82, 54, 100, 28);
    g.stroke();
  } else if (kind === 'smile') {
    g.moveTo(30, 26);
    g.quadraticCurveTo(64, 64, 98, 26);
    g.stroke();
  } else if (kind === 'grin') {
    g.moveTo(26, 20);
    g.quadraticCurveTo(64, 96, 102, 20);
    g.closePath();
    g.fillStyle = '#4a1418';
    g.fill();
    g.save();
    g.clip();
    tongue(64, 58, 20, 12);
    g.restore();
    g.lineWidth = 5;
    g.stroke();
  } else if (kind === 'open') {
    g.ellipse(64, 40, 16, 22, 0, 0, Math.PI * 2);
    g.fillStyle = '#4a1418';
    g.fill();
    g.save();
    g.clip();
    tongue(64, 58, 12, 9);
    g.restore();
    g.lineWidth = 5;
    g.stroke();
  } else if (kind === 'wavy') {
    g.moveTo(28, 42);
    g.lineTo(44, 32);
    g.lineTo(64, 44);
    g.lineTo(84, 32);
    g.lineTo(100, 42);
    g.stroke();
  } else {
    g.moveTo(44, 40);
    g.lineTo(84, 40);
    g.stroke();
  }
  return toTex(c);
}

export function createPartyTextures(renderer) {
  const wallCanvas = createWallTex();
  return {
    eyeFox: createEyeTex('#1f6b3e', '#8fe08a', true),
    eyeBear: createEyeTex('#3a2210', '#a8703a', false),
    eyePeng: createEyeTex('#16223e', '#5f86c8', false),
    blush: createBlushTex(),
    mouths: Object.fromEntries(['cat', 'smile', 'grin', 'open', 'wavy', 'flat'].map((k) => [k, createMouthTex(k)])),
    env: createEnvMap(renderer),
    tableTop: createTableTopTex(),
    floor: createFloorTex(),
    susan: createSusanTex(),
    wallCanvas,
    makeWallTex: (rx, ry) => toTex(wallCanvas, { repeat: [rx, ry] }),
    label: createLabelTex(),
    neckLabel: createNeckLabelTex(),
    foil: createFoilTex(),
    cork: createCorkTex(),
    cap: createCapTex(),
    sequin: createSequinTex(),
    hatStripe: createHatStripeTex(),
    softCircle: createSoftCircleTex(),
    spark: createSparkTex(),
    bubble: createBubbleTex(),
  };
}
