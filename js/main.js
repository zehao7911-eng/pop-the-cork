import * as THREE from '../vendor/three.module.min.js';
import { createPartyTextures } from './textures.js';
import { PartyScene } from './scene.js';
import { PartyAudio } from './audio.js';
import { PartyPostFX } from './postfx.js';

const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth <= 520;
const MAX_DPR = IS_MOBILE ? 1.5 : 1.75;
const TOTAL_BOTTLES = 6;
const START_LIVES = 2;
const CLOCK = ['11:50', '11:52', '11:54', '11:56', '11:58', '11:59'];

const PROPS = {
  listen: { name: 'LISTEN', sub: 'Peek next click' },
  toast: { name: 'TOAST', sub: 'Skip your turn' },
  spin: { name: 'SPIN', sub: 'Pass it back' },
  dare: { name: 'DARE', sub: 'Next: 2+ clicks' },
};
const PROP_IDS = Object.keys(PROPS);

const PROP_SVG = {
  listen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v5a6 6 0 0 0 12 0V3"/><path d="M12 14v2.5a3.5 3.5 0 0 0 7 0V15"/><circle cx="19" cy="13" r="2"/></svg>',
  toast: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 4.5l6 1.6-1 3.6a3 3 0 0 1-5.8-1.6z"/><path d="M5.6 9.6 4 15.4M2.4 15l3.2.8"/><path d="M20.5 4.5l-6 1.6 1 3.6a3 3 0 0 0 5.8-1.6z"/><path d="M18.4 9.6 20 15.4M21.6 15l-3.2.8"/><path d="M12 2v2M9.5 2.8l.8 1.4M14.5 2.8l-.8 1.4"/></svg>',
  spin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 3.5V8h-4.5"/></svg>',
  dare: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2 5 13.5h6L9.8 22 19 10h-6z"/></svg>',
};
const GLASS_SVG = '<svg viewBox="0 0 24 24"><path d="M3 5h18c0 4.2-4 7.2-9 7.2S3 9.2 3 5z" fill="currentColor"/><path d="M12 12v7M8 21h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';

