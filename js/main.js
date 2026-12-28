import * as THREE from '../vendor/three.module.min.js';
import { createPartyTextures } from './textures.js?v=3';
import { PartyScene } from './scene.js?v=3';
import { PartyAudio } from './audio.js?v=3';
import { PartyPostFX } from './postfx.js?v=3';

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
const scorePill = $('score-pill');
const scoreVal = $('score-val');
const streakBadge = $('streak-badge');
const btnSound = $('btn-sound');
const iconOn = $('icon-sound-on');
const iconOff = $('icon-sound-off');
const rewardLayer = $('reward-layer');
const bannerLayer = $('banner-layer');
const calloutEl = $('callout');
const turnText = $('turn-text');
const dirBadge = $('dir-badge');
const youLives = $('you-lives');
const track = $('pressure-track');
const zoneText = $('zone-text');
const riskText = $('risk-text');
const hintChip = $('hint-chip');
const propRow = $('prop-row');
const btnTwist = $('btn-twist');
const twistFill = $('twist-fill');
const twistLabel = $('twist-label');
const twistSub = $('twist-sub');
const pips = [...document.querySelectorAll('#twist-pips i')];
const firstTip = $('first-tip');
const tipTag = $('tip-tag');
const tipTitle = $('tip-title');
const tipDesc = $('tip-desc');
const tipHand = $('tip-hand');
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
  streak: 0,
  score: 0,
  scoreVis: 0,
  lastPlayerTrap: null,
  newestPropIdx: -1,
  firstTwistDone: false,
  usedListen: false,
  usedDare: false,
  camMode: 'table',
  camSeat: 0,
  twistClicksLive: 0,
  gold: 0,
  foam: 0,
  tension: 0,
  tensionVis: 0,
  camShake: 0,
  hitStop: 0,
};
const hold = { pressed: false, charging: false, chargeStart: 0, chargeDur: 460 };
let tipReadyAt = performance.now() + 900;
setTimeout(() => updateHud(), 950);

function wait(ms, token) {
  return new Promise((res) => setTimeout(() => res(token === state.token), ms));
}