const GUESTS = [
  { name: 'YOU' },
  { name: 'ROXY', style: 'cunning', laugh: 1.3 },
  { name: 'BRUNO', style: 'reckless', laugh: 0.72 },
  { name: 'WADDLES', style: 'cautious', laugh: 1.05 },
];
const QUIPS = {
  1: {
    think: ['Hmm... decisions.', 'Your move, darlings.', 'Let me feel the fizz...'],
    twist: ['Easy does it~', 'Watch and learn.'],
    brave: ['Fortune favors the fabulous!'],
    listenPop: ['Oh... oh no.', 'That sounds... tight.'],
    listenSafe: ['Mmm, lovely.', 'Purring softly...'],
    dodge: ['Not my dress, darling!', 'Toodle-oo!'],
    dare: ['I dare you, sweetie.'],
    soaked: ['My FUR! My SEQUINS!', 'This is couture!'],
    laugh: ['Oops~ Hehe!', "Darling, you're dripping!"],
    poke: ['Paws off the sequins!', 'Flattered, darling.'],
  },
  2: {
    think: ['Go big or go home!', 'Ha! Bring it on!'],
    twist: ['TWIST TIME!', 'Feel the power!'],
    brave: ['BEAR-LY nervous!'],
    listenPop: ['Uh... gulp.', 'That cork is ANGRY.'],
    listenSafe: ['Ha! Smooth!'],
    dodge: ['Nope! Bear out!', 'Cheers! Your turn!'],
    dare: ['Double or nothing, pal!'],
    soaked: ["BRRR! It's COLD!", 'My TUX!'],
    laugh: ['HA-HA-HA!', 'BWAHAHA!'],
    poke: ['Hey! That tickles!', 'Wanna arm wrestle?'],
  },
  3: {
    think: ['Steady... steady...', 'Prudence, old chap.'],
    twist: ['One click. Precisely.', 'Gently does it.'],
    brave: ['Quite daring of me!'],
    listenPop: ['Good heavens...', 'Oh dear, oh dear.'],
    listenSafe: ['Perfectly safe, I assure you.'],
    dodge: ['I must decline!', 'A toast! Pass!'],
    dare: ['I must insist, dear fellow.'],
    soaked: ['Most undignified!', 'My monocle!'],
    laugh: ['Oh ho ho!', 'Splendid splash!'],
    poke: ['I say! Manners!', 'Mind the monocle.'],
  },
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomProp = () => PROP_IDS[Math.floor(Math.random() * PROP_IDS.length)];

// ---- DOM ----
const $ = (id) => document.getElementById(id);
const stageEl = $('portrait-stage');
const canvas = $('game-canvas');
const fxCanvas = $('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');
const panelEl = $('panel');
const clockText = $('clock-text');
const bottleText = $('bottle-text');
const btnSound = $('btn-sound');
const iconOn = $('icon-sound-on');
const iconOff = $('icon-sound-off');
const bannerLayer = $('banner-layer');
const calloutEl = $('callout');
const turnText = $('turn-text');
const youLives = $('you-lives');
const track = $('pressure-track');
const zoneText = $('zone-text');
const riskText = $('risk-text');
const hintChip = $('hint-chip');
const propRow = $('prop-row');
const btnTwist = $('btn-twist');
const twistSub = $('twist-sub');
const pips = [...document.querySelectorAll('#twist-pips i')];
const firstTip = $('first-tip');
const resultPanel = $('result-panel');
const resultKicker = $('result-kicker');
const resultTitle = $('result-title');
const resultBadge = $('result-badge');
const resultRank = $('result-rank');
const statBravery = $('stat-bravery');
const statBest = $('stat-best');
const statBottles = $('stat-bottles');
const btnReplay = $('btn-replay');
const plateLayer = $('plate-layer');

const plates = [null];
const bubbles = [null];
for (let i = 1; i <= 3; i++) {
  const p = document.createElement('div');
  p.className = 'plate';
  p.innerHTML = `<span class="plate-name">${GUESTS[i].name}</span><span class="plate-lives"></span><span class="plate-props"></span>`;
  plateLayer.appendChild(p);
  plates.push(p);
  const b = document.createElement('div');
  b.className = 'bubble hidden';
  plateLayer.appendChild(b);
  bubbles.push({ el: b, t: 0 });
}

// ---- THREE ----
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_MOBILE, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping;

const scene3 = new THREE.Scene();
scene3.background = new THREE.Color('#08070c');
scene3.fog = new THREE.FogExp2('#0a0810', 0.028);
const camera = new THREE.PerspectiveCamera(50, 0.6, 0.1, 40);
const tex = createPartyTextures(renderer);
scene3.environment = tex.env;
const party = new PartyScene(scene3, tex);
const audio = new PartyAudio();

// ---- STATE ----
const state = {
  token: 0,
  phase: 'setup',
  players: [],
  turn: 0,
  dir: 1,
  bottleNum: 1,
  lo: 4,
  hi: 9,
  P: 6,
  C: 0,
  dareMin: 1,
  pendingDare: 0,
  listen: null,
  publicHint: null,
  redThisTurn: 0,
  firstTwistDone: false,
  gold: 0,
  foam: 0,
  tension: 0,
  tensionVis: 0,
  camShake: 0,
  hitStop: 0,
};
const hold = { pressed: false };
let tipReadyAt = performance.now() + 1700;
setTimeout(() => updateHud(), 1750);

function wait(ms, token) {
  return new Promise((res) => setTimeout(() => res(token === state.token), ms));
}

function waitUntil(ms, token, cond) {
  return new Promise((res) => {
    const start = performance.now();
    const iv = setInterval(() => {
      if (token !== state.token) { clearInterval(iv); res(false); return; }
      if (cond() || performance.now() - start >= ms) { clearInterval(iv); res(true); }
    }, 25);
  });
}

const nameOf = (i) => (i === 0 ? 'YOU' : GUESTS[i].name);

function remainingCount() {
  return state.hi - Math.max(state.lo, state.C + 1) + 1;
}

function nextRisk() {
  if (state.C + 1 < state.lo) return 0;
  return 1 / Math.max(1, remainingCount());
}

function knownNext(i) {
  if (state.C + 1 < state.lo) return 'safe';
  if (remainingCount() <= 1) return 'pop';
  if (state.publicHint && state.publicHint.atC === state.C) return 'pop';
  if (state.listen && state.listen.who === i && state.listen.atC === state.C) return state.listen.pop ? 'pop' : 'safe';
  return null;
}

function nextAlive(from, dir) {
  let k = from;
  for (let n = 0; n < 4; n++) {
    k = (k + dir + 4) % 4;
    if (!state.players[k].out) return k;
  }
  return from;
}

// ---- UI HELPERS ----
function showBanner(text, variant = '') {
  bannerLayer.innerHTML = '';
  const el = document.createElement('div');
  el.className = `banner ${variant}`;
  el.textContent = text;
  bannerLayer.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}

let calloutTimer = null;
function showCallout(text, variant = '') {
  calloutEl.className = '';
  void calloutEl.offsetWidth;
  calloutEl.textContent = text;
  calloutEl.className = `show ${variant}`;
  if (calloutTimer) clearTimeout(calloutTimer);
  calloutTimer = setTimeout(() => { calloutEl.className = ''; }, variant === 'ny' ? 2600 : 900);
}

function say(i, text, dur = 1.8) {
  if (!bubbles[i]) return;
  const b = bubbles[i];
  b.el.textContent = text;
  b.el.classList.remove('hidden');
  b.t = dur;
}

const projV = new THREE.Vector3();
let stageW = 390;
let stageH = 844;
function toScreen(v) {
  projV.copy(v).project(camera);
  return { x: (projV.x * 0.5 + 0.5) * stageW, y: (-projV.y * 0.5 + 0.5) * stageH };
}

const popups = [];
function popupAt(worldPos, text, color = '#ffe39a', big = false) {
  const p = toScreen(worldPos);
  if (popups.length > 4) popups.shift();
  popups.push({ x: Math.max(70, Math.min(stageW - 70, p.x)), y: p.y, text, color, big, life: 1 });
}

const foamSplats = [];
function spawnFoamSplats(n) {
  for (let i = 0; i < n; i++) {
    const cx = stageW * (0.08 + Math.random() * 0.84);
    const cy = stageH * (0.08 + Math.random() * 0.62);
    const bubbles2 = [];
    const count = 7 + Math.floor(Math.random() * 8);
    const R = 22 + Math.random() * 38;
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * R;
      bubbles2.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 6 + Math.random() * R * 0.55 });
    }
    foamSplats.push({ x: cx, y: cy, b: bubbles2, life: 1.4 + Math.random() * 0.6, max: 2.0, drip: Math.random() * 30 });
  }
}

function setPips(n) {
  pips.forEach((p, i) => p.classList.toggle('on', i < n));
}

function vibrate(p) {
  if (navigator.vibrate) {
    try { navigator.vibrate(p); } catch (e) { /* ignore */ }
  }
}

function glassIcons(lives) {
  let h = '';
  for (let k = 0; k < START_LIVES; k++) h += `<i class="glass ${k < lives ? 'on' : 'off'}">${GLASS_SVG}</i>`;
  return h;
}

function updateTension() {
  const known = knownNext(state.turn);
  let t = nextRisk();
  if (known === 'pop') t = 1;
  if (known === 'safe') t = Math.min(t, 0.15);
  if (state.phase === 'end' || state.phase === 'setup') t = 0;
  state.tension = t;
  audio.setTension(t);
  party.setPressure(state.C / Math.max(1, state.hi));
}

function updateHud() {
  const s = state;
  const ended = s.phase === 'end';
  bottleText.textContent = ended ? (s.players[0] && s.players[0].out ? 'SOAKED' : 'HAPPY 2027') : (s.bottleNum === TOTAL_BOTTLES ? 'LAST BOTTLE' : `BOTTLE ${s.bottleNum}/${TOTAL_BOTTLES}`);
  if (!ended) clockText.textContent = `${CLOCK[s.bottleNum - 1]} PM`;

  const known = knownNext(0);
  let html = '';
  for (let k = 1; k <= s.hi; k++) {
    let cls = 'slot';
    if (k <= s.C) cls += k >= s.lo ? ' done hot' : ' done';
    else if (k < s.lo) cls += ' safe';
    else cls += ' danger';
    if (k === s.C + 1 && (s.phase === 'player_turn' || s.phase === 'twisting' || s.phase === 'ai_turn')) {
      cls += ' next';
      if (k >= s.lo && known === 'pop') cls += ' kpop';
      if (k >= s.lo && known === 'safe') cls += ' ksafe';
    }
    html += `<i class="${cls}"></i>`;
  }
  track.innerHTML = html;
  zoneText.innerHTML = `<b class="g">SAFE 1\u2013${s.lo - 1}</b><b class="r">POP ZONE ${s.lo}\u2013${s.hi}</b>`;

  const risk = nextRisk();
  let label;
  let cls = 'cool';
  if (known === 'pop' && s.C + 1 >= s.lo) { label = 'NEXT CLICK WILL POP!'; cls = 'hot'; }
  else if (known === 'safe' && s.C + 1 >= s.lo) { label = 'NEXT CLICK: SAFE (HEARD)'; cls = 'cool'; }
  else if (risk === 0) { label = 'NEXT CLICK: SAFE'; cls = 'cool'; }
  else { label = `NEXT CLICK: ${Math.round(risk * 100)}% POP`; cls = risk >= 0.5 ? 'hot' : 'warm'; }
  riskText.textContent = label;
  riskText.className = cls;

  const ph = s.phase;
  if (ph === 'player_turn') turnText.textContent = s.dareMin > 1 ? 'YOUR TURN \u00b7 DARED!' : 'YOUR TURN';
  else if (ph === 'twisting') turnText.textContent = 'TWISTING...';
  else if (ph === 'ai_turn') turnText.textContent = `${nameOf(s.turn)}'S TURN`;
  else if (ph === 'pop') turnText.textContent = 'POP!!';
  else if (ph === 'setup') turnText.textContent = 'FRESH BOTTLE...';
  else if (ph === 'end') turnText.textContent = s.players[0] && s.players[0].out ? 'SOAKED OUT!' : 'MIDNIGHT!';
  else turnText.textContent = 'PASSING...';

  youLives.innerHTML = glassIcons(s.players[0] ? s.players[0].lives : START_LIVES);

  // Props
  const me = s.players[0];
  propRow.innerHTML = '';
  if (me) {
    if (me.props.length === 0) {
      const msg = document.createElement('div');
      msg.className = 'no-props';
      msg.textContent = 'Survive 2+ red clicks in one turn to earn a prop';
      propRow.appendChild(msg);
    }
    me.props.forEach((id, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `prop-btn prop-${id}`;
      const blocked = (id === 'listen' && knownNext(0) !== null) || (id === 'dare' && s.pendingDare > 0);
      b.disabled = ph !== 'player_turn' || blocked;
      b.innerHTML = `${PROP_SVG[id]}<span class="p-name">${PROPS[id].name}</span><span class="p-sub">${PROPS[id].sub}</span>`;
      b.addEventListener('click', () => usePlayerProp(idx));
      propRow.appendChild(b);
    });
  }

  const myTurn = ph === 'player_turn' || ph === 'twisting';
  btnTwist.disabled = !myTurn;
  btnTwist.classList.toggle('hot', myTurn && (known === 'pop' || risk >= 0.5));
  btnTwist.classList.toggle('dared', myTurn && s.dareMin > 1);
  twistSub.textContent = myTurn && s.dareMin > 1 ? 'DARED \u00b7 MUST TWIST 2+' : 'Release to stop \u00b7 max 3 clicks';

  for (let i = 1; i <= 3; i++) {
    const p = s.players[i];
    if (!p) continue;
    const pl = plates[i];
    pl.classList.toggle('active', (ph === 'ai_turn' || ph === 'passing' || ph === 'pop') && s.turn === i);
    pl.classList.toggle('out', p.out);
    pl.querySelector('.plate-lives').innerHTML = p.out ? '<em>OUT</em>' : glassIcons(p.lives);
    pl.querySelector('.plate-props').innerHTML = p.props.map(() => '<i></i>').join('');
  }

  // Hint chip
  let hint = '';
  let hintCls = '';
  if (s.publicHint && s.publicHint.atC === s.C && (ph === 'player_turn' || ph === 'ai_turn')) {
    hint = `${nameOf(s.publicHint.by)} LISTENED & DODGED \u2014 NEXT CLICK POPS!`;
    hintCls = 'hot';
  } else if (s.listen && s.listen.who === 0 && s.listen.atC === s.C && ph === 'player_turn') {
    hint = s.listen.pop ? 'YOU HEARD IT: NEXT CLICK POPS! DODGE IT!' : 'YOU HEARD IT: NEXT CLICK IS SAFE';
    hintCls = s.listen.pop ? 'hot' : 'cool';
  } else if (ph === 'player_turn' && s.C + 1 >= s.lo && remainingCount() === 1) {
    hint = 'ONLY ONE CLICK LEFT \u2014 IT WILL POP!';
    hintCls = 'hot';
  }
  hintChip.textContent = hint;
  hintChip.className = hint ? hintCls : 'hidden';

  firstTip.classList.toggle('hidden', s.firstTwistDone || ph !== 'player_turn' || performance.now() < tipReadyAt);
  updateTension();
}