function waitUntil(ms, token, cond) {
  return new Promise((res) => {
    const start = performance.now();
    const iv = setInterval(() => {
      if (token !== state.token) { clearInterval(iv); res(false); return; }
      if (cond() || performance.now() - start >= ms) { clearInterval(iv); res(true); }
    }, 20);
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

// ---- UI & REWARD FEEDBACK HELPERS ----
function showBanner(text, variant = '') {
  bannerLayer.innerHTML = '';
  const el = document.createElement('div');
  el.className = `banner ${variant}`;
  el.textContent = text;
  bannerLayer.appendChild(el);
  setTimeout(() => el.remove(), 1850);
}

function showReward(kicker, title, sub, variant = '') {
  rewardLayer.innerHTML = '';
  const el = document.createElement('div');
  el.className = `reward-card ${variant}`;
  el.innerHTML = `<span class="reward-kicker">${kicker}</span><b class="reward-title">${title}</b><span class="reward-sub">${sub}</span>`;
  rewardLayer.appendChild(el);
  setTimeout(() => el.remove(), 1800);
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

function say(i, text, dur = 1.65) {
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
  if (popups.length > 5) popups.shift();
  popups.push({ x: Math.max(70, Math.min(stageW - 70, p.x)), y: p.y, text, color, big, life: 1 });
}

// Flying 2D Gold Coins arcing from 3D world position straight into the Score Pill!
const coins = [];
let bumpTimer = null;
function bumpScorePill() {
  scorePill.classList.remove('bump');
  void scorePill.offsetWidth;
  scorePill.classList.add('bump');
  if (bumpTimer) clearTimeout(bumpTimer);
  bumpTimer = setTimeout(() => scorePill.classList.remove('bump'), 180);
}

function awardScore(pts, worldPos, coinCount = 6) {
  if (pts <= 0) return;
  state.score += pts;
  if (state.players[0]) state.players[0].score = state.score;
  const start = toScreen(worldPos);
  const stRect = stageEl.getBoundingClientRect();
  const scRect = scorePill.getBoundingClientRect();
  const tx = (scRect.left + scRect.width * 0.45) - stRect.left;
  const ty = (scRect.top + scRect.height * 0.5) - stRect.top;
  const n = Math.max(1, Math.min(18, coinCount));
  const perCoin = pts / n;
  for (let k = 0; k < n; k++) {
    const spreadX = (Math.random() - 0.5) * 110;
    const spreadY = -45 - Math.random() * 65;
    coins.push({
      sx: start.x + (Math.random() - 0.5) * 26,
      sy: start.y + (Math.random() - 0.5) * 18,
      cx: (start.x + tx) * 0.5 + spreadX,
      cy: Math.min(start.y, ty) + spreadY,
      tx,
      ty,
      t: -k * 0.045,
      dur: 0.52 + Math.random() * 0.16,
      pts: perCoin,
      idx: k,
      spin: Math.random() * 6,
    });
  }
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
  party.setPressure(state.C / Math.max(1, state.hi), state.C + 1 >= state.lo && state.phase !== 'setup' && state.phase !== 'end');
}

function computeCoach(known, myProps) {
  const s = state;
  if (s.phase !== 'player_turn' || performance.now() < tipReadyAt) return null;
  const hasEscape = myProps.includes('spin') || myProps.includes('toast');
  const escapeProp = myProps.includes('spin') ? 'spin' : (myProps.includes('toast') ? 'toast' : null);

  if (known === 'pop' && s.C + 1 >= s.lo) {
    if (hasEscape) {
      return {
        tag: 'DANGER',
        title: 'NEXT CLICK WILL POP!',
        desc: `Tap ${escapeProp.toUpperCase()} now to dodge & trap the next guest (+500)!`,
        alert: true,
        pulseProp: escapeProp,
        pulseTwist: false,
        hand: false,
      };
    }
    return {
      tag: 'OH NO!',
      title: 'LAST CLICK LEFT!',
      desc: 'Brace yourself for the champagne blast!',
      alert: true,
      pulseProp: null,
      pulseTwist: true,
      hand: false,
    };
  }
  if (s.dareMin > 1) {
    return {
      tag: 'DARED',
      title: 'YOU MUST TWIST 2+ CLICKS!',
      desc: hasEscape ? `Hold TWIST for 2+ clicks — or tap ${escapeProp.toUpperCase()} to escape!` : 'Hold the button until 2 clicks snap!',
      alert: true,
      pulseProp: escapeProp,
      pulseTwist: true,
      hand: true,
    };
  }
  if (s.listen && s.listen.who === 0 && s.listen.atC === s.C && !s.listen.pop && s.C + 1 >= s.lo) {
    return {
      tag: 'SAFE!',
      title: 'CONFIRMED SAFE CLICK!',
      desc: `Twist now for FREE +${150 * Math.max(1, s.streak + 1)} pts & build your streak!`,
      alert: false,
      pulseProp: null,
      pulseTwist: true,
      hand: true,
    };
  }
  if (!s.firstTwistDone && s.C + 1 < s.lo) {
    return {
      tag: 'STEP 1',
      title: 'HOLD to twist 1–3 clicks!',
      desc: `Hold past SAFE 1–${s.lo - 1} to push ${nameOf(nextAlive(0, s.dir))} straight into RED!`,
      alert: false,
      pulseProp: null,
      pulseTwist: true,
      hand: true,
    };
  }
  if (s.C + 1 >= s.lo && myProps.includes('listen') && !s.usedListen) {
    return {
      tag: 'STEP 2',
      title: 'RED POP ZONE! (+150/click)',
      desc: 'Tap LISTEN to peek safely — or risk twisting for big gold & streak!',
      alert: false,
      pulseProp: 'listen',
      pulseTwist: false,
      hand: false,
    };
  }
  if (myProps.includes('dare') && !s.usedDare && s.pendingDare === 0 && s.bottleNum <= 2) {
    return {
      tag: 'TIP',
      title: 'TRAP WITH DARE!',
      desc: `Tap DARE to force ${nameOf(nextAlive(0, s.dir))} to twist 2+ clicks!`,
      alert: false,
      pulseProp: 'dare',
      pulseTwist: false,
      hand: false,
    };
  }
  return null;
}

function updateHud() {
  const s = state;
  const ended = s.phase === 'end';
  bottleText.textContent = ended ? (s.players[0] && s.players[0].out ? 'SOAKED' : '2027!') : `${s.bottleNum}/${TOTAL_BOTTLES}`;
  if (!ended) clockText.textContent = `${CLOCK[s.bottleNum - 1]} PM`;

  scoreVal.textContent = String(Math.round(s.scoreVis));
  streakBadge.classList.toggle('hidden', s.streak < 2);
  if (s.streak >= 2) streakBadge.textContent = s.streak >= 4 ? `x${s.streak} HOT` : `x${s.streak}`;

  dirBadge.textContent = s.dir > 0 ? '\u21bb CW' : '\u21ba CCW';
  dirBadge.classList.toggle('ccw', s.dir < 0);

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
  else if (risk === 0) { label = 'NEXT CLICK: SAFE (+25)'; cls = 'cool'; }
  else { label = `${Math.round(risk * 100)}% POP \u00b7 +${150 * Math.max(1, s.streak + 1)} PTS`; cls = risk >= 0.5 ? 'hot' : 'warm'; }
  riskText.textContent = label;
  riskText.className = cls;

  const ph = s.phase;
  if (ph === 'player_turn') turnText.textContent = s.dareMin > 1 ? 'YOUR TURN \u00b7 DARED!' : 'YOUR TURN';
  else if (ph === 'twisting') turnText.textContent = `TWISTING (${s.twistClicksLive}/3)...`;
  else if (ph === 'ai_turn') turnText.textContent = `${nameOf(s.turn)}'S TURN`;
  else if (ph === 'pop') turnText.textContent = 'POP!!';
  else if (ph === 'setup') turnText.textContent = 'FRESH BOTTLE...';
  else if (ph === 'end') turnText.textContent = s.players[0] && s.players[0].out ? 'SOAKED OUT!' : 'MIDNIGHT!';
  else turnText.textContent = 'PASSING...';

  youLives.innerHTML = glassIcons(s.players[0] ? s.players[0].lives : START_LIVES);

  const me = s.players[0];
  const coach = me ? computeCoach(known, me.props) : null;

  // Props
  propRow.innerHTML = '';
  if (me) {
    if (me.props.length === 0) {
      const msg = document.createElement('div');
      msg.className = 'no-props';
      msg.textContent = 'Survive 2+ red clicks or trap a guest to earn a prop!';
      propRow.appendChild(msg);
    }
    me.props.forEach((id, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      const isCoachPulse = coach && coach.pulseProp === id;
      const isNew = idx === s.newestPropIdx;
      b.className = `prop-btn prop-${id}${isCoachPulse ? ' coach-pulse' : ''}${isNew ? ' prop-new' : ''}`;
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
  btnTwist.classList.toggle('coach-pulse', Boolean(coach && coach.pulseTwist));
  if (ph === 'twisting') {
    if (s.twistClicksLive >= 3) twistLabel.textContent = 'MAX 3 CLICKS!';
    else if (s.twistClicksLive >= 2) twistLabel.textContent = 'CLICK 2 \u00b7 RELEASE OR 3!';
    else if (s.twistClicksLive >= 1) twistLabel.textContent = s.dareMin > 1 ? 'KEEP HOLDING FOR 2!' : 'CLICK 1 \u00b7 KEEP HOLDING!';
    else twistLabel.textContent = 'TWISTING...';
    twistSub.textContent = s.twistClicksLive >= s.dareMin ? 'Release anytime to stop' : `Keep holding (min ${s.dareMin})`;
  } else {
    twistLabel.textContent = 'HOLD TO TWIST';
    twistSub.textContent = myTurn && s.dareMin > 1 ? 'DARED \u00b7 MUST TWIST 2+' : 'Tap = 1 click \u00b7 Hold = 2\u20133 clicks';
  }

  for (let i = 1; i <= 3; i++) {
    const p = s.players[i];
    if (!p) continue;
    const pl = plates[i];
    pl.classList.toggle('active', (ph === 'ai_turn' || ph === 'passing' || ph === 'pop') && s.turn === i);
    pl.classList.toggle('out', p.out);
    pl.querySelector('.plate-lives').innerHTML = p.out ? '<em>OUT</em>' : glassIcons(p.lives);
    pl.querySelector('.plate-props').innerHTML = p.props.map(() => '<i></i>').join('');
  }

  // Hint chip (for mid-turn public info)
  let hint = '';
  let hintCls = '';
  if (s.publicHint && s.publicHint.atC === s.C && ph === 'ai_turn') {
    hint = `${nameOf(s.publicHint.by)} LISTENED & DODGED \u2014 NEXT CLICK POPS!`;
    hintCls = 'hot';
  }
  hintChip.textContent = hint;
  hintChip.className = hint ? hintCls : 'hidden';

  // Live Contextual Coach Bar
  if (coach) {
    tipTag.textContent = coach.tag;
    tipTitle.textContent = coach.title;
    tipDesc.textContent = coach.desc;
    firstTip.classList.toggle('alert', Boolean(coach.alert));
    tipHand.classList.toggle('hidden', !coach.hand);
    firstTip.classList.remove('hidden');
  } else {
    firstTip.classList.add('hidden');
  }

  updateTension();
}

// ---- GAME FLOW ----
function startMatch() {
  state.token++;
  state.players = GUESTS.map((g, i) => ({ idx: i, name: g.name, lives: START_LIVES, props: [], bravery: 0, score: 0, out: false }));
  state.players[0].props = ['listen', 'spin'];
  for (let i = 1; i <= 3; i++) state.players[i].props = [randomProp()];
  state.dir = 1;
  state.bottleNum = 1;
  state.streak = 0;
  state.score = 0;
  state.scoreVis = 0;
  state.lastPlayerTrap = null;
  state.newestPropIdx = -1;
  state.camMode = 'table';
  state.camSeat = 0;
  state.twistClicksLive = 0;
  state.gold = 0;
  state.foam = 0;
  state.camShake = 0;
  state.hitStop = 0;
  foamSplats.length = 0;
  popups.length = 0;
  coins.length = 0;
  hold.pressed = false;
  hold.charging = false;
  twistFill.style.width = '0%';
  btnTwist.classList.remove('holding');
  bannerLayer.innerHTML = '';
  rewardLayer.innerHTML = '';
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
  state.camMode = 'table';
  state.newestPropIdx = -1;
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
  state.lastPlayerTrap = null;
  state.turn = starter;
  let dealt = false;
  if (b > 1) {
    for (const p of state.players) {
      if (!p.out && p.props.length < 3) {
        p.props.push(randomProp());
        if (p.idx === 0) state.newestPropIdx = p.props.length - 1;
        dealt = true;
      }
    }
  }
  party.resetBottle();
  party.faceSeat(starter);
  party.setActiveSeat(starter);
  audio.chime();
  updateHud();
  showBanner(b === TOTAL_BOTTLES ? `FINAL BOTTLE! POP ZONE ${state.lo}\u2013${state.hi}` : `BOTTLE ${b} \u00b7 POP ZONE ${state.lo}\u2013${state.hi}`, 'gold');
  if (dealt) setTimeout(() => { if (token === state.token) audio.propGain(); }, 350);
  if (!(await wait(b === 1 ? 620 : 1050, token))) return;
  state.newestPropIdx = -1;
  beginTurn(starter);
}

function beginTurn(i) {
  state.turn = i;
  state.dareMin = state.pendingDare > 0 ? state.pendingDare : 1;
  state.pendingDare = 0;
  state.redThisTurn = 0;
  state.twistClicksLive = 0;
  party.faceSeat(i);
  party.setActiveSeat(i);
  if (state.dareMin > 1) party.dareFx(i);
  setPips(0);
  if (i === 0) {
    state.phase = 'player_turn';
    state.camMode = 'table';
    updateHud();
    if (state.dareMin > 1) showBanner('YOU WERE DARED! TWIST 2+ CLICKS', 'danger');
  } else {
    state.phase = 'ai_turn';
    state.camMode = 'guest_focus';
    state.camSeat = i;
    updateHud();
    runAiTurn(i);
  }
}

function doClick(i) {
  state.C++;
  const danger = state.C >= state.lo;
  party.twistClick(danger, i);
  audio.click(state.C / state.hi);
  if (danger) audio.hiss(state.C / state.hi);
  if (i === 0) vibrate(danger ? 22 : 9);
  if (state.C === state.P) {
    popSequence(i);
    return true;
  }
  const cw = party.corkWorld(new THREE.Vector3()).add(new THREE.Vector3(0, 0.14, 0));
  if (danger) {
    state.players[i].bravery++;
    state.redThisTurn++;
    if (i === 0) {
      state.streak++;
      const pts = 150 * state.streak;
      state.gold = Math.max(state.gold, 0.35);
      awardScore(pts, cw, Math.min(10, 4 + state.streak * 2));
      party.rewardBurst(false);
      popupAt(cw, state.streak >= 2 ? `SURVIVED! +${pts} (x${state.streak})` : `SURVIVED! +${pts}`, '#8ff5be', true);
    } else {
      state.players[i].score += 150;
      popupAt(cw, `CLICK ${state.C}! SAFE!`, '#ffcf73', true);
    }
    for (let g = 1; g <= 3; g++) {
      if (g !== i && !state.players[g].out) {
        party.guests[g].setMood(Math.random() < 0.5 ? 'gasp' : 'nervous', 0.75);
      }
    }
  } else {
    if (i === 0) {
      awardScore(25, cw, 2);
      popupAt(cw, `CLICK ${state.C} · +25`, '#ffeaa8', false);
    } else {
      state.players[i].score += 25;
      popupAt(cw, `click ${state.C}`, '#efe4c8', false);
    }
  }
  updateHud();
  return false;
}

async function popSequence(i) {
  const token = state.token;
  state.phase = 'pop';
  state.camMode = 'pop';
  state.camSeat = i;
  hold.pressed = false;
  hold.charging = false;
  party.setCharge(0);
  twistFill.style.width = '0%';
  btnTwist.classList.remove('holding');
  audio.pop();
  state.hitStop = 0.12;
  state.camShake = 1.05;
  state.gold = 0.55;
  showCallout('POP!', 'pop');
  updateHud();
  const p = state.players[i];
  const wasTrapped = i > 0 && state.lastPlayerTrap && state.lastPlayerTrap.bottle === state.bottleNum && state.lastPlayerTrap.victim === i;
  const trapMode = wasTrapped ? state.lastPlayerTrap.mode : null;

  await new Promise((res) => {
    party.popCork(i, () => {
      if (token !== state.token) { res(); return; }
      p.lives = Math.max(0, p.lives - 1);
      party.setLives(i, p.lives, true);
      audio.splash();
      audio.glassBreak();
      if (i === 0) {
        state.streak = 0;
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
        for (let g = 1; g <= 3; g++) {
          if (g !== i && !state.players[g].out) party.guests[g].setMood('laugh', 1.6);
        }
        const headPos = party.guestHeadWorld(i, new THREE.Vector3()).add(new THREE.Vector3(0, 0.52, 0));
        popupAt(headPos, 'SPLASH!', '#bfe9ff', true);

        // JUICY REWARD PAYOUT WHEN AN AI GETS SOAKED!
        if (wasTrapped && !state.players[0].out) {
          const bonus = trapMode === 'push' ? 300 : 500;
          let extraSub = `+${bonus} PTS!`;
          if (state.players[0].props.length < 3 && trapMode !== 'push') {
            const np = randomProp();
            state.players[0].props.push(np);
            state.newestPropIdx = state.players[0].props.length - 1;
            extraSub = `+${bonus} PTS · +${PROPS[np].name}!`;
          }
          audio.jackpot();
          party.rewardBurst(true);
          state.gold = 0.85;
          awardScore(bonus, headPos, 16);
          showReward(trapMode === 'push' ? 'PRESSURE TRAP!' : 'MASTER BLUFF!', 'OUTPLAYED!', extraSub, 'trap');
          showBanner(p.lives > 0 ? `${p.name} FELL FOR YOUR TRAP!` : `${p.name} SOAKED OUT!`, 'gold');
        } else if (!state.players[0].out) {
          awardScore(200, headPos, 8);
          showReward('BOTTLE CLEARED', 'STAYED DRY!', '+200 BONUS PTS');
          showBanner(p.lives > 0 ? `${p.name} GOT SOAKED! -1 GLASS` : `${p.name} IS SOAKED OUT!`, 'gold');
        }
      }
      if (p.lives === 0) {
        p.out = true;
        if (i > 0) setTimeout(() => { if (token === state.token) party.guests[i].setOut(true); }, 1350);
      }
      updateHud();
      res();
    });
  });

  if (!(await wait(1420, token))) return;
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
  const nextSeat = nextAlive(i, state.dir);
  if (i === 0 && state.C + 1 >= state.lo && nextSeat > 0) {
    state.lastPlayerTrap = { bottle: state.bottleNum, mode: 'push', victim: nextSeat };
  }
  if (state.redThisTurn >= 2) {
    let sub = '+300 BONUS PTS!';
    if (p.props.length < 3) {
      const np = randomProp();
      p.props.push(np);
      if (i === 0) state.newestPropIdx = p.props.length - 1;
      sub = `+300 PTS · +${PROPS[np].name}!`;
    }
    const pos = i === 0 ? party.corkWorld(new THREE.Vector3()) : party.guestHeadWorld(i, new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0));
    if (i === 0) {
      audio.jackpot();
      party.rewardBurst(true);
      state.gold = 0.75;
      awardScore(300, pos, 14);
      showReward('2+ RED CLICKS SURVIVED', 'DARING JACKPOT!', sub);
    } else {
      audio.propGain();
      p.score += 300;
      popupAt(pos, 'DARING! +PROP', '#a8f5c8', true);
      say(i, pick(QUIPS[i].brave));
    }
  }
  updateHud();
  if (!(await wait(i === 0 ? 320 : 280, token))) return;
  state.newestPropIdx = -1;
  beginTurn(nextSeat);
}

async function doEscape(i, kind) {
  const token = state.token;
  state.phase = 'passing';
  const knewPop = state.listen && state.listen.who === i && state.listen.atC === state.C && state.listen.pop;
  if (knewPop) state.publicHint = { atC: state.C, by: i };

  if (kind === 'toast') {
    audio.clink();
    party.toastFx(i);
    if (i > 0) party.guests[i].setMood('toast', 1.1);
    showBanner(`${nameOf(i)} RAISED A TOAST \u2014 TURN SKIPPED!`, 'gold');
  } else {
    state.dir *= -1;
    audio.whoosh();
    party.spinFlourish(state.dir);
    dirBadge.classList.add('flip');
    setTimeout(() => dirBadge.classList.remove('flip'), 360);
    showBanner('SPIN! ORDER REVERSED \u2014 PASSED BACK!', 'gold');
  }

  const nextSeat = nextAlive(i, state.dir);
  if (i === 0 && nextSeat > 0) {
    state.lastPlayerTrap = { bottle: state.bottleNum, mode: 'dodge', victim: nextSeat };
    if (knewPop || nextRisk() >= 0.33) {
      awardScore(100, party.corkWorld(new THREE.Vector3()), 5);
    }
  }
  const pos = i === 0 ? new THREE.Vector3(0, 0.55, 0.9) : party.guestHeadWorld(i, new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0));
  popupAt(pos, kind === 'toast' ? 'CHEERS!' : 'SPIN!', '#ffe39a', true);
  updateHud();
  if (!(await wait(kind === 'spin' ? 820 : 680, token))) return;
  beginTurn(nextSeat);
}

// ---- PLAYER ACTIONS ----
async function usePlayerProp(idx) {
  if (state.phase !== 'player_turn') return;
  const me = state.players[0];
  const id = me.props[idx];
  if (!id) return;
  audio.ensure();
  audio.startMusic();
  if (id === 'listen' && knownNext(0) !== null) return;
  if (id === 'dare' && state.pendingDare > 0) return;
  const token = state.token;
  me.props.splice(idx, 1);
  state.newestPropIdx = -1;

  if (id === 'listen') {
    state.usedListen = true;
    state.phase = 'passing';
    state.camMode = 'listen';
    const pop = state.C + 1 === state.P;
    state.listen = { who: 0, atC: state.C, pop };
    audio.listen();
    party.listenFx(pop);
    showBanner('LISTENING TO THE CORK...', 'gold');
    updateHud();
    if (!(await wait(620, token))) return;
    audio.verdict(pop);
    showBanner(pop ? 'CREAKING!! NEXT CLICK WILL POP!' : 'ALL QUIET! NEXT CLICK IS SAFE!', pop ? 'danger' : 'safe');
    popupAt(party.corkWorld(new THREE.Vector3()).add(new THREE.Vector3(0, 0.16, 0)), pop ? 'WILL POP!!' : 'SAFE CLICK!', pop ? '#ff7c68' : '#8ff5be', true);
    if (!(await wait(420, token))) return;
    state.phase = 'player_turn';
    state.camMode = 'table';
    updateHud();
  } else if (id === 'toast' || id === 'spin') {
    doEscape(0, id);
  } else if (id === 'dare') {
    state.usedDare = true;
    state.pendingDare = 2;
    audio.dare();
    const target = nextAlive(0, state.dir);
    state.lastPlayerTrap = { bottle: state.bottleNum, mode: 'dare', victim: target };
    party.dareFx(target, 0);
    if (target > 0) {
      party.guests[target].setMood('shocked', 1.4);
      say(target, 'W-what?!');
    }
    awardScore(75, party.corkWorld(new THREE.Vector3()), 4);
    showBanner(`DARE! ${nameOf(target)} MUST TWIST 2+ CLICKS!`, 'danger');
    updateHud();
  }
}

async function startPlayerTwist() {
  if (state.phase !== 'player_turn') return;
  const token = state.token;
  state.phase = 'twisting';
  state.camMode = 'twist_self';
  state.firstTwistDone = true;
  state.twistClicksLive = 0;
  btnTwist.classList.add('holding');
  updateHud();
  const min = Math.max(1, state.dareMin);
  let clicks = 0;
  if (!(await wait(65, token))) return;
  for (;;) {
    const popped = doClick(0);
    clicks++;
    state.twistClicksLive = clicks;
    setPips(clicks);
    if (popped) return;
    updateHud();
    if (clicks >= 3) break;
    if (!hold.pressed && clicks >= min) break;
    hold.charging = true;
    hold.chargeStart = performance.now();
    hold.chargeDur = 450;
    audio.chargePulse(clicks);
    if (!(await waitUntil(hold.chargeDur, token, () => !hold.pressed && clicks >= min))) return;
    hold.charging = false;
    party.setCharge(0);
    twistFill.style.width = '0%';
    if (state.phase !== 'twisting') return;
    if (!hold.pressed && clicks >= min) break;
  }
  hold.charging = false;
  party.setCharge(0);
  twistFill.style.width = '0%';
  btnTwist.classList.remove('holding');
  state.camMode = 'table';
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
  g.setMood('think', 1.1);
  if (Math.random() < 0.4) say(i, pick(QUIPS[i].think), 1.3);
  if (!(await wait(380 + Math.random() * 240, token))) return;

  let know = knownNext(i);
  let risk = nextRisk();

  // LISTEN
  if (know === null && risk >= 0.2 && has('listen') && Math.random() < (style === 'reckless' ? 0.55 : 0.92)) {
    use('listen');
    const pop = state.C + 1 === state.P;
    state.listen = { who: i, atC: state.C, pop };
    know = pop ? 'pop' : 'safe';
    audio.listen();
    party.listenFx(null);
    g.setMood('listen', 1.1);
    showBanner(`${p.name} LISTENS TO THE CORK...`);
    updateHud();
    if (!(await wait(700, token))) return;
    g.setMood(pop ? 'nervous' : 'smug', 1.5);
    say(i, pick(pop ? QUIPS[i].listenPop : QUIPS[i].listenSafe), 1.5);
    if (!(await wait(520, token))) return;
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
      const nextT = nextAlive(i, state.dir);
      const nextS = nextAlive(i, -state.dir);
      if (style === 'cunning') kind = nextS === 0 ? 'spin' : 'toast';
      else kind = nextT === 0 ? 'toast' : (Math.random() < 0.5 ? 'toast' : 'spin');
    }
    use(kind);
    g.setMood(kind === 'toast' ? 'toast' : 'smug', 1.3);
    say(i, pick(QUIPS[i].dodge), 1.4);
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
    g.setMood('dare', 1.1);
    party.dareFx(target, i);
    say(i, pick(QUIPS[i].dare), 1.3);
    if (target > 0) party.guests[target].setMood('shocked', 1.2);
    showBanner(`${p.name} DARES ${nameOf(target)}: TWIST 2+!`, 'danger');
    updateHud();
    if (!(await wait(720, token))) return;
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

  g.setMood('twist', 5);
  if (Math.random() < 0.35) say(i, pick(QUIPS[i].twist), 1.1);
  for (let c = 0; c < k; c++) {
    if (!(await wait(c === 0 ? 220 : 370, token))) return;
    if (state.phase !== 'ai_turn') return;
    const popped = doClick(i);
    if (popped) return;
  }
  g.setMood(state.redThisTurn > 0 ? 'smug' : 'idle', 1.0);
  endTwistTurn(i);
}

// ---- END OF MATCH ----
function rankPlayers() {
  return [...state.players].sort((a, b) => (b.lives - a.lives) || (b.score - a.score) || (a.idx === 0 ? -1 : (b.idx === 0 ? 1 : 0)));
}

const ORD = ['1ST', '2ND', '3RD', '4TH'];

async function finishMatch(kind) {
  const token = state.token;
  state.phase = 'end';
  state.camMode = kind === 'lose' ? 'table' : 'celebrate';
  hold.pressed = false;
  hold.charging = false;
  audio.setTension(0);
  if (kind !== 'lose') {
    state.score += 500;
    state.players[0].score = state.score;
  }
  state.scoreVis = state.score;
  const ranking = rankPlayers();
  const youRank = ranking.findIndex((p) => p.idx === 0) + 1;
  const win = kind === 'sweep' || (kind === 'midnight' && youRank === 1);
  let best = 0;
  try { best = Number(localStorage.getItem('popTheCorkScoreBest') || 0); } catch (e) { best = 0; }
  if (state.score > best) {
    best = state.score;
    try { localStorage.setItem('popTheCorkScoreBest', String(best)); } catch (e) { /* ignore */ }
  }
  updateHud();

  if (kind === 'lose') {
    for (let g = 1; g <= 3; g++) party.guests[g].setMood('laugh', 2.5);
    audio.trombone();
    if (!(await wait(1350, token))) return;
  } else {
    showBanner(kind === 'sweep' ? 'LAST DRY GUEST! MIDNIGHT BONUS +500!' : 'MIDNIGHT! +500 SURVIVAL BONUS!', 'gold');
    clockText.textContent = '11:59 PM';
    if (!(await wait(950, token))) return;
    for (const n of ['3', '2', '1']) {
      showCallout(n, 'count');
      audio.countdownBeep(false);
      if (!(await wait(700, token))) return;
    }
    clockText.textContent = '12:00 AM';
    bottleText.textContent = '2027!';
    showCallout('HAPPY NEW YEAR!', 'ny');
    audio.countdownBeep(true);
    audio.auldLangSyne();
    party.celebrate(9);
    state.gold = 0.9;
    for (let g = 1; g <= 3; g++) party.guests[g].setMood('cheer', 7);
    vibrate([40, 60, 40, 60, 120]);
    if (!(await wait(2400, token))) return;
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
      <span class="b">${p.score}<small>PTS</small></span>
    </li>`).join('');
  statBravery.textContent = String(state.score);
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
window.addEventListener('pointerup', releaseHold);
window.addEventListener('pointercancel', releaseHold);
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

// Direct 3D Bottle Hold-to-Twist OR Poke a Guest for a Cheeky Reaction!
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let lastPoke = 0;
canvas.addEventListener('pointerdown', (e) => {
  firstGesture();
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);

  // Tapping/holding directly on the 3D Champagne Bottle twists it!
  if (state.phase === 'player_turn' && raycaster.intersectObject(party.bottleRig, true).length) {
    hold.pressed = true;
    startPlayerTwist();
    return;
  }

  const now = performance.now();
  if (now - lastPoke < 450) return;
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

// ---- LAYOUT & CINEMATIC CAMERA DIRECTOR ----
let postFX = null;
let reduced = false;
const inspectParam = { fox: 1, bear: 2, penguin: 3 }[new URLSearchParams(location.search).get('inspect')] || 0;
const baseTarget = new THREE.Vector3(0, 1.5, -0.42);
const camDir = new THREE.Vector3(0, Math.sin(0.64), Math.cos(0.64));
const basePos = new THREE.Vector3();
const curCamPos = new THREE.Vector3();
const curCamTarget = new THREE.Vector3().copy(baseTarget);
const desiredPos = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();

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
  const dist = Math.max(6.55, 2.04 / (halfTan * camera.aspect) - 0.15);
  camera.setViewOffset(stageW, visH, 0, 0, stageW, stageH);
  camera.updateProjectionMatrix();
  basePos.copy(baseTarget).addScaledVector(camDir, dist);
  if (inspectParam) {
    party.root.updateMatrixWorld(true);
    const hp = party.guestHeadWorld(inspectParam, new THREE.Vector3());
    baseTarget.copy(hp).add(new THREE.Vector3(0, -0.15, 0));
    basePos.copy(hp).add(new THREE.Vector3(0, 0.35, 1.7));
  }
  curCamPos.copy(basePos);
  curCamTarget.copy(baseTarget);
  camera.position.copy(curCamPos);
  camera.lookAt(curCamTarget);

  const w = Math.max(2, Math.floor(stageW * dpr));
  const h = Math.max(2, Math.floor(stageH * dpr));
  if (!postFX) postFX = new PartyPostFX(renderer, w, h);
  else postFX.resize(w, h);
}
window.addEventListener('resize', handleResize);
if (window.ResizeObserver) new ResizeObserver(() => handleResize()).observe(panelEl);
handleResize();

// ---- FX CANVAS (Flying Gold Coins + Foam Splats + Popups) ----
function renderFx(dt) {
  fxCtx.clearRect(0, 0, stageW, stageH);

  // Foam splats on player soak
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

  // Flying golden party coins arcing straight into the Score Pill!
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.t += dt / c.dur;
    if (c.t < 0) continue;
    if (c.t >= 1) {
      state.scoreVis = Math.min(state.score, state.scoreVis + c.pts);
      scoreVal.textContent = String(Math.round(state.scoreVis));
      bumpScorePill();
      audio.coinTick(c.idx);
      coins.splice(i, 1);
      continue;
    }
    const u = c.t;
    const inv = 1 - u;
    const x = inv * inv * c.sx + 2 * inv * u * c.cx + u * u * c.tx;
    const y = inv * inv * c.sy + 2 * inv * u * c.cy + u * u * c.ty;
    const w = Math.max(2.5, Math.abs(Math.cos(c.spin + u * 10)) * 9);
    fxCtx.save();
    fxCtx.translate(x, y);
    fxCtx.fillStyle = '#ffe585';
    fxCtx.strokeStyle = '#996414';
    fxCtx.lineWidth = 2;
    fxCtx.beginPath();
    fxCtx.ellipse(0, 0, w, 9, 0, 0, Math.PI * 2);
    fxCtx.fill();
    fxCtx.stroke();
    fxCtx.fillStyle = '#fff9de';
    fxCtx.beginPath();
    fxCtx.ellipse(-w * 0.25, -2, w * 0.35, 3, 0, 0, Math.PI * 2);
    fxCtx.fill();
    fxCtx.restore();
  }

  // Floating impact popups (crisp dark backdrop stroke & glow so text pops over white fur!)
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life -= dt * 1.05;
    p.y -= dt * 36;
    if (p.life <= 0) { popups.splice(i, 1); continue; }
    fxCtx.save();
    fxCtx.globalAlpha = Math.min(1, p.life * 2.3);
    fxCtx.font = p.big ? '900 18px Georgia, serif' : '800 13.5px Georgia, serif';
    fxCtx.textAlign = 'center';
    fxCtx.lineJoin = 'round';
    fxCtx.lineWidth = p.big ? 6.5 : 4.5;
    fxCtx.strokeStyle = 'rgba(10, 6, 14, 0.96)';
    fxCtx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    fxCtx.shadowBlur = 8;
    fxCtx.strokeText(p.text, p.x, p.y);
    fxCtx.shadowBlur = 0;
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
const guestFocusTmp = new THREE.Vector3();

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

  // Live liquid-gold charge bar while holding twist!
  if (hold.charging && state.phase === 'twisting') {
    const ratio = Math.min(1, Math.max(0, (now - hold.chargeStart) / hold.chargeDur));
    twistFill.style.width = `${Math.round(ratio * 100)}%`;
    party.setCharge(ratio);
  } else if (state.phase !== 'twisting') {
    if (twistFill.style.width !== '0%') twistFill.style.width = '0%';
    party.setCharge(0);
  }

  // Smooth score catch-up when no coins are mid-flight
  if (coins.length === 0 && state.scoreVis < state.score) {
    state.scoreVis = state.score;
    scoreVal.textContent = String(state.score);
  }

  party.corkWorld(lookTmp);
  party.update(simDt, lookTmp, audio);

  // Dynamic Cinematic Camera Choreography (skipped during ?inspect close-up mode)
  if (!inspectParam) {
    desiredPos.copy(basePos);
    desiredTarget.copy(baseTarget);
    if (state.camMode === 'twist_self') {
      const zoom = 0.55 + state.twistClicksLive * 0.16;
      desiredPos.addScaledVector(camDir, -zoom);
      desiredTarget.lerp(lookTmp, 0.25);
    } else if (state.camMode === 'listen') {
      desiredPos.addScaledVector(camDir, -1.15);
      desiredTarget.lerp(lookTmp, 0.45);
    } else if (state.camMode === 'guest_focus' && state.camSeat > 0) {
      party.guestHeadWorld(state.camSeat, guestFocusTmp);
      desiredPos.x += guestFocusTmp.x * 0.24;
      desiredPos.addScaledVector(camDir, -0.35);
      desiredTarget.lerp(guestFocusTmp, 0.18);
    } else if (state.camMode === 'pop') {
      desiredPos.addScaledVector(camDir, -0.62);
      if (state.camSeat > 0) {
        party.guestHeadWorld(state.camSeat, guestFocusTmp);
        desiredTarget.lerp(guestFocusTmp, 0.26);
      } else {
        desiredTarget.lerp(lookTmp, 0.35);
      }
    } else if (state.camMode === 'celebrate') {
      desiredPos.x += Math.sin(now * 0.0009) * 0.45;
      desiredTarget.y += 0.32;
    }

    const camLerp = Math.min(1, dt * (state.camMode === 'pop' ? 9 : 4.8));
    curCamPos.lerp(desiredPos, camLerp);
    curCamTarget.lerp(desiredTarget, camLerp);
  }

  const sh = state.camShake * state.camShake;
  camera.position.set(
    curCamPos.x + Math.sin(now * 0.00045) * 0.06 + (Math.random() - 0.5) * sh * 0.24,
    curCamPos.y + (Math.random() - 0.5) * sh * 0.18,
    curCamPos.z
  );
  camera.lookAt(curCamTarget);

  if (frame % 2 === 0) renderer.shadowMap.needsUpdate = true;
  postFX.render(scene3, camera, { gold: state.gold, foam: state.foam, tension: state.tensionVis * 0.6 }, reduced);
  renderFx(dt);
  updateOverlays(dt);
}

startMatch();
requestAnimationFrame(animate);