// ---- GAME FLOW ----
function startMatch() {
  state.token++;
  state.players = GUESTS.map((g, i) => ({ idx: i, name: g.name, lives: START_LIVES, props: [], bravery: 0, out: false }));
  state.players[0].props = ['listen', 'spin'];
  for (let i = 1; i <= 3; i++) state.players[i].props = [randomProp()];
  state.dir = 1;
  state.bottleNum = 1;
  state.gold = 0;
  state.foam = 0;
  state.camShake = 0;
  state.hitStop = 0;
  foamSplats.length = 0;
  popups.length = 0;
  hold.pressed = false;
  btnTwist.classList.remove('holding');
  bannerLayer.innerHTML = '';
  calloutEl.className = '';
  resultPanel.classList.add('hidden');
  document.body.classList.remove('state-end');
  for (let i = 1; i <= 3; i++) { bubbles[i].el.classList.add('hidden'); bubbles[i].t = 0; }
  party.resetAll();
  startBottle(0);
}

async function startBottle(starter) {
  const token = state.token;
  state.phase = 'setup';
  const b = state.bottleNum;
  if (b === 1) { state.lo = 4; state.hi = 9; }
  else if (b === TOTAL_BOTTLES) { state.lo = 3 + Math.floor(Math.random() * 3); state.hi = state.lo + 4; }
  else { state.lo = 3 + Math.floor(Math.random() * 4); state.hi = state.lo + 4 + Math.floor(Math.random() * 3); }
  state.P = state.lo + Math.floor(Math.random() * (state.hi - state.lo + 1));
  state.C = 0;
  state.listen = null;
  state.publicHint = null;
  state.pendingDare = 0;
  state.dareMin = 1;
  state.turn = starter;
  let dealt = false;
  if (b > 1) {
    for (const p of state.players) {
      if (!p.out && p.props.length < 3) { p.props.push(randomProp()); dealt = true; }
    }
  }
  party.resetBottle();
  party.faceSeat(starter);
  party.setActiveSeat(starter);
  audio.chime();
  updateHud();
  showBanner(b === TOTAL_BOTTLES ? `LAST BOTTLE OF 2026! POP ZONE ${state.lo}\u2013${state.hi}` : `BOTTLE ${b} \u00b7 POP ZONE ${state.lo}\u2013${state.hi}`, 'gold');
  if (dealt) setTimeout(() => { if (token === state.token) audio.propGain(); }, 450);
  if (!(await wait(b === 1 ? 800 : 1300, token))) return;
  beginTurn(starter);
}

function beginTurn(i) {
  state.turn = i;
  state.dareMin = state.pendingDare > 0 ? state.pendingDare : 1;
  state.pendingDare = 0;
  state.redThisTurn = 0;
  party.faceSeat(i);
  party.setActiveSeat(i);
  if (state.dareMin > 1) party.dareFx(i);
  setPips(0);
  if (i === 0) {
    state.phase = 'player_turn';
    updateHud();
    if (state.dareMin > 1) showBanner('YOU WERE DARED! TWIST 2 OR MORE', 'danger');
  } else {
    state.phase = 'ai_turn';
    updateHud();
    runAiTurn(i);
  }
}

function doClick(i) {
  state.C++;
  const danger = state.C >= state.lo;
  party.twistClick(danger);
  audio.click(state.C / state.hi);
  if (i === 0) vibrate(danger ? 20 : 8);
  if (state.C === state.P) {
    popSequence(i);
    return true;
  }
  if (danger) {
    state.players[i].bravery++;
    state.redThisTurn++;
    for (let g = 1; g <= 3; g++) {
      if (g !== i && !state.players[g].out && Math.random() < 0.55) party.guests[g].setMood('nervous', 0.6);
    }
  }
  const cw = party.corkWorld(new THREE.Vector3()).add(new THREE.Vector3(0, 0.12, 0));
  popupAt(cw, danger ? `CLICK ${state.C}!` : `click ${state.C}`, danger ? '#ffcf73' : '#efe4c8', danger);
  updateHud();
  return false;
}

async function popSequence(i) {
  const token = state.token;
  state.phase = 'pop';
  hold.pressed = false;
  btnTwist.classList.remove('holding');
  audio.pop();
  state.hitStop = 0.13;
  state.camShake = 1;
  state.gold = 0.5;
  showCallout('POP!', 'pop');
  updateHud();
  const p = state.players[i];
  await new Promise((res) => {
    party.popCork(i, () => {
      if (token !== state.token) { res(); return; }
      p.lives = Math.max(0, p.lives - 1);
      party.setLives(i, p.lives, true);
      audio.splash();
      audio.glassBreak();
      if (i === 0) {
        state.foam = 1;
        spawnFoamSplats(12);
        vibrate([70, 40, 150]);
        showBanner(p.lives > 0 ? 'YOU GOT SOAKED! -1 GLASS' : "YOU'RE SOAKED OUT!", 'danger');
        for (let g = 1; g <= 3; g++) {
          if (state.players[g].out) continue;
          party.guests[g].setMood('laugh', 1.8);
        }
        const laugher = [1, 2, 3].filter((g) => !state.players[g].out);
        if (laugher.length) {
          const g = pick(laugher);
          say(g, pick(QUIPS[g].laugh));
          audio.laugh(GUESTS[g].laugh);
        }
      } else {
        party.guests[i].soak();
        say(i, pick(QUIPS[i].soaked));
        audio.partyHorn();
        showBanner(p.lives > 0 ? `${p.name} GOT SOAKED! -1 GLASS` : `${p.name} IS SOAKED OUT!`, 'gold');
        for (let g = 1; g <= 3; g++) {
          if (g !== i && !state.players[g].out) party.guests[g].setMood('laugh', 1.6);
        }
        popupAt(party.guestHeadWorld(i, new THREE.Vector3()).add(new THREE.Vector3(0, 0.55, 0)), 'SPLASH!', '#bfe9ff', true);
      }
      if (p.lives === 0) {
        p.out = true;
        if (i > 0) setTimeout(() => { if (token === state.token) party.guests[i].setOut(true); }, 1500);
      }
      updateHud();
      res();
    });
  });
  if (!(await wait(1750, token))) return;
  if (state.players[0].out) { finishMatch('lose'); return; }
  if ([1, 2, 3].every((k) => state.players[k].out)) { finishMatch('sweep'); return; }
  if (state.bottleNum >= TOTAL_BOTTLES) { finishMatch('midnight'); return; }
  state.bottleNum++;
  const starter = p.out ? nextAlive(i, state.dir) : i;
  startBottle(starter);
}

async function endTwistTurn(i) {
  const token = state.token;
  state.phase = 'passing';
  const p = state.players[i];
  if (state.redThisTurn >= 2 && p.props.length < 3) {
    const np = randomProp();
    p.props.push(np);
    audio.propGain();
    const pos = i === 0 ? new THREE.Vector3(0, 0.6, 1.1) : party.guestHeadWorld(i, new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0));
    popupAt(pos, `DARING! +${PROPS[np].name}`, '#a8f5c8', true);
    if (i > 0) say(i, pick(QUIPS[i].brave));
    else showBanner(`DARING TWIST! YOU EARNED ${PROPS[np].name}`, 'safe');
  }
  updateHud();
  if (!(await wait(i === 0 ? 420 : 360, token))) return;
  beginTurn(nextAlive(i, state.dir));
}

async function doEscape(i, kind) {
  const token = state.token;
  state.phase = 'passing';
  if (state.listen && state.listen.who === i && state.listen.atC === state.C && state.listen.pop) {
    state.publicHint = { atC: state.C, by: i };
  }
  if (kind === 'toast') {
    audio.clink();
    showBanner(`${nameOf(i)} RAISED A TOAST \u2014 TURN SKIPPED!`, 'gold');
  } else {
    state.dir *= -1;
    audio.whoosh();
    party.spinFlourish(state.dir);
    showBanner('SPIN! ORDER REVERSED \u2014 PASSED BACK!', 'gold');
  }
  const pos = i === 0 ? new THREE.Vector3(0, 0.5, 1.0) : party.guestHeadWorld(i, new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0));
  popupAt(pos, kind === 'toast' ? 'CHEERS!' : 'SPIN!', '#ffe39a', true);
  updateHud();
  if (!(await wait(kind === 'spin' ? 1000 : 800, token))) return;
  beginTurn(nextAlive(i, state.dir));
}

// ---- PLAYER ACTIONS ----
function usePlayerProp(idx) {
  if (state.phase !== 'player_turn') return;
  const me = state.players[0];
  const id = me.props[idx];
  if (!id) return;
  audio.ensure();
  audio.startMusic();
  if (id === 'listen' && knownNext(0) !== null) return;
  if (id === 'dare' && state.pendingDare > 0) return;
  me.props.splice(idx, 1);
  if (id === 'listen') {
    const pop = state.C + 1 === state.P;
    state.listen = { who: 0, atC: state.C, pop };
    audio.listen();
    party.listenFx();
    setTimeout(() => audio.verdict(pop), 650);
    showBanner(pop ? 'YOU HEAR IT STRAIN... NEXT CLICK POPS!' : 'ALL QUIET... NEXT CLICK IS SAFE', pop ? 'danger' : 'safe');
    updateHud();
  } else if (id === 'toast' || id === 'spin') {
    doEscape(0, id);
  } else if (id === 'dare') {
    state.pendingDare = 2;
    audio.dare();
    const target = nextAlive(0, state.dir);
    party.dareFx(target);
    if (target > 0) {
      party.guests[target].setMood('shocked', 1.3);
      say(target, 'W-what?!');
    }
    showBanner(`DARE! ${nameOf(target)} MUST TWIST 2+`, 'danger');
    updateHud();
  }
}

async function startPlayerTwist() {
  if (state.phase !== 'player_turn') return;
  const token = state.token;
  state.phase = 'twisting';
  state.firstTwistDone = true;
  btnTwist.classList.add('holding');
  updateHud();
  const min = Math.max(1, state.dareMin);
  let clicks = 0;
  if (!(await wait(110, token))) return;
  for (;;) {
    const popped = doClick(0);
    clicks++;
    setPips(clicks);
    if (popped) return;
    if (clicks >= 3) break;
    if (!hold.pressed && clicks >= min) break;
    if (!(await waitUntil(560, token, () => !hold.pressed && clicks >= min))) return;
    if (state.phase !== 'twisting') return;
    if (!hold.pressed && clicks >= min) break;
  }
  btnTwist.classList.remove('holding');
  endTwistTurn(0);
}

// ---- AI ----
async function runAiTurn(i) {
  const token = state.token;
  const p = state.players[i];
  const g = party.guests[i];
  const style = GUESTS[i].style;
  const has = (id) => p.props.indexOf(id) !== -1;
  const use = (id) => p.props.splice(p.props.indexOf(id), 1);
  g.setMood('think', 1.4);
  if (Math.random() < 0.35) say(i, pick(QUIPS[i].think), 1.4);
  if (!(await wait(650 + Math.random() * 400, token))) return;

  let know = knownNext(i);
  let risk = nextRisk();

  // LISTEN
  if (know === null && risk >= 0.2 && has('listen') && Math.random() < (style === 'reckless' ? 0.55 : 0.92)) {
    use('listen');
    const pop = state.C + 1 === state.P;
    state.listen = { who: i, atC: state.C, pop };
    know = pop ? 'pop' : 'safe';
    audio.listen();
    party.listenFx();
    g.setMood(pop ? 'nervous' : 'smug', 1.6);
    say(i, pick(pop ? QUIPS[i].listenPop : QUIPS[i].listenSafe), 1.6);
    showBanner(`${p.name} LISTENS TO THE CORK...`);
    updateHud();
    if (!(await wait(1250, token))) return;
  }

  // ESCAPE with TOAST / SPIN
  const canToast = has('toast');
  const canSpin = has('spin');
  let wantEscape = false;
  if (know === 'pop') wantEscape = true;
  else if (know === null && risk >= 0.5 && Math.random() < 0.78) wantEscape = true;
  else if (know === null && risk >= 0.34 && style === 'cunning' && Math.random() < 0.5) wantEscape = true;
  if (wantEscape && (canToast || canSpin)) {
    let kind = canToast ? 'toast' : 'spin';
    if (canToast && canSpin) {
      // Cunning guests aim the danger straight at YOU
      const nextT = nextAlive(i, state.dir);
      const nextS = nextAlive(i, -state.dir);
      if (style === 'cunning') kind = nextS === 0 ? 'spin' : 'toast';
      else kind = nextT === 0 ? 'toast' : (Math.random() < 0.5 ? 'toast' : 'spin');
    }
    use(kind);
    g.setMood('smug', 1.4);
    say(i, pick(QUIPS[i].dodge), 1.5);
    doEscape(i, kind);
    return;
  }
  if (know === 'pop') g.setMood('nervous', 3);

  // DARE the next guest
  if (has('dare') && state.pendingDare === 0 && (risk >= 0.2 || state.C + 4 >= state.lo) && Math.random() < 0.55) {
    use('dare');
    state.pendingDare = 2;
    const target = nextAlive(i, state.dir);
    audio.dare();
    party.dareFx(target);
    say(i, pick(QUIPS[i].dare), 1.4);
    if (target > 0) party.guests[target].setMood('shocked', 1.2);
    showBanner(`${p.name} DARES ${nameOf(target)}: TWIST 2+!`, 'danger');
    updateHud();
    if (!(await wait(900, token))) return;
  }

  // How many clicks?
  const safeLeft = Math.max(0, state.lo - 1 - state.C);
  let k = 1;
  if (know === 'safe' && state.C + 1 >= state.lo) {
    k = style === 'reckless' && Math.random() < 0.5 ? 2 : 1;
  } else if (safeLeft > 0) {
    k = Math.min(3, safeLeft);
    if (style === 'reckless' && safeLeft < 3 && Math.random() < 0.35) k = Math.min(3, safeLeft + 1);
    if (style === 'cautious' && safeLeft > 3) k = 2 + Math.floor(Math.random() * 2);
  } else {
    const n = remainingCount();
    if (style === 'reckless' && n >= 4 && Math.random() < 0.55) k = 2;
    if (style === 'cunning' && n >= 6 && Math.random() < 0.3) k = 2;
  }
  k = Math.min(3, Math.max(k, state.dareMin));

  g.setMood('twist', 6);
  if (Math.random() < 0.3) say(i, pick(QUIPS[i].twist), 1.2);
  for (let c = 0; c < k; c++) {
    if (!(await wait(c === 0 ? 300 : 480, token))) return;
    if (state.phase !== 'ai_turn') return;
    const popped = doClick(i);
    if (popped) return;
  }
  g.setMood(state.redThisTurn > 0 ? 'smug' : 'idle', 1.1);
  endTwistTurn(i);
}

// ---- END OF MATCH ----
function rankPlayers() {
  return [...state.players].sort((a, b) => (b.lives - a.lives) || (b.bravery - a.bravery) || (a.idx === 0 ? -1 : (b.idx === 0 ? 1 : 0)));
}

const ORD = ['1ST', '2ND', '3RD', '4TH'];

async function finishMatch(kind) {
  const token = state.token;
  state.phase = 'end';
  hold.pressed = false;
  audio.setTension(0);
  const ranking = rankPlayers();
  const youRank = ranking.findIndex((p) => p.idx === 0) + 1;
  const win = kind === 'sweep' || (kind === 'midnight' && youRank === 1);
  const myBravery = state.players[0].bravery;
  let best = 0;
  try { best = Number(localStorage.getItem('popTheCorkBest') || 0); } catch (e) { best = 0; }
  if (myBravery > best) {
    best = myBravery;
    try { localStorage.setItem('popTheCorkBest', String(best)); } catch (e) { /* ignore */ }
  }
  updateHud();

  if (kind === 'lose') {
    for (let g = 1; g <= 3; g++) party.guests[g].setMood('laugh', 2.5);
    audio.trombone();
    if (!(await wait(1500, token))) return;
  } else {
    showBanner(kind === 'sweep' ? 'LAST DRY GUEST! SKIP TO MIDNIGHT...' : 'THE CLOCK STRIKES MIDNIGHT...', 'gold');
    clockText.textContent = '11:59 PM';
    if (!(await wait(1100, token))) return;
    for (const n of ['3', '2', '1']) {
      showCallout(n, 'count');
      audio.countdownBeep(false);
      if (!(await wait(780, token))) return;
    }
    clockText.textContent = '12:00 AM';
    bottleText.textContent = 'HAPPY 2027';
    showCallout('HAPPY NEW YEAR!', 'ny');
    audio.countdownBeep(true);
    audio.auldLangSyne();
    party.celebrate(9);
    state.gold = 0.9;
    for (let g = 1; g <= 3; g++) party.guests[g].setMood('cheer', 7);
    vibrate([40, 60, 40, 60, 120]);
    if (!(await wait(2700, token))) return;
  }

  document.body.classList.add('state-end');
  resultKicker.textContent = kind === 'lose' ? 'THE PARTY GOES ON WITHOUT YOU' : 'HAPPY NEW YEAR 2027!';
  resultTitle.textContent = win ? 'LAST DRY GUEST!' : (kind === 'lose' ? 'SOAKED OUT!' : `${ORD[youRank - 1]} PLACE`);
  resultBadge.textContent = win ? 'WIN' : 'LOSE';
  resultBadge.classList.toggle('lose', !win);
  resultRank.innerHTML = ranking.map((p, r) => `
    <li class="${p.idx === 0 ? 'me' : ''}">
      <span class="r">${ORD[r]}</span>
      <span class="n">${p.idx === 0 ? 'YOU' : p.name}</span>
      <span class="l">${p.out ? '<em>SOAKED</em>' : glassIcons(p.lives)}</span>
      <span class="b">${p.bravery}<small>BRAVE</small></span>
    </li>`).join('');
  statBravery.textContent = String(myBravery);
  statBest.textContent = String(best);
  statBottles.textContent = String(state.bottleNum);
  btnReplay.textContent = win ? 'PLAY AGAIN' : 'REMATCH';
  resultPanel.classList.remove('hidden');
}

// ---- INPUT ----
function firstGesture() {
  audio.ensure();
  audio.startMusic();
}
stageEl.addEventListener('pointerdown', firstGesture, { passive: true });

btnTwist.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  firstGesture();
  if (state.phase !== 'player_turn') return;
  try { btnTwist.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  hold.pressed = true;
  startPlayerTwist();
});
const releaseHold = () => {
  hold.pressed = false;
};
btnTwist.addEventListener('pointerup', releaseHold);
btnTwist.addEventListener('pointercancel', releaseHold);
btnTwist.addEventListener('lostpointercapture', releaseHold);
btnTwist.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault();
    firstGesture();
    if (state.phase === 'player_turn') {
      hold.pressed = true;
      startPlayerTwist();
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') releaseHold();
});

btnReplay.addEventListener('click', () => {
  firstGesture();
  startMatch();
});

btnSound.addEventListener('click', () => {
  audio.ensure();
  audio.startMusic();
  const muted = audio.toggleMute();
  btnSound.setAttribute('aria-pressed', String(muted));
  iconOn.classList.toggle('hidden', muted);
  iconOff.classList.toggle('hidden', !muted);
});

// Poke a guest for a cheeky reaction
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let lastPoke = 0;
canvas.addEventListener('pointerdown', (e) => {
  const now = performance.now();
  if (now - lastPoke < 500) return;
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  for (let i = 1; i <= 3; i++) {
    if (state.players[i] && state.players[i].out) continue;
    if (raycaster.intersectObject(party.guests[i].root, true).length) {
      lastPoke = now;
      party.guests[i].setMood(Math.random() < 0.5 ? 'shocked' : 'smug', 1.0);
      say(i, pick(QUIPS[i].poke), 1.3);
      audio.laugh(GUESTS[i].laugh * 1.2);
      break;
    }
  }
});

// ---- LAYOUT & CAMERA ----
let postFX = null;
let reduced = false;
const camTarget = new THREE.Vector3(0, 1.5, -0.42);
const camDir = new THREE.Vector3(0, Math.sin(0.64), Math.cos(0.64));
const basePos = new THREE.Vector3();

function handleResize() {
  const rect = stageEl.getBoundingClientRect();
  stageW = Math.max(240, Math.round(rect.width));
  stageH = Math.max(320, Math.round(rect.height));
  const panelH = panelEl.getBoundingClientRect().height;
  stageEl.style.setProperty('--panel-h', `${Math.round(panelH)}px`);
  const visH = Math.max(220, stageH - panelH + 14);
  const dpr = Math.min(window.devicePixelRatio || 1, reduced ? 1.1 : MAX_DPR);
  renderer.setPixelRatio(dpr);
  renderer.setSize(stageW, stageH, false);
  fxCanvas.width = Math.round(stageW * dpr);
  fxCanvas.height = Math.round(stageH * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  camera.fov = 50;
  camera.aspect = stageW / visH;
  const halfTan = Math.tan(THREE.MathUtils.degToRad(25));
  const dist = Math.max(6.2, 1.6 / (halfTan * camera.aspect) - 0.3);
  camera.setViewOffset(stageW, visH, 0, 0, stageW, stageH);
  camera.updateProjectionMatrix();
  basePos.copy(camTarget).addScaledVector(camDir, dist);
  const inspect = { fox: 1, bear: 2, penguin: 3 }[new URLSearchParams(location.search).get('inspect')];
  if (inspect) {
    party.root.updateMatrixWorld(true);
    const hp = party.guestHeadWorld(inspect, new THREE.Vector3());
    camTarget.copy(hp).add(new THREE.Vector3(0, -0.15, 0));
    basePos.copy(hp).add(new THREE.Vector3(0, 0.35, 1.7));
  }
  camera.position.copy(basePos);
  camera.lookAt(camTarget);

  const w = Math.max(2, Math.floor(stageW * dpr));
  const h = Math.max(2, Math.floor(stageH * dpr));
  if (!postFX) postFX = new PartyPostFX(renderer, w, h);
  else postFX.resize(w, h);
}
window.addEventListener('resize', handleResize);
if (window.ResizeObserver) new ResizeObserver(() => handleResize()).observe(panelEl);
handleResize();

// ---- FX CANVAS ----
function renderFx(dt) {
  fxCtx.clearRect(0, 0, stageW, stageH);
  for (let i = foamSplats.length - 1; i >= 0; i--) {
    const f = foamSplats[i];
    f.life -= dt * 0.55;
    f.drip += dt * 18;
    if (f.life <= 0) { foamSplats.splice(i, 1); continue; }
    const a = Math.min(1, f.life);
    fxCtx.save();
    fxCtx.translate(f.x, f.y + f.drip * 0.4);
    for (const b of f.b) {
      const grad = fxCtx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r);
      grad.addColorStop(0, `rgba(255,255,255,${0.95 * a})`);
      grad.addColorStop(0.7, `rgba(252,246,230,${0.82 * a})`);
      grad.addColorStop(1, `rgba(230,215,180,${0.25 * a})`);
      fxCtx.fillStyle = grad;
      fxCtx.beginPath();
      fxCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.restore();
  }
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life -= dt * 1.1;
    p.y -= dt * 34;
    if (p.life <= 0) { popups.splice(i, 1); continue; }
    fxCtx.save();
    fxCtx.globalAlpha = Math.min(1, p.life * 2);
    fxCtx.font = p.big ? '900 18px Georgia, serif' : '800 13px Georgia, serif';
    fxCtx.textAlign = 'center';
    fxCtx.lineWidth = 4;
    fxCtx.strokeStyle = 'rgba(12, 8, 14, 0.92)';
    fxCtx.strokeText(p.text, p.x, p.y);
    fxCtx.fillStyle = p.color;
    fxCtx.fillText(p.text, p.x, p.y);
    fxCtx.restore();
  }
}

const anchorV = new THREE.Vector3();
function updateOverlays(dt) {
  for (let i = 1; i <= 3; i++) {
    party.guests[i].anchor.getWorldPosition(anchorV);
    const s = toScreen(anchorV);
    plates[i].style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`;
    const b = bubbles[i];
    if (b.t > 0) {
      b.t -= dt;
      const bx = Math.max(84, Math.min(stageW - 84, s.x));
      b.el.style.transform = `translate(${bx.toFixed(1)}px, ${(s.y - 46).toFixed(1)}px) translate(-50%, -100%)`;
      if (b.t <= 0) b.el.classList.add('hidden');
    }
  }
}

// ---- LOOP ----
let last = performance.now();
let frame = 0;
let slow = 0;
const lookTmp = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  frame++;
  if (dt > 0.034) {
    slow++;
    if (slow > 50 && !reduced) { reduced = true; handleResize(); }
  } else {
    slow = Math.max(0, slow - 1);
  }
  let simDt = dt;
  if (state.hitStop > 0) {
    state.hitStop -= dt;
    simDt = dt * 0.08;
  }
  state.gold = Math.max(0, state.gold - dt * 1.4);
  state.foam = Math.max(0, state.foam - dt * 1.3);
  state.camShake = Math.max(0, state.camShake - dt * 2.2);
  state.tensionVis += (state.tension - state.tensionVis) * Math.min(1, dt * 4);

  party.corkWorld(lookTmp);
  party.update(simDt, lookTmp, audio);

  const sh = state.camShake * state.camShake;
  camera.position.set(
    basePos.x + Math.sin(now * 0.00045) * 0.06 + (Math.random() - 0.5) * sh * 0.22,
    basePos.y + (Math.random() - 0.5) * sh * 0.16,
    basePos.z
  );
  camera.lookAt(camTarget);

  if (frame % 2 === 0) renderer.shadowMap.needsUpdate = true;
  postFX.render(scene3, camera, { gold: state.gold, foam: state.foam, tension: state.tensionVis * 0.6 }, reduced);
  renderFx(dt);
  updateOverlays(dt);
}

startMatch();
requestAnimationFrame(animate);
