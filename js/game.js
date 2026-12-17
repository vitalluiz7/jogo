'use strict';

/* Aventura Matemática — O Reino Encantado
   Jogo 3D educativo, sem dependências de rede depois do primeiro carregamento. */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const choice = (items) => items[Math.floor(Math.random() * items.length)];
const shuffle = (items) => items.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const LEVELS = [
  {
    name: 'Floresta Encantada', icon: '🌳', operationLabel: 'Adição até 30', badge: 'Guardião da Floresta',
    description: 'Some frutas e flores mágicas.', sky: 0x7dd3fc, fog: 0xbfeaff, ground: 0x22c55e, ground2: 0x16a34a,
    path: 0xfcd34d, accent: 0xec4899, tree: 0x15803d, roof: 0xdb2777, water: 0x38bdf8,
    guide: { name: 'Coruja Sabida', emoji: '🦉', color: 0x92400e, accent: 0xfbbf24 },
    story: 'A Coruja Sabida escondeu cinco cristais entre as árvores. Some com calma e abra o portal!'
  },
  {
    name: 'Rio das Pontes', icon: '🌉', operationLabel: 'Subtração até 50', badge: 'Mestre das Pontes',
    description: 'Atravesse o rio resolvendo subtrações.', sky: 0x93c5fd, fog: 0xdbeafe, ground: 0x4ade80, ground2: 0x22c55e,
    path: 0xfde68a, accent: 0x2563eb, tree: 0x16a34a, roof: 0x2563eb, water: 0x0ea5e9,
    guide: { name: 'Sapo Saltitante', emoji: '🐸', color: 0x22c55e, accent: 0xfde047 },
    story: 'O Sapo Saltitante precisa atravessar as pontes. Subtraia para descobrir quantos passos faltam!'
  },
  {
    name: 'Vila dos Cogumelos', icon: '🍄', operationLabel: 'Adição e subtração até 80', badge: 'Amigo da Vila',
    description: 'Ajude os moradores da vila colorida.', sky: 0xfbcfe8, fog: 0xfce7f3, ground: 0x34d399, ground2: 0x10b981,
    path: 0xfed7aa, accent: 0xf97316, tree: 0x059669, roof: 0xef4444, water: 0x67e8f9,
    guide: { name: 'Fada Lili', emoji: '🧚', color: 0xec4899, accent: 0xfde047 },
    story: 'A Fada Lili perdeu as chaves da vila. Some e subtraia para acender todos os cristais!'
  },
  {
    name: 'Montanha dos Cristais', icon: '💎', operationLabel: 'Multiplicação até 9 × 9', badge: 'Explorador de Cristais',
    description: 'Multiplique para subir a montanha brilhante.', sky: 0xc4b5fd, fog: 0xe9d5ff, ground: 0x60a5fa, ground2: 0x3b82f6,
    path: 0xc7d2fe, accent: 0x7c3aed, tree: 0x0f766e, roof: 0x7c3aed, water: 0x818cf8,
    guide: { name: 'Dragãozinho Nilo', emoji: '🐲', color: 0x14b8a6, accent: 0xfacc15 },
    story: 'O Dragãozinho Nilo guarda a montanha. Use a tabuada e faça os cristais cantarem!'
  },
  {
    name: 'Castelo Real', icon: '🏰', operationLabel: 'Desafio final misto', badge: 'Grande Mestre Real',
    description: 'O grande desafio da Rainha Numerina.', sky: 0xfde68a, fog: 0xfef3c7, ground: 0x4ade80, ground2: 0x22c55e,
    path: 0xfde68a, accent: 0xd97706, tree: 0x15803d, roof: 0x7c3aed, water: 0x38bdf8,
    guide: { name: 'Rainha Numerina', emoji: '👑', color: 0x7c3aed, accent: 0xfbbf24 },
    story: 'A Rainha Numerina espera no Castelo Real. Misture adição, subtração e multiplicação para vencer!'
  }
];

const SAVE_KEY = 'aventura-matematica-reino-encantado-v1';
const defaultSave = () => ({
  unlocked: 1,
  starsByLevel: [0, 0, 0, 0, 0],
  badges: [],
  coins: 0,
  totalStars: 0,
  sound: true,
  lastLevel: 0,
  finished: false
});

function loadSave() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object') return defaultSave();
    const merged = { ...defaultSave(), ...parsed };
    merged.unlocked = clamp(Number(merged.unlocked) || 1, 1, 5);
    merged.starsByLevel = Array.from({ length: 5 }, (_, i) => clamp(Number(merged.starsByLevel?.[i]) || 0, 0, 3));
    merged.badges = Array.isArray(merged.badges) ? merged.badges.filter((b) => typeof b === 'string') : [];
    merged.coins = Math.max(0, Number(merged.coins) || 0);
    merged.totalStars = merged.starsByLevel.reduce((sum, n) => sum + n, 0);
    merged.lastLevel = clamp(Number(merged.lastLevel) || 0, 0, merged.unlocked - 1);
    return merged;
  } catch (_) {
    return defaultSave();
  }
}

let save = loadSave();
function persist() {
  save.totalStars = save.starsByLevel.reduce((sum, n) => sum + n, 0);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* armazenamento indisponível */ }
  updateMenuProgress();
  updateHud();
}

/* ---------------- Áudio sintetizado (música e efeitos, sem arquivos) ---------------- */
const AudioEngine = {
  ctx: null, master: null, musicGain: null, timer: null, step: 0, enabled: save.sound,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.9 : 0;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.startMusic();
  },
  setEnabled(enabled) {
    this.enabled = enabled;
    save.sound = enabled;
    persist();
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(enabled ? 0.9 : 0, this.ctx.currentTime, 0.03);
    $('#sound-button').textContent = enabled ? '🔊' : '🔇';
    $('#sound-button').setAttribute('aria-label', enabled ? 'Desligar som' : 'Ligar som');
  },
  tone(freq, duration = 0.18, type = 'sine', volume = 0.18, delay = 0, destination = null, slideTo = null) {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(destination || this.master);
    osc.start(start); osc.stop(start + duration + 0.03);
  },
  startMusic() {
    if (!this.ctx || this.timer) return;
    const melody = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440, 523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25];
    const bass = [130.81, 196, 146.83, 196, 174.61, 261.63, 196, 164.81];
    const tick = () => {
      if (this.enabled && !document.hidden) {
        const note = melody[this.step % melody.length];
        this.tone(note, 0.42, 'triangle', 0.34, 0, this.musicGain);
        this.tone(note * 2, 0.2, 'sine', 0.07, 0.02, this.musicGain);
        if (this.step % 2 === 0) this.tone(bass[(this.step / 2) % bass.length], 0.72, 'sine', 0.22, 0, this.musicGain);
      }
      this.step += 1;
    };
    tick();
    this.timer = window.setInterval(tick, 430);
  },
  click() { this.tone(660, 0.09, 'triangle', 0.13); this.tone(880, 0.11, 'sine', 0.1, 0.045); },
  coin() { this.tone(988, 0.1, 'square', 0.07); this.tone(1319, 0.18, 'square', 0.07, 0.07); },
  jump() { this.tone(330, 0.22, 'sine', 0.14, 0, null, 660); },
  correct() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.17, i * 0.09)); },
  wrong() { this.tone(220, 0.24, 'sawtooth', 0.055); this.tone(185, 0.3, 'sawtooth', 0.05, 0.13); },
  portal() { [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.55, 'sine', 0.14, i * 0.11)); },
  fanfare() { [523.25, 523.25, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.42, 'triangle', 0.18, i * 0.14)); }
};

/* ---------------- Estado do jogo ---------------- */
const state = {
  mode: 'menu', // menu | playing | question | dialogue | paused | complete
  levelIndex: clamp(save.lastLevel, 0, save.unlocked - 1),
  solved: 0,
  mistakes: 0,
  attemptsOnQuestion: 0,
  levelCoins: 0,
  elapsed: 0,
  activeCrystal: null,
  activeNpc: null,
  nearest: null,
  portalOpen: false,
  completed: false,
  celebrateUntil: 0,
  toastTimer: null
};

const input = { keys: new Set(), joyX: 0, joyY: 0, jumpQueued: false };
const WORLD = { half: 43, start: new THREE.Vector3(0, 0, 34), portal: new THREE.Vector3(0, 0, -34) };

let renderer, scene, camera, clock;
let worldGroup = null;
let player, playerParts = {};
let sunLight, sparklePoints, portalGroup, portalRing, portalLight, chestLid;
let colliders = [], coins = [], crystals = [], npcs = [], animated = [], bursts = [];
let cameraYaw = 0, cameraPitch = 0.42, cameraDistance = 15;
let playerVelocityY = 0, playerGrounded = true, walkCycle = 0, playerHeading = Math.PI;
let draggingCamera = false, lastPointer = { x: 0, y: 0 };
let deferredInstallPrompt = null;

const materialCache = new Map();
function mat(color, options = {}) {
  const key = `${color}|${options.roughness ?? 0.72}|${options.metalness ?? 0}|${options.emissive ?? 0}|${options.emissiveIntensity ?? 0}|${options.transparent ? 1 : 0}|${options.opacity ?? 1}|${options.flatShading ? 1 : 0}`;
  if (!materialCache.has(key)) {
    materialCache.set(key, new THREE.MeshStandardMaterial({
      color, roughness: options.roughness ?? 0.72, metalness: options.metalness ?? 0,
      emissive: options.emissive ?? 0x000000, emissiveIntensity: options.emissiveIntensity ?? 0,
      transparent: !!options.transparent, opacity: options.opacity ?? 1,
      flatShading: !!options.flatShading, side: options.doubleSide ? THREE.DoubleSide : THREE.FrontSide
    }));
  }
  return materialCache.get(key);
}
function mesh(geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  item.castShadow = shadow;
  item.receiveShadow = true;
  return item;
}
function box(w, h, d, color, x, y, z, options) { return mesh(new THREE.BoxGeometry(w, h, d), mat(color, options), x, y, z); }
function sphere(r, color, x, y, z, options) { return mesh(new THREE.SphereGeometry(r, 16, 11), mat(color, options), x, y, z); }
function cylinder(rt, rb, h, color, x, y, z, segments = 16, options) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, segments), mat(color, options), x, y, z);
}
function cone(r, h, color, x, y, z, segments = 16, options) {
  return mesh(new THREE.ConeGeometry(r, h, segments), mat(color, options), x, y, z);
}
function addCollider(x, z, radius) { colliders.push({ x, z, radius }); }
function seededRandom(seed) {
  let value = seed >>> 0;
  return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
}

/* ---------------- Construção do mundo 3D ---------------- */
function makeTree(level, x, z, scale = 1, pine = false) {
  const group = new THREE.Group();
  group.position.set(x, 0, z); group.scale.setScalar(scale);
  group.add(cylinder(0.28, 0.45, 2.4, 0x8b5a2b, 0, 1.2, 0, 12));
  if (pine) {
    group.add(cone(1.65, 3.4, level.tree, 0, 3.4, 0, 18));
    group.add(cone(1.25, 2.7, level.tree, 0, 5, 0, 18));
    group.add(cone(0.82, 2, level.tree, 0, 6.45, 0, 18));
  } else {
    const greens = [level.tree, 0x16a34a, 0x22c55e, 0x15803d];
    [[0, 3.7, 0, 1.75], [-1.05, 3.05, 0.25, 1.2], [1.05, 3.1, -0.2, 1.25], [0.15, 4.65, 0.35, 1.15]].forEach((p, i) => {
      group.add(sphere(p[3], greens[i % greens.length], p[0], p[1], p[2], { roughness: 0.9 }));
    });
    for (let i = 0; i < 4; i++) {
      const a = rand(0, Math.PI * 2);
      group.add(sphere(0.14, choice([0xef4444, 0xfbbf24, 0xec4899]), Math.cos(a) * rand(0.8, 1.55), rand(2.7, 4.7), Math.sin(a) * rand(0.8, 1.55)));
    }
  }
  addCollider(x, z, 0.72 * scale);
  return group;
}

function makeFlower(x, z, color) {
  const group = new THREE.Group(); group.position.set(x, 0, z);
  group.add(cylinder(0.035, 0.05, 0.55, 0x15803d, 0, 0.27, 0, 7));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = sphere(0.14, color, Math.cos(a) * 0.17, 0.58, Math.sin(a) * 0.17);
    petal.scale.y = 0.55; group.add(petal);
  }
  group.add(sphere(0.13, 0xfde047, 0, 0.62, 0));
  return group;
}

function makeMushroom(x, z, scale = 1, capColor = 0xef4444) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(scale);
  group.add(cylinder(0.34, 0.48, 1, 0xfff7ed, 0, 0.5, 0, 16));
  const cap = sphere(0.95, capColor, 0, 1.08, 0); cap.scale.y = 0.55; group.add(cap);
  [[-0.42, 1.38, 0.25], [0.35, 1.45, -0.2], [0.05, 1.55, 0.45]].forEach((p) => {
    const dot = sphere(0.14, 0xffffff, p[0], p[1], p[2]); dot.scale.y = 0.35; group.add(dot);
  });
  if (scale > 1.5) addCollider(x, z, 0.85 * scale);
  return group;
}

function makeHouse(level, x, z, rotation = 0, scale = 1) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = rotation; group.scale.setScalar(scale);
  group.add(box(4.4, 3.2, 3.8, 0xfff7ed, 0, 1.6, 0));
  const roof = cone(3.65, 2.35, level.roof, 0, 4.35, 0, 4); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.86; group.add(roof);
  group.add(box(0.95, 1.75, 0.16, 0x92400e, 0, 0.9, 1.96));
  group.add(sphere(0.09, 0xfbbf24, 0.3, 0.92, 2.08, { metalness: 0.7, roughness: 0.25 }));
  [-1.35, 1.35].forEach((wx) => {
    group.add(box(0.9, 0.9, 0.14, 0xbae6fd, wx, 1.95, 1.96, { emissive: 0x38bdf8, emissiveIntensity: 0.22 }));
    group.add(box(1.05, 0.14, 0.2, 0xffffff, wx, 1.42, 2.02));
    group.add(sphere(0.15, 0xec4899, wx - 0.28, 1.58, 2.1)); group.add(sphere(0.15, 0xfbbf24, wx + 0.28, 1.58, 2.1));
  });
  group.add(cylinder(0.32, 0.38, 1.25, 0xb45309, 1.35, 4.35, -0.55, 12));
  addCollider(x, z, 2.75 * scale);
  return group;
}

function makeCastle(level, x, z, scale = 1) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(scale);
  const stone = 0xf5f3ff, stoneDark = 0xddd6fe;
  group.add(box(11, 7.5, 4.5, stone, 0, 3.75, 0));
  [-5.2, 5.2].forEach((tx) => {
    group.add(cylinder(1.75, 2, 10.5, stoneDark, tx, 5.25, 0, 24));
    group.add(cone(2.35, 3.6, level.roof, tx, 12.25, 0, 24));
    group.add(cylinder(0.05, 0.05, 2.1, 0x92400e, tx, 15, 0, 8));
    const flag = box(1.25, 0.72, 0.06, level.accent, tx + 0.66, 15.55, 0); group.add(flag);
    animated.push({ object: flag, type: 'flag', phase: rand(0, 6) });
  });
  group.add(cylinder(2.15, 2.45, 12, stone, 0, 6, -0.4, 24));
  group.add(cone(2.9, 4.3, level.roof, 0, 14.1, -0.4, 24));
  group.add(sphere(0.42, 0xfbbf24, 0, 16.45, -0.4, { emissive: 0xf59e0b, emissiveIntensity: 0.65, metalness: 0.55 }));
  for (let i = -4; i <= 4; i++) group.add(box(0.75, 1, 0.75, stoneDark, i * 1.18, 7.95, 2.05));
  const door = box(2.5, 3.8, 0.24, 0x6d28d9, 0, 1.9, 2.34); group.add(door);
  const arch = cylinder(1.25, 1.25, 0.26, 0x6d28d9, 0, 3.8, 2.34, 24); arch.rotation.x = Math.PI / 2; group.add(arch);
  [-3.4, 3.4].forEach((wx) => {
    group.add(box(1, 1.7, 0.16, 0xfde68a, wx, 4.8, 2.34, { emissive: 0xf59e0b, emissiveIntensity: 0.55 }));
    group.add(box(0.12, 1.7, 0.2, 0xffffff, wx, 4.8, 2.42));
  });
  group.add(box(1.15, 1.9, 0.16, 0xfde68a, 0, 8.6, 1.82, { emissive: 0xf59e0b, emissiveIntensity: 0.65 }));
  addCollider(x, z, 6.4 * scale);
  return group;
}

function makeBridge(level, z) {
  const group = new THREE.Group(); group.position.set(0, 0, z);
  const river = box(92, 0.12, 8.5, level.water, 0, 0.06, 0, { roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.88 });
  river.receiveShadow = true; group.add(river);
  for (let x = -42; x <= 42; x += 4) {
    const foam = box(rand(1.4, 3), 0.035, 0.18, 0xffffff, x + rand(-1, 1), 0.15, rand(-3.3, 3.3), { transparent: true, opacity: 0.55 });
    foam.rotation.y = rand(-0.18, 0.18); group.add(foam);
    animated.push({ object: foam, type: 'foam', phase: rand(0, 6), baseX: foam.position.x });
  }
  for (let i = -5; i <= 5; i++) {
    const plank = box(4.8, 0.32, 0.92, i % 2 ? 0xb45309 : 0xd97706, 0, 0.42 + Math.cos(i / 5 * Math.PI / 2) * 0.42, i * 0.86);
    plank.rotation.x = -i * 0.035; group.add(plank);
  }
  [-2.45, 2.45].forEach((x) => {
    for (let i = -5; i <= 5; i += 2) group.add(cylinder(0.12, 0.15, 1.25, 0x92400e, x, 1.05 + Math.cos(i / 5 * Math.PI / 2) * 0.42, i * 0.86, 10));
    const rail = cylinder(0.11, 0.11, 9.4, 0xb45309, x, 1.72, 0, 10); rail.rotation.x = Math.PI / 2; group.add(rail);
  });
  return group;
}

function makePortal(level) {
  portalGroup = new THREE.Group();
  portalGroup.position.copy(WORLD.portal);
  [-2.15, 2.15].forEach((x) => {
    portalGroup.add(cylinder(0.48, 0.68, 5.4, 0xede9fe, x, 2.7, 0, 18));
    portalGroup.add(sphere(0.68, 0xfbbf24, x, 5.65, 0, { emissive: 0xf59e0b, emissiveIntensity: 0.5, metalness: 0.45 }));
    addCollider(WORLD.portal.x + x, WORLD.portal.z, 0.78);
  });
  portalRing = mesh(new THREE.TorusGeometry(2.25, 0.24, 18, 64), mat(0x8b5cf6, { emissive: 0x7c3aed, emissiveIntensity: 0.75, roughness: 0.25 }), 0, 2.75, 0);
  portalGroup.add(portalRing);
  const disc = mesh(new THREE.CircleGeometry(2.02, 48), new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.34, side: THREE.DoubleSide }), 0, 2.75, -0.03, false);
  portalGroup.add(disc);
  portalGroup.userData.disc = disc;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const star = mesh(new THREE.OctahedronGeometry(0.2), mat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 1.2 }), Math.cos(a) * 2.55, 2.75 + Math.sin(a) * 2.55, 0.15);
    portalGroup.add(star);
    animated.push({ object: star, type: 'portalStar', phase: i * 0.65, angle: a });
  }
  portalLight = new THREE.PointLight(level.accent, 1.25, 18, 1.8);
  portalLight.position.set(0, 3, 1.5); portalGroup.add(portalLight);
  return portalGroup;
}

function makeTreasureChest(x, z) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = -0.45;
  group.add(box(1.7, 0.95, 1.15, 0x92400e, 0, 0.48, 0));
  chestLid = new THREE.Group(); chestLid.position.set(0, 0.96, -0.56);
  const lid = cylinder(0.58, 0.58, 1.7, 0xb45309, 0, 0, 0.56, 20); lid.rotation.z = Math.PI / 2; lid.scale.z = 0.72; chestLid.add(lid);
  group.add(chestLid);
  [-0.55, 0.55].forEach((bx) => group.add(box(0.18, 1.05, 1.2, 0xfbbf24, bx, 0.55, 0, { metalness: 0.65, roughness: 0.28 })));
  group.add(box(0.42, 0.52, 0.14, 0xfde047, 0, 0.78, 0.62, { metalness: 0.75, roughness: 0.22, emissive: 0xf59e0b, emissiveIntensity: 0.25 }));
  for (let i = 0; i < 9; i++) group.add(sphere(0.16, choice([0xfbbf24, 0xec4899, 0x38bdf8, 0xa78bfa]), rand(-0.62, 0.62), 1.02, rand(-0.35, 0.35), { emissive: 0xf59e0b, emissiveIntensity: 0.28 }));
  addCollider(x, z, 1.05);
  return group;
}

function makeCrystal(level, position, index) {
  const group = new THREE.Group(); group.position.copy(position);
  const colors = [0x38bdf8, 0xec4899, 0xa78bfa, 0x34d399, 0xfbbf24];
  group.add(cylinder(0.82, 1.05, 0.55, 0xe7e5e4, 0, 0.28, 0, 8));
  group.add(cylinder(0.58, 0.78, 0.42, 0xc4b5fd, 0, 0.72, 0, 8));
  const crystal = mesh(new THREE.OctahedronGeometry(0.82), mat(colors[index % colors.length], {
    emissive: colors[index % colors.length], emissiveIntensity: 0.82, roughness: 0.16, metalness: 0.08, flatShading: true, transparent: true, opacity: 0.94
  }), 0, 1.78, 0);
  crystal.scale.y = 1.55; group.add(crystal);
  const ring = mesh(new THREE.TorusGeometry(1.18, 0.055, 10, 48), mat(0xffffff, { emissive: colors[index % colors.length], emissiveIntensity: 1.1 }), 0, 0.16, 0, false);
  ring.rotation.x = Math.PI / 2; group.add(ring);
  const light = new THREE.PointLight(colors[index % colors.length], 0.85, 8, 2);
  light.position.set(0, 2, 0); group.add(light);
  const item = { group, crystal, ring, light, position: position.clone(), solved: false, index, baseY: 1.78 };
  crystals.push(item);
  animated.push({ object: crystal, type: 'crystal', item, phase: index * 1.3 });
  addCollider(position.x, position.z, 0.95);
  return group;
}

function makeCoin(x, z) {
  const group = new THREE.Group(); group.position.set(x, 0.85, z);
  const coin = cylinder(0.42, 0.42, 0.11, 0xfbbf24, 0, 0, 0, 28, { metalness: 0.78, roughness: 0.2, emissive: 0xf59e0b, emissiveIntensity: 0.32 });
  coin.rotation.x = Math.PI / 2; group.add(coin);
  const inner = cylinder(0.27, 0.27, 0.13, 0xfde047, 0, 0, 0, 24, { metalness: 0.7, roughness: 0.24 });
  inner.rotation.x = Math.PI / 2; group.add(inner);
  const item = { group, position: new THREE.Vector3(x, 0.85, z), collected: false, phase: rand(0, 6) };
  coins.push(item);
  animated.push({ object: group, type: 'coin', item, phase: item.phase });
  return group;
}

function makeLimb(color, length = 0.78, radius = 0.16) {
  const pivot = new THREE.Group();
  const limb = cylinder(radius * 0.82, radius, length, color, 0, -length / 2, 0, 14);
  pivot.add(limb);
  return pivot;
}

function makePlayer() {
  const group = new THREE.Group();
  const skin = 0xffc79a, shirt = 0x2563eb, pants = 0x7c3aed, hair = 0x5b3418;
  const body = sphere(0.58, shirt, 0, 1.18, 0); body.scale.set(0.92, 1.12, 0.78); group.add(body);
  group.add(cylinder(0.43, 0.52, 0.34, pants, 0, 0.72, 0, 20));
  const belt = mesh(new THREE.TorusGeometry(0.47, 0.075, 10, 28), mat(0xfbbf24, { metalness: 0.55, roughness: 0.3 }), 0, 0.88, 0);
  belt.rotation.x = Math.PI / 2; belt.scale.z = 0.82; group.add(belt);
  const head = sphere(0.55, skin, 0, 2.02, 0); head.scale.set(0.95, 1.02, 0.92); group.add(head);
  const hairCap = sphere(0.58, hair, 0, 2.24, -0.08); hairCap.scale.set(1, 0.72, 0.96); group.add(hairCap);
  group.add(sphere(0.3, hair, -0.38, 2.18, 0.25)); group.add(sphere(0.34, hair, 0.28, 2.3, 0.28));
  [-0.2, 0.2].forEach((x) => {
    group.add(sphere(0.105, 0xffffff, x, 2.06, 0.49));
    group.add(sphere(0.055, 0x1e293b, x, 2.07, 0.58));
    const cheek = sphere(0.11, 0xfb7185, x * 1.85, 1.88, 0.47); cheek.scale.z = 0.35; group.add(cheek);
  });
  group.add(sphere(0.075, 0xf59e0b, 0, 1.94, 0.55));
  const smile = mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 24, Math.PI), mat(0x9a3412), 0, 1.83, 0.52);
  smile.rotation.z = Math.PI; group.add(smile);
  const scarf = mesh(new THREE.TorusGeometry(0.42, 0.13, 12, 28), mat(0xec4899), 0, 1.58, 0);
  scarf.rotation.x = Math.PI / 2; group.add(scarf);
  const scarfTail = box(0.28, 0.72, 0.08, 0xec4899, 0.34, 1.22, -0.48); scarfTail.rotation.x = 0.18; group.add(scarfTail);

  const leftArm = makeLimb(shirt, 0.78, 0.17); leftArm.position.set(-0.58, 1.42, 0); group.add(leftArm);
  const rightArm = makeLimb(shirt, 0.78, 0.17); rightArm.position.set(0.58, 1.42, 0); group.add(rightArm);
  leftArm.add(sphere(0.17, skin, 0, -0.82, 0)); rightArm.add(sphere(0.17, skin, 0, -0.82, 0));
  const wand = new THREE.Group(); wand.position.set(0, -0.86, 0.05); wand.rotation.z = -0.45;
  wand.add(cylinder(0.035, 0.045, 0.78, 0x92400e, 0, 0.3, 0, 8));
  const wandStar = mesh(new THREE.OctahedronGeometry(0.19), mat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 1.25 }), 0, 0.78, 0);
  wand.add(wandStar); rightArm.add(wand);

  const leftLeg = makeLimb(pants, 0.68, 0.19); leftLeg.position.set(-0.25, 0.72, 0); group.add(leftLeg);
  const rightLeg = makeLimb(pants, 0.68, 0.19); rightLeg.position.set(0.25, 0.72, 0); group.add(rightLeg);
  [leftLeg, rightLeg].forEach((leg) => {
    const shoe = sphere(0.23, 0xef4444, 0, -0.72, 0.12); shoe.scale.set(0.9, 0.55, 1.35); leg.add(shoe);
  });
  const backpack = box(0.72, 0.88, 0.34, 0xf97316, 0, 1.22, -0.52); backpack.geometry = new THREE.BoxGeometry(0.72, 0.88, 0.34, 2, 2, 2); group.add(backpack);
  group.add(box(0.48, 0.42, 0.08, 0xfbbf24, 0, 1.18, -0.72));
  const shadowBlob = mesh(new THREE.CircleGeometry(0.62, 28), new THREE.MeshBasicMaterial({ color: 0x14532d, transparent: true, opacity: 0.24 }), 0, 0.025, 0, false);
  shadowBlob.rotation.x = -Math.PI / 2; group.add(shadowBlob);
  playerParts = { leftArm, rightArm, leftLeg, rightLeg, head, body, scarfTail, wandStar };
  group.traverse((obj) => { if (obj.isMesh) obj.castShadow = true; });
  shadowBlob.castShadow = false;
  return group;
}

function makeNpc(level, x, z, isGuide = true, variant = 0) {
  const guide = level.guide;
  const colors = isGuide ? [guide.color, guide.accent] : [[0x38bdf8, 0xfde047], [0xf472b6, 0xa78bfa], [0x34d399, 0xf97316]][variant % 3];
  const group = new THREE.Group(); group.position.set(x, 0, z);
  const body = sphere(0.55, colors[0], 0, 1.05, 0); body.scale.set(0.9, 1.15, 0.8); group.add(body);
  group.add(sphere(0.5, 0xffd7b3, 0, 1.92, 0));
  const hat = cone(0.62, 1.15, colors[1], 0, 2.62, 0, 24); hat.rotation.z = isGuide ? 0.08 : -0.12; group.add(hat);
  group.add(sphere(0.16, 0xffffff, 0.1, 3.22, 0));
  [-0.18, 0.18].forEach((ex) => {
    group.add(sphere(0.09, 0xffffff, ex, 1.98, 0.44));
    group.add(sphere(0.045, 0x1e293b, ex, 1.99, 0.52));
  });
  const smile = mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 24, Math.PI), mat(0x9a3412), 0, 1.78, 0.46);
  smile.rotation.z = Math.PI; group.add(smile);
  const leftArm = makeLimb(colors[0], 0.7, 0.15); leftArm.position.set(-0.52, 1.32, 0); leftArm.rotation.z = 0.35; group.add(leftArm);
  const rightArm = makeLimb(colors[0], 0.7, 0.15); rightArm.position.set(0.52, 1.32, 0); rightArm.rotation.z = -2.35; group.add(rightArm);
  leftArm.add(sphere(0.15, 0xffd7b3, 0, -0.74, 0)); rightArm.add(sphere(0.15, 0xffd7b3, 0, -0.74, 0));
  [-0.22, 0.22].forEach((lx) => {
    const shoe = sphere(0.21, colors[1], lx, 0.16, 0.1); shoe.scale.set(0.9, 0.55, 1.3); group.add(shoe);
  });
  const bubble = sphere(0.34, 0xffffff, 0.72, 2.72, 0, { transparent: true, opacity: 0.94 });
  bubble.scale.set(1, 0.78, 0.35); group.add(bubble);
  group.add(sphere(0.09, level.accent, 0.72, 2.72, 0.14, { emissive: level.accent, emissiveIntensity: 0.5 }));
  const names = isGuide ? [guide.name] : ['Pipo, o esquilo', 'Mia, a fadinha', 'Téo, o sapinho'];
  const emojis = isGuide ? [guide.emoji] : ['🐿️', '🧚', '🐸'];
  const tips = [
    'Conte nos dedos se precisar. Errar faz parte da aventura!',
    'Procure moedas pelo caminho: elas aumentam seu tesouro.',
    'Na multiplicação, pense em grupos iguais. Por exemplo, 3 × 4 são 3 grupos de 4.',
    'Na subtração, imagine tirar objetos de uma caixa e contar o que sobrou.',
    'Quando os cinco cristais brilharem dourados, corra para o portal!'
  ];
  const npc = {
    group, rightArm, leftArm, position: new THREE.Vector3(x, 0, z),
    name: names[0], emoji: emojis[0], isGuide,
    text: isGuide ? level.story : tips[(state.levelIndex + variant) % tips.length],
    phase: rand(0, 6)
  };
  npcs.push(npc);
  animated.push({ object: group, type: 'npc', npc, phase: npc.phase });
  addCollider(x, z, 0.72);
  return group;
}

function makeCloud(x, y, z, scale = 1) {
  const group = new THREE.Group(); group.position.set(x, y, z); group.scale.setScalar(scale);
  const cloudMat = mat(0xffffff, { roughness: 1, transparent: true, opacity: 0.92 });
  [[0, 0, 0, 1.5], [-1.35, -0.18, 0.1, 1.05], [1.35, -0.15, -0.05, 1.15], [0.45, 0.55, 0.2, 1.05]].forEach((p) => {
    const puff = mesh(new THREE.SphereGeometry(p[3], 20, 14), cloudMat, p[0], p[1], p[2], false);
    puff.scale.y = 0.58; group.add(puff);
  });
  animated.push({ object: group, type: 'cloud', phase: rand(0, 6), speed: rand(0.12, 0.32) });
  return group;
}

function makeMountain(x, z, scale, color) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(scale);
  group.add(cone(7, 13, color, 0, 6.5, 0, 7, { flatShading: true, roughness: 0.95 }));
  group.add(cone(2.5, 4.2, 0xffffff, 0, 11.4, 0, 7, { flatShading: true }));
  return group;
}

function disposeWorld() {
  if (!worldGroup) return;
  worldGroup.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material && !materialCache.has([...materialCache.entries()].find(([, v]) => v === obj.material)?.[0])) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose()); else obj.material.dispose();
    }
  });
  scene.remove(worldGroup);
  worldGroup = null;
}

function buildWorld(levelIndex) {
  disposeWorld();
  colliders = []; coins = []; crystals = []; npcs = []; animated = []; bursts = [];
  const level = LEVELS[levelIndex];
  const random = seededRandom(12345 + levelIndex * 9876);
  const rr = (min, max) => min + random() * (max - min);
  const pick = (arr) => arr[Math.floor(random() * arr.length)];

  scene.background = new THREE.Color(level.sky);
  scene.fog = new THREE.Fog(level.fog, 72, 145);
  worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const ground = mesh(new THREE.CircleGeometry(58, 72), mat(level.ground, { roughness: 0.96 }), 0, -0.04, 0, false);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; worldGroup.add(ground);
  const meadow = mesh(new THREE.CircleGeometry(45, 72), mat(level.ground2, { roughness: 0.96 }), 0, -0.015, 0, false);
  meadow.rotation.x = -Math.PI / 2; meadow.receiveShadow = true; worldGroup.add(meadow);

  // Caminho sinuoso de pedras douradas do início ao portal.
  for (let z = 38; z >= -38; z -= 2.05) {
    const x = Math.sin(z * 0.11 + levelIndex) * 3.2;
    const stone = cylinder(rr(1.35, 1.8), rr(1.5, 1.95), 0.13, level.path, x, 0.045, z, 9, { roughness: 0.92 });
    stone.scale.z = 0.72; stone.rotation.y = rr(0, Math.PI); worldGroup.add(stone);
  }

  // Rio e ponte em todas as fases, com destaque especial na fase 2.
  const bridgeZ = levelIndex === 1 ? 2 : 8;
  worldGroup.add(makeBridge(level, bridgeZ));
  // O rio é um obstáculo: a travessia segura acontece pela ponte central.
  for (let x = -42; x <= 42; x += 2) {
    if (Math.abs(x) > 3.4) addCollider(x, bridgeZ, 1.28);
  }

  // Castelo ao fundo e portal à frente dele.
  const castleScale = levelIndex === 4 ? 1.28 : 0.92 + levelIndex * 0.06;
  worldGroup.add(makeCastle(level, 0, -48, castleScale));
  worldGroup.add(makePortal(level));
  worldGroup.add(makeTreasureChest(5.4, -31.5));

  // Casas e construções laterais.
  const houseSpots = [[-17, 25, 0.45], [18, 21, -0.5], [-21, -5, 0.75], [21, -12, -0.72], [-16, -25, 0.35], [17, -27, -0.35]];
  houseSpots.forEach((spot, i) => {
    if (levelIndex === 2 || i % 2 === 0 || i < 4) worldGroup.add(makeHouse(level, spot[0], spot[1], spot[2], rr(0.88, 1.12)));
  });

  // Cristais dos cinco desafios, espalhados para incentivar exploração.
  const crystalSpots = [
    new THREE.Vector3(-11, 0, 24), new THREE.Vector3(12, 0, 15), new THREE.Vector3(-14, 0, -2),
    new THREE.Vector3(13, 0, -17), new THREE.Vector3(-7, 0, -28)
  ];
  crystalSpots.forEach((pos, i) => worldGroup.add(makeCrystal(level, pos, i)));

  // Personagens-guia e moradores.
  worldGroup.add(makeNpc(level, 4.2, 29.5, true));
  worldGroup.add(makeNpc(level, -15.5, 12, false, 0));
  worldGroup.add(makeNpc(level, 16, -5, false, 1));
  worldGroup.add(makeNpc(level, -11, -20, false, 2));

  // Moedas em trilhas e cantinhos recompensadores.
  const coinSpots = [];
  for (let z = 30; z >= -30; z -= 5) coinSpots.push([Math.sin(z * 0.11 + levelIndex) * 3.2 + rr(-1.2, 1.2), z + rr(-1, 1)]);
  [[-18, 31], [19, 29], [-24, 16], [24, 5], [-25, -14], [25, -22], [-19, -33], [10, -32], [0, 2], [-8, 18], [8, -9]].forEach((p) => coinSpots.push(p));
  coinSpots.forEach((p) => worldGroup.add(makeCoin(p[0], p[1])));

  // Floresta, cogumelos, flores, pedras e cercas.
  const clearOfPath = (x, z) => Math.abs(x - Math.sin(z * 0.11 + levelIndex) * 3.2) > 5.2 &&
    crystalSpots.every((p) => Math.hypot(x - p.x, z - p.z) > 4) && Math.hypot(x, z + 34) > 7 && Math.hypot(x, z - 34) > 6;
  let placedTrees = 0;
  for (let i = 0; i < 260 && placedTrees < 46; i++) {
    const angle = rr(0, Math.PI * 2), radius = rr(13, 43);
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius * 0.94;
    if (!clearOfPath(x, z)) continue;
    if (houseSpots.some((s) => Math.hypot(x - s[0], z - s[1]) < 6)) continue;
    worldGroup.add(makeTree(level, x, z, rr(0.78, 1.38), random() > 0.58));
    placedTrees++;
  }
  for (let i = 0; i < 42; i++) {
    const x = rr(-41, 41), z = rr(-39, 39);
    if (Math.abs(z - (levelIndex === 1 ? 2 : 8)) < 5) continue;
    worldGroup.add(makeFlower(x, z, pick([0xec4899, 0xfbbf24, 0xa78bfa, 0xffffff, 0xfb7185])));
  }
  for (let i = 0; i < 34; i++) {
    const x = rr(-40, 40), z = rr(-38, 38);
    if (!clearOfPath(x, z)) continue;
    const grass = cone(0.28, rr(0.55, 1), pick([0x16a34a, 0x22c55e, 0x4ade80]), x, 0.32, z, 7);
    grass.rotation.z = rr(-0.18, 0.18); worldGroup.add(grass);
  }
  for (let i = 0; i < (levelIndex === 2 ? 34 : 16); i++) {
    const x = rr(-39, 39), z = rr(-37, 37);
    if (!clearOfPath(x, z)) continue;
    worldGroup.add(makeMushroom(x, z, rr(0.55, levelIndex === 2 ? 1.9 : 1.15), pick([0xef4444, 0xa855f7, 0x38bdf8, 0xf97316])));
  }
  for (let i = 0; i < 30; i++) {
    const x = rr(-42, 42), z = rr(-40, 40);
    if (!clearOfPath(x, z)) continue;
    const rock = mesh(new THREE.DodecahedronGeometry(rr(0.45, 1.25), 0), mat(pick([0x9ca3af, 0xcbd5e1, 0xa8a29e]), { flatShading: true, roughness: 0.95 }), x, rr(0.25, 0.6), z);
    rock.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3)); rock.scale.y = 0.72; worldGroup.add(rock);
    if (rock.geometry.parameters.radius > 0.9) addCollider(x, z, 0.95);
  }
  // Arco-íris e montanhas cinematográficas ao fundo.
  if (levelIndex >= 2) {
    [0xef4444, 0xf97316, 0xfde047, 0x22c55e, 0x38bdf8, 0xa855f7].forEach((color, i) => {
      const arc = mesh(new THREE.TorusGeometry(34 - i * 1.05, 0.42, 10, 72, Math.PI), mat(color, { transparent: true, opacity: 0.62, emissive: color, emissiveIntensity: 0.22 }), 0, 2, -58, false);
      worldGroup.add(arc);
    });
  }
  [[-48, -48, 1.15], [-31, -58, 1.45], [34, -57, 1.35], [52, -43, 1.05], [-55, -18, 0.95], [56, -14, 0.9]].forEach((m) => {
    worldGroup.add(makeMountain(m[0], m[1], m[2], levelIndex === 3 ? 0x7c6aae : 0x64748b));
  });
  for (let i = 0; i < 11; i++) worldGroup.add(makeCloud(rr(-58, 58), rr(19, 30), rr(-62, 28), rr(0.8, 1.7)));

  // Sol, brilhos mágicos e partículas flutuantes.
  const sunBall = sphere(3.2, 0xfde047, -38, 34, -62, { emissive: 0xfacc15, emissiveIntensity: 1.5 });
  sunBall.castShadow = false; worldGroup.add(sunBall);
  const sparkleCount = 260;
  const positions = new Float32Array(sparkleCount * 3);
  for (let i = 0; i < sparkleCount; i++) {
    positions[i * 3] = rr(-43, 43); positions[i * 3 + 1] = rr(0.5, 9); positions[i * 3 + 2] = rr(-42, 42);
  }
  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  sparklePoints = new THREE.Points(sparkleGeo, new THREE.PointsMaterial({ color: 0xfff7ae, size: 0.16, transparent: true, opacity: 0.82, depthWrite: false }));
  worldGroup.add(sparklePoints);

  // Cercas de limite do reino.
  for (let i = -10; i <= 10; i++) {
    if (Math.abs(i) < 2) continue;
    [-42, 42].forEach((z) => {
      worldGroup.add(box(0.22, 1.15, 0.22, 0xffffff, i * 4.1, 0.58, z));
      worldGroup.add(sphere(0.17, level.accent, i * 4.1, 1.24, z));
    });
  }
}

/* ---------------- Desafios matemáticos ---------------- */
function makeQuestion(levelIndex) {
  let a, b, answer, symbol, story, hint;
  const stories = {
    add: [
      () => `Você encontrou ${a} maçãs douradas e depois mais ${b}. Quantas maçãs você tem agora?`,
      () => `A fada colocou ${a} estrelas numa cesta e ganhou outras ${b}. Quantas estrelas há na cesta?`,
      () => `No jardim havia ${a} flores abertas e nasceram mais ${b}. Quantas flores estão abertas?`
    ],
    sub: [
      () => `Havia ${a} moedas no baú e você usou ${b} para abrir uma ponte. Quantas moedas sobraram?`,
      () => `Um dragãozinho tinha ${a} balões e ${b} voaram para o céu. Quantos balões ficaram?`,
      () => `A vila preparou ${a} bolinhos e os viajantes comeram ${b}. Quantos bolinhos restaram?`
    ],
    mul: [
      () => `Há ${a} caixas mágicas com ${b} cristais em cada uma. Quantos cristais existem no total?`,
      () => `Cada uma das ${a} fadas carrega ${b} varinhas brilhantes. Quantas varinhas são ao todo?`,
      () => `O castelo tem ${a} torres e cada torre tem ${b} janelas acesas. Quantas janelas estão acesas?`
    ]
  };
  const operation = levelIndex === 0 ? 'add'
    : levelIndex === 1 ? 'sub'
    : levelIndex === 2 ? choice(['add', 'sub'])
    : levelIndex === 3 ? 'mul'
    : choice(['add', 'sub', 'mul']);

  if (operation === 'add') {
    if (levelIndex === 0) { a = randInt(3, 18); b = randInt(2, 12); }
    else if (levelIndex === 2) { a = randInt(14, 49); b = randInt(9, 31); }
    else { a = randInt(24, 68); b = randInt(15, 47); }
    answer = a + b; symbol = '+';
    hint = `Dica: comece no ${a} e conte mais ${b} passinhos: ${a + 1}, ${a + 2}… até chegar à resposta.`;
  } else if (operation === 'sub') {
    if (levelIndex === 1) { a = randInt(12, 50); b = randInt(3, a - 2); }
    else if (levelIndex === 2) { a = randInt(25, 80); b = randInt(8, a - 5); }
    else { a = randInt(42, 99); b = randInt(14, a - 8); }
    answer = a - b; symbol = '−';
    hint = `Dica: imagine tirar ${b} objetos de ${a}. Você também pode contar de ${b} até ${a}.`;
  } else {
    if (levelIndex === 3) { a = randInt(2, 9); b = randInt(2, 9); }
    else { a = randInt(3, 12); b = randInt(3, 9); }
    answer = a * b; symbol = '×';
    hint = `Dica: ${a} × ${b} significa somar ${b} por ${a} vezes: ${Array.from({ length: Math.min(a, 6) }, () => b).join(' + ')}${a > 6 ? ' + …' : ''}.`;
  }
  story = choice(stories[operation])();
  const wrongs = new Set();
  const offsets = shuffle([1, -1, 2, -2, 10, -10, 3, -3, 5, -5, a, -b]);
  for (const offset of offsets) {
    const candidate = answer + offset;
    if (candidate >= 0 && candidate !== answer) wrongs.add(candidate);
    if (wrongs.size >= 3) break;
  }
  while (wrongs.size < 3) wrongs.add(answer + wrongs.size + 4);
  return { a, b, answer, symbol, story, hint, options: shuffle([answer, ...wrongs]) };
}

/* ---------------- Interface ---------------- */
function show(id) { $(`#${id}`).classList.remove('hidden'); }
function hide(id) { $(`#${id}`).classList.add('hidden'); }
function hideAllPanels() {
  ['main-menu', 'levels-panel', 'how-panel', 'pause-panel', 'question-panel', 'dialogue-panel', 'complete-panel', 'victory-panel'].forEach(hide);
}
function updateMenuProgress() {
  const el = $('#menu-progress');
  if (el) el.innerHTML = `⭐ ${save.totalStars} de 15 estrelas &nbsp;•&nbsp; 🪙 ${save.coins} moedas &nbsp;•&nbsp; 🎖️ ${save.badges.length} medalhas`;
  const play = $('#play-button');
  if (play) play.innerHTML = save.unlocked > 1 || save.coins > 0
    ? `<span aria-hidden="true">▶️</span> Continuar — Fase ${state.levelIndex + 1}`
    : '<span aria-hidden="true">▶️</span> Jogar';
}
function updateHud() {
  const level = LEVELS[state.levelIndex];
  $('#hud-phase').textContent = `Fase ${state.levelIndex + 1} • ${level.name}`;
  $('#hud-coins').textContent = save.coins;
  $('#hud-stars').textContent = save.totalStars;
  $('#hud-time').textContent = formatTime(state.elapsed);
  $('#objective-text').textContent = state.portalOpen
    ? 'O portal está aberto! Corra até ele!'
    : `Acerte os desafios dos cristais (${level.operationLabel})`;
  $('#objective-progress').textContent = `${state.solved}/5`;
  document.querySelector('.objective-icon').textContent = state.portalOpen ? '🌀' : '💎';
}
function toast(message, duration = 2800) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.remove('hidden');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => el.classList.add('hidden'), duration);
}
function confetti(amount = 70) {
  const boxEl = $('#confetti');
  const colors = ['#ec4899', '#fbbf24', '#38bdf8', '#22c55e', '#a855f7', '#f97316'];
  for (let i = 0; i < amount; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${rand(0, 100)}%`;
    piece.style.background = choice(colors);
    piece.style.setProperty('--drift', `${rand(-130, 130)}px`);
    piece.style.animationDuration = `${rand(1.7, 3.4)}s`;
    piece.style.animationDelay = `${rand(0, 0.45)}s`;
    piece.style.transform = `rotate(${rand(0, 360)}deg)`;
    boxEl.appendChild(piece);
    window.setTimeout(() => piece.remove(), 4200);
  }
}
function renderLevels() {
  const grid = $('#levels-grid');
  grid.innerHTML = '';
  const gradients = [
    'linear-gradient(145deg,#16a34a,#65a30d)', 'linear-gradient(145deg,#0284c7,#2563eb)',
    'linear-gradient(145deg,#db2777,#f97316)', 'linear-gradient(145deg,#7c3aed,#2563eb)',
    'linear-gradient(145deg,#d97706,#db2777)'
  ];
  LEVELS.forEach((level, index) => {
    const locked = index >= save.unlocked;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level-card';
    button.disabled = locked;
    button.style.background = gradients[index];
    const stars = save.starsByLevel[index];
    button.innerHTML = `
      <span class="level-icon" aria-hidden="true">${locked ? '🔒' : level.icon}</span>
      <strong>Fase ${index + 1}<br>${level.name}</strong>
      <small>${locked ? 'Complete a fase anterior' : level.operationLabel}</small>
      <div class="level-stars" aria-label="${stars} de 3 estrelas">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>`;
    button.addEventListener('click', () => {
      AudioEngine.init(); AudioEngine.click();
      startLevel(index);
    });
    grid.appendChild(button);
  });
}

function startLevel(index) {
  state.levelIndex = clamp(index, 0, save.unlocked - 1);
  save.lastLevel = state.levelIndex;
  state.solved = 0; state.mistakes = 0; state.attemptsOnQuestion = 0;
  state.levelCoins = 0; state.elapsed = 0; state.portalOpen = false;
  state.completed = false; state.activeCrystal = null; state.activeNpc = null; state.nearest = null;
  buildWorld(state.levelIndex);
  player.position.copy(WORLD.start);
  player.rotation.y = Math.PI;
  playerHeading = Math.PI;
  cameraYaw = 0; cameraPitch = 0.42; cameraDistance = window.innerWidth < 700 ? 17 : 15;
  playerVelocityY = 0; playerGrounded = true;
  camera.position.set(player.position.x, player.position.y + Math.sin(cameraPitch) * cameraDistance, player.position.z + Math.cos(cameraPitch) * cameraDistance);
  camera.lookAt(player.position.x, 2, player.position.z);
  hideAllPanels();
  show('hud');
  if (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) show('touch-controls'); else hide('touch-controls');
  state.mode = 'playing';
  persist(); updateHud();
  const level = LEVELS[state.levelIndex];
  toast(`${level.icon} Fase ${state.levelIndex + 1}: ${level.name} — ${level.operationLabel}`, 3600);
  window.setTimeout(() => { if (state.mode === 'playing') toast('Fale com o personagem perto de você ou procure um cristal brilhante! 💎', 3400); }, 3800);
}

function goHome() {
  state.mode = 'menu';
  hideAllPanels(); hide('hud'); hide('touch-controls'); show('main-menu');
  updateMenuProgress(); renderLevels();
}

function openQuestion(crystal) {
  if (crystal.solved || state.mode !== 'playing') return;
  state.mode = 'question';
  state.activeCrystal = crystal;
  state.attemptsOnQuestion = 0;
  const level = LEVELS[state.levelIndex];
  const question = makeQuestion(state.levelIndex);
  crystal.question = question;
  $('#question-character').textContent = level.guide.emoji;
  $('#question-kicker').textContent = `Cristal ${crystal.index + 1} • ${level.name}`;
  $('#question-title').textContent = choice(['Você consegue!', 'Pense com calma!', 'O cristal está brilhando!', 'Qual é a resposta?']);
  $('#question-count').textContent = `${state.solved + 1}/5`;
  $('#question-story').textContent = question.story;
  $('#question-expression').textContent = `${question.a} ${question.symbol} ${question.b} = ?`;
  const feedback = $('#question-feedback');
  feedback.className = 'hidden'; feedback.textContent = '';
  const grid = $('#answers-grid');
  grid.innerHTML = '';
  question.options.forEach((option) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'answer-button'; button.textContent = option;
    button.setAttribute('aria-label', `Responder ${option}`);
    button.addEventListener('click', () => answerQuestion(button, option));
    grid.appendChild(button);
  });
  hide('interact-prompt');
  show('question-panel');
  AudioEngine.click();
}

function answerQuestion(button, option) {
  const crystal = state.activeCrystal;
  if (!crystal || crystal.solved) return;
  const question = crystal.question;
  const feedback = $('#question-feedback');
  if (option === question.answer) {
    crystal.solved = true;
    state.solved += 1;
    const reward = state.attemptsOnQuestion === 0 ? 25 : 15;
    save.coins += reward; state.levelCoins += reward;
    button.classList.add('correct');
    $$('#answers-grid .answer-button').forEach((btn) => { btn.disabled = true; });
    feedback.className = 'success';
    feedback.innerHTML = `🎉 <strong>Muito bem!</strong> ${question.a} ${question.symbol} ${question.b} = ${question.answer}. Você ganhou ${reward} moedas!`;
    AudioEngine.correct(); confetti(42);
    state.celebrateUntil = performance.now() + 1250;
    burstAt(crystal.position.clone().add(new THREE.Vector3(0, 2, 0)), 0xfde047, 34);
    crystal.crystal.material = mat(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 1.35, roughness: 0.18, flatShading: true });
    crystal.ring.material = mat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 1.5 });
    crystal.light.color.set(0xfbbf24); crystal.light.intensity = 1.5;
    persist(); updateHud();
    window.setTimeout(() => {
      hide('question-panel');
      state.activeCrystal = null;
      if (state.solved >= 5 && !state.portalOpen) openPortal();
      else {
        state.mode = 'playing';
        toast(`Cristal dourado! Faltam ${5 - state.solved} desafio(s). ⭐`, 2600);
      }
    }, 1550);
  } else {
    state.mistakes += 1; state.attemptsOnQuestion += 1;
    button.classList.add('wrong'); button.disabled = true;
    feedback.className = 'error';
    feedback.innerHTML = state.attemptsOnQuestion >= 2
      ? `💪 <strong>Quase lá!</strong> ${question.hint}`
      : `🌈 <strong>Não foi dessa vez, mas você consegue!</strong> Respire, conte de novo e tente outra resposta.`;
    AudioEngine.wrong();
    const card = $('#question-card');
    card.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(0)' }], { duration: 380 });
  }
}

function openDialogue(npc) {
  if (state.mode !== 'playing') return;
  state.mode = 'dialogue'; state.activeNpc = npc;
  $('#dialogue-avatar').textContent = npc.emoji;
  $('#dialogue-name').textContent = npc.name;
  $('#dialogue-text').textContent = npc.text;
  hide('interact-prompt');
  show('dialogue-panel');
  AudioEngine.click();
}

function openPortal() {
  state.portalOpen = true;
  state.mode = 'playing';
  portalRing.material = mat(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 1.6, roughness: 0.18 });
  portalGroup.userData.disc.material.color.set(0xfde68a);
  portalGroup.userData.disc.material.opacity = 0.58;
  portalLight.color.set(0xfbbf24); portalLight.intensity = 2.4;
  if (chestLid) chestLid.rotation.x = -0.85;
  AudioEngine.portal(); confetti(90);
  burstAt(WORLD.portal.clone().add(new THREE.Vector3(0, 3, 0)), 0xfbbf24, 70);
  toast('🌀 Todos os cristais brilham! O Portal Real está aberto no fim do caminho!', 4600);
  updateHud();
}

function completeLevel() {
  if (state.completed || !state.portalOpen) return;
  state.completed = true;
  state.mode = 'complete';
  const level = LEVELS[state.levelIndex];
  let stars = 1;
  if (state.mistakes <= 3) stars = 2;
  if (state.mistakes <= 1 && state.elapsed <= 300) stars = 3;
  const previousStars = save.starsByLevel[state.levelIndex];
  save.starsByLevel[state.levelIndex] = Math.max(previousStars, stars);
  const bonus = 50 + stars * 25;
  save.coins += bonus; state.levelCoins += bonus;
  if (!save.badges.includes(level.badge)) save.badges.push(level.badge);
  if (state.levelIndex + 1 < LEVELS.length) save.unlocked = Math.max(save.unlocked, state.levelIndex + 2);
  else save.finished = true;
  save.lastLevel = Math.min(state.levelIndex + 1, LEVELS.length - 1);
  persist(); renderLevels();
  AudioEngine.fanfare(); confetti(130);
  state.celebrateUntil = performance.now() + 2200;
  hide('interact-prompt');
  if (state.levelIndex === LEVELS.length - 1) {
    $('#victory-stars').textContent = `${save.totalStars}/15`;
    $('#victory-coins').textContent = save.coins;
    $('#victory-badges').textContent = save.badges.length;
    show('victory-panel');
    return;
  }
  $('#complete-title').textContent = `${level.name} concluída!`;
  $('#complete-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  $('#complete-message').textContent = stars === 3
    ? 'Incrível! Você resolveu os desafios como um verdadeiro Mestre da Matemática!'
    : stars === 2 ? 'Muito bem! O reino está orgulhoso de você. A próxima fase foi desbloqueada!'
    : 'Você conseguiu! Continue praticando e tente conquistar ainda mais estrelas.';
  $('#complete-coins').textContent = `+${state.levelCoins}`;
  $('#complete-time').textContent = formatTime(state.elapsed);
  $('#complete-badge').textContent = level.badge;
  $('#next-level-button').textContent = `Fase ${state.levelIndex + 2}: ${LEVELS[state.levelIndex + 1].name} ➜`;
  show('complete-panel');
}

/* ---------------- Partículas e animação ---------------- */
function burstAt(position, color = 0xfde047, count = 30) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const velocities = [];
  for (let i = 0; i < count; i++) {
    positions.set([position.x, position.y, position.z], i * 3);
    const angle = rand(0, Math.PI * 2), speed = rand(1.2, 4.2);
    velocities.push(new THREE.Vector3(Math.cos(angle) * speed, rand(2, 5.5), Math.sin(angle) * speed));
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color, size: 0.22, transparent: true, opacity: 1, depthWrite: false }));
  scene.add(points);
  bursts.push({ points, velocities, life: 0, maxLife: 1.15 });
}
function updateBursts(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const burst = bursts[i];
    burst.life += dt;
    const attr = burst.points.geometry.attributes.position;
    burst.velocities.forEach((velocity, index) => {
      velocity.y -= 6.5 * dt;
      attr.array[index * 3] += velocity.x * dt;
      attr.array[index * 3 + 1] += velocity.y * dt;
      attr.array[index * 3 + 2] += velocity.z * dt;
    });
    attr.needsUpdate = true;
    burst.points.material.opacity = clamp(1 - burst.life / burst.maxLife, 0, 1);
    if (burst.life >= burst.maxLife) {
      scene.remove(burst.points);
      burst.points.geometry.dispose(); burst.points.material.dispose();
      bursts.splice(i, 1);
    }
  }
}

function getMoveVector() {
  let x = 0, z = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) z -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) z += 1;
  x += input.joyX; z += input.joyY;
  const length = Math.hypot(x, z);
  if (length > 1) { x /= length; z /= length; }
  if (length < 0.08) return { x: 0, z: 0, amount: 0 };
  // Converte o comando para a direção da câmera.
  const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
  return {
    x: x * cos + z * sin,
    z: -x * sin + z * cos,
    amount: clamp(length, 0, 1)
  };
}

function tryInteract() {
  if (state.mode !== 'playing' || !state.nearest) return;
  if (state.nearest.type === 'crystal') openQuestion(state.nearest.item);
  else if (state.nearest.type === 'npc') openDialogue(state.nearest.item);
}

function updatePlayer(dt, time) {
  const move = state.mode === 'playing' ? getMoveVector() : { x: 0, z: 0, amount: 0 };
  const running = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
  const speed = (running ? 11.5 : 8.2) * move.amount;
  if (move.amount > 0) {
    const nextX = player.position.x + move.x * speed * dt;
    const nextZ = player.position.z + move.z * speed * dt;
    const blocked = (x, z) => colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius + 0.48);
    if (!blocked(nextX, player.position.z)) player.position.x = clamp(nextX, -WORLD.half, WORLD.half);
    if (!blocked(player.position.x, nextZ)) player.position.z = clamp(nextZ, -WORLD.half, WORLD.half);
    const targetHeading = Math.atan2(move.x, move.z);
    let diff = targetHeading - playerHeading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    playerHeading += diff * clamp(dt * 11, 0, 1);
    walkCycle += dt * (running ? 13 : 10.5);
  }
  if (input.jumpQueued && playerGrounded && state.mode === 'playing') {
    playerVelocityY = 8.6; playerGrounded = false; AudioEngine.jump();
  }
  input.jumpQueued = false;
  if (!playerGrounded) {
    playerVelocityY -= 23 * dt;
    player.position.y += playerVelocityY * dt;
    if (player.position.y <= 0) {
      player.position.y = 0; playerVelocityY = 0; playerGrounded = true;
      burstAt(player.position.clone().add(new THREE.Vector3(0, 0.18, 0)), 0xffffff, 10);
    }
  }
  const celebrating = performance.now() < state.celebrateUntil;
  player.rotation.y = playerHeading + (celebrating ? Math.sin(time * 10) * 0.45 : 0);
  const swing = move.amount > 0 ? Math.sin(walkCycle) * 0.78 : Math.sin(time * 2.1) * 0.07;
  playerParts.leftArm.rotation.x = celebrating ? -2.65 + Math.sin(time * 12) * 0.35 : swing;
  playerParts.rightArm.rotation.x = celebrating ? -2.65 - Math.sin(time * 12) * 0.35 : -swing;
  playerParts.leftLeg.rotation.x = playerGrounded ? -swing * 0.82 : 0.55;
  playerParts.rightLeg.rotation.x = playerGrounded ? swing * 0.82 : -0.35;
  playerParts.body.position.y = 1.18 + (move.amount > 0 ? Math.abs(Math.sin(walkCycle)) * 0.07 : Math.sin(time * 2.1) * 0.025);
  playerParts.head.position.y = 2.02 + (move.amount > 0 ? Math.abs(Math.sin(walkCycle)) * 0.055 : Math.sin(time * 2.1) * 0.02);
  playerParts.scarfTail.rotation.x = 0.18 + move.amount * 0.45 + Math.sin(time * 5) * 0.08;
  playerParts.wandStar.rotation.y += dt * 3.5;
  playerParts.wandStar.scale.setScalar(1 + Math.sin(time * 5) * 0.14);

  // Coleta de moedas.
  if (state.mode === 'playing') {
    coins.forEach((coin) => {
      if (!coin.collected && Math.hypot(player.position.x - coin.position.x, player.position.z - coin.position.z) < 1.15) {
        coin.collected = true; coin.group.visible = false;
        save.coins += 5; state.levelCoins += 5;
        AudioEngine.coin(); persist();
        burstAt(coin.position, 0xfbbf24, 12);
        toast('🪙 +5 moedas!', 1100);
      }
    });
    if (state.portalOpen && Math.hypot(player.position.x - WORLD.portal.x, player.position.z - WORLD.portal.z) < 2.35) completeLevel();
  }
}

function updateNearest() {
  if (state.mode !== 'playing') { hide('interact-prompt'); $('#touch-interact').classList.remove('ready'); return; }
  let nearest = null, nearestDistance = Infinity;
  crystals.forEach((crystal) => {
    if (crystal.solved) return;
    const distance = Math.hypot(player.position.x - crystal.position.x, player.position.z - crystal.position.z);
    if (distance < 3.45 && distance < nearestDistance) { nearest = { type: 'crystal', item: crystal }; nearestDistance = distance; }
  });
  npcs.forEach((npc) => {
    const distance = Math.hypot(player.position.x - npc.position.x, player.position.z - npc.position.z);
    if (distance < 3.25 && distance < nearestDistance) { nearest = { type: 'npc', item: npc }; nearestDistance = distance; }
  });
  state.nearest = nearest;
  const prompt = $('#interact-prompt');
  if (nearest) {
    $('#interact-icon').textContent = nearest.type === 'crystal' ? '💎' : nearest.item.emoji;
    $('#interact-text').textContent = nearest.type === 'crystal' ? 'Resolver desafio matemático' : `Conversar com ${nearest.item.name}`;
    prompt.classList.remove('hidden');
    $('#touch-interact').classList.add('ready');
  } else {
    prompt.classList.add('hidden');
    $('#touch-interact').classList.remove('ready');
  }
}

function updateWorldAnimation(dt, time) {
  animated.forEach((entry) => {
    const obj = entry.object;
    if (entry.type === 'coin') {
      if (!entry.item.collected) {
        obj.rotation.y += dt * 3.4;
        obj.position.y = 0.85 + Math.sin(time * 3 + entry.phase) * 0.14;
      }
    } else if (entry.type === 'crystal') {
      obj.rotation.y += dt * (entry.item.solved ? 2.4 : 1.25);
      obj.position.y = entry.item.baseY + Math.sin(time * 2.2 + entry.phase) * 0.16;
      entry.item.ring.rotation.z += dt * 0.8;
      entry.item.ring.scale.setScalar(1 + Math.sin(time * 3 + entry.phase) * 0.07);
    } else if (entry.type === 'npc') {
      obj.position.y = Math.abs(Math.sin(time * 2.4 + entry.phase)) * 0.09;
      entry.npc.rightArm.rotation.z = -2.35 + Math.sin(time * 5 + entry.phase) * 0.38;
      entry.npc.leftArm.rotation.x = Math.sin(time * 2.2 + entry.phase) * 0.18;
      const dx = player.position.x - obj.position.x, dz = player.position.z - obj.position.z;
      if (Math.hypot(dx, dz) < 9) obj.rotation.y = lerp(obj.rotation.y, Math.atan2(dx, dz), clamp(dt * 3, 0, 1));
    } else if (entry.type === 'cloud') {
      obj.position.x += entry.speed * dt;
      obj.position.y += Math.sin(time * 0.45 + entry.phase) * dt * 0.08;
      if (obj.position.x > 68) obj.position.x = -68;
    } else if (entry.type === 'flag') {
      obj.rotation.y = Math.sin(time * 4 + entry.phase) * 0.24;
      obj.scale.x = 1 + Math.sin(time * 6 + entry.phase) * 0.08;
    } else if (entry.type === 'foam') {
      obj.position.x = entry.baseX + Math.sin(time * 0.9 + entry.phase) * 0.65;
    } else if (entry.type === 'portalStar') {
      const angle = entry.angle + time * (state.portalOpen ? 0.85 : 0.28);
      obj.position.x = Math.cos(angle) * 2.55;
      obj.position.y = 2.75 + Math.sin(angle) * 2.55;
      obj.rotation.y += dt * 3;
    }
  });
  if (portalRing) {
    portalRing.rotation.z += dt * (state.portalOpen ? 0.72 : 0.16);
    const pulse = state.portalOpen ? 1 + Math.sin(time * 4) * 0.045 : 1;
    portalRing.scale.setScalar(pulse);
    portalGroup.userData.disc.rotation.z -= dt * (state.portalOpen ? 1.1 : 0.25);
  }
  if (sparklePoints) {
    sparklePoints.rotation.y += dt * 0.018;
    sparklePoints.position.y = Math.sin(time * 0.7) * 0.22;
  }
  updateBursts(dt);
}

function updateCamera(dt) {
  const menuMode = state.mode === 'menu';
  const target = menuMode ? new THREE.Vector3(0, 2.2, -8) : player.position.clone().add(new THREE.Vector3(0, 2, 0));
  let desired;
  if (menuMode) {
    const t = performance.now() * 0.000055;
    desired = new THREE.Vector3(Math.sin(t) * 25, 11.5, 24 + Math.cos(t) * 7);
  } else {
    const horizontal = Math.cos(cameraPitch) * cameraDistance;
    desired = new THREE.Vector3(
      player.position.x + Math.sin(cameraYaw) * horizontal,
      player.position.y + Math.sin(cameraPitch) * cameraDistance,
      player.position.z + Math.cos(cameraYaw) * horizontal
    );
    desired.y = Math.max(desired.y, 2.4);
  }
  camera.position.lerp(desired, clamp(dt * (menuMode ? 1.4 : 5.2), 0, 1));
  camera.lookAt(target);
  if (sunLight) {
    sunLight.position.set(player.position.x - 28, 42, player.position.z + 24);
    sunLight.target.position.copy(player.position);
    sunLight.target.updateMatrixWorld();
  }
}

function drawMinimap() {
  const canvas = $('#minimap');
  if (!canvas || canvas.offsetParent === null) return;
  const ctx = canvas.getContext('2d');
  const size = canvas.width, center = size / 2, scale = size / 96;
  ctx.clearRect(0, 0, size, size);
  const gradient = ctx.createRadialGradient(center, center, 8, center, center, center);
  gradient.addColorStop(0, 'rgba(187,247,208,.95)'); gradient.addColorStop(1, 'rgba(34,197,94,.9)');
  ctx.fillStyle = gradient; ctx.beginPath(); ctx.arc(center, center, center - 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.beginPath();
  for (let z = 38; z >= -38; z -= 4) {
    const x = Math.sin(z * 0.11 + state.levelIndex) * 3.2;
    const px = center + x * scale, py = center + z * scale;
    if (z === 38) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  const dot = (x, z, color, radius, emoji = '') => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(center + x * scale, center + z * scale, radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    if (emoji) { ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(emoji, center + x * scale, center + z * scale); }
  };
  coins.forEach((coin) => { if (!coin.collected) dot(coin.position.x, coin.position.z, '#fbbf24', 2.2); });
  crystals.forEach((crystal) => dot(crystal.position.x, crystal.position.z, crystal.solved ? '#f59e0b' : '#38bdf8', 6, crystal.solved ? '★' : '◆'));
  dot(WORLD.portal.x, WORLD.portal.z, state.portalOpen ? '#f59e0b' : '#7c3aed', 8, '🌀');
  dot(player.position.x, player.position.z, '#db2777', 7, '●');
  ctx.fillStyle = '#4c1d95'; ctx.font = '900 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('MAPA', center, 15);
}

/* ---------------- Controles e eventos ---------------- */
function setupControls() {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    input.keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'Space') input.jumpQueued = true;
    if (event.code === 'KeyE' || event.code === 'Enter') {
      if (state.mode === 'dialogue') closeDialogue();
      else tryInteract();
    }
    if (event.code === 'Escape') {
      if (state.mode === 'playing') pauseGame();
      else if (state.mode === 'paused') resumeGame();
      else if (state.mode === 'question') closeQuestion();
      else if (state.mode === 'dialogue') closeDialogue();
    }
    if (state.mode === 'question' && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(event.code)) {
      const index = Number(event.code.slice(-1)) - 1;
      const button = $$('#answers-grid .answer-button')[index];
      if (button && !button.disabled) button.click();
    }
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => { input.keys.clear(); input.joyX = 0; input.joyY = 0; });

  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (event) => {
    if (state.mode !== 'playing') return;
    draggingCamera = true; lastPointer = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!draggingCamera || state.mode !== 'playing') return;
    const dx = event.clientX - lastPointer.x, dy = event.clientY - lastPointer.y;
    lastPointer = { x: event.clientX, y: event.clientY };
    cameraYaw -= dx * 0.006;
    cameraPitch = clamp(cameraPitch + dy * 0.004, 0.16, 0.92);
  });
  const stopDrag = () => { draggingCamera = false; };
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('wheel', (event) => {
    if (state.mode !== 'playing') return;
    event.preventDefault();
    cameraDistance = clamp(cameraDistance + Math.sign(event.deltaY) * 1.4, 9, 22);
  }, { passive: false });

  const joystick = $('#joystick'), knob = $('#joystick-knob');
  let joystickPointer = null;
  const setJoystick = (event) => {
    const rect = joystick.getBoundingClientRect();
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const max = rect.width * 0.34;
    const length = Math.hypot(dx, dy);
    if (length > max) { dx = dx / length * max; dy = dy / length * max; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    input.joyX = dx / max; input.joyY = dy / max;
  };
  const resetJoystick = () => {
    joystickPointer = null; input.joyX = 0; input.joyY = 0;
    knob.style.transform = 'translate(-50%, -50%)';
  };
  joystick.addEventListener('pointerdown', (event) => {
    event.preventDefault(); joystickPointer = event.pointerId;
    joystick.setPointerCapture(event.pointerId); setJoystick(event);
  });
  joystick.addEventListener('pointermove', (event) => { if (event.pointerId === joystickPointer) setJoystick(event); });
  joystick.addEventListener('pointerup', resetJoystick);
  joystick.addEventListener('pointercancel', resetJoystick);

  const bindTouchButton = (selector, action) => {
    const button = $(selector);
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); button.classList.add('active'); action(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((name) => button.addEventListener(name, () => button.classList.remove('active')));
  };
  bindTouchButton('#touch-jump', () => { input.jumpQueued = true; });
  bindTouchButton('#touch-interact', () => tryInteract());
  $('#interact-prompt').addEventListener('click', tryInteract);
}

function closeQuestion() {
  hide('question-panel'); state.activeCrystal = null; state.mode = 'playing';
}
function closeDialogue() {
  hide('dialogue-panel'); state.activeNpc = null; state.mode = 'playing';
}
function pauseGame() {
  if (state.mode !== 'playing') return;
  state.mode = 'paused'; show('pause-panel'); AudioEngine.click();
}
function resumeGame() {
  hide('pause-panel'); hide('levels-panel'); state.mode = 'playing'; AudioEngine.click();
}

function setupUi() {
  const firstGesture = () => AudioEngine.init();
  window.addEventListener('pointerdown', firstGesture, { once: true });
  window.addEventListener('keydown', firstGesture, { once: true });
  $('#sound-button').textContent = save.sound ? '🔊' : '🔇';
  $('#play-button').addEventListener('click', () => { AudioEngine.init(); AudioEngine.click(); startLevel(state.levelIndex); });
  $('#levels-button').addEventListener('click', () => { AudioEngine.init(); AudioEngine.click(); renderLevels(); show('levels-panel'); });
  $('#how-button').addEventListener('click', () => { AudioEngine.init(); AudioEngine.click(); show('how-panel'); });
  $$('[data-close]').forEach((button) => button.addEventListener('click', () => { AudioEngine.click(); hide(button.dataset.close); }));
  $('#pause-button').addEventListener('click', pauseGame);
  $('#sound-button').addEventListener('click', () => { AudioEngine.init(); AudioEngine.setEnabled(!AudioEngine.enabled); if (AudioEngine.enabled) AudioEngine.click(); });
  $('#resume-button').addEventListener('click', resumeGame);
  $('#restart-button').addEventListener('click', () => { AudioEngine.click(); startLevel(state.levelIndex); });
  $('#pause-levels-button').addEventListener('click', () => { renderLevels(); hide('pause-panel'); show('levels-panel'); });
  $('#home-button').addEventListener('click', () => { AudioEngine.click(); goHome(); });
  $('#question-close').addEventListener('click', closeQuestion);
  $('#dialogue-close').addEventListener('click', closeDialogue);
  $('#next-level-button').addEventListener('click', () => { AudioEngine.click(); startLevel(Math.min(state.levelIndex + 1, 4)); });
  $('#replay-button').addEventListener('click', () => { AudioEngine.click(); startLevel(state.levelIndex); });
  $('#complete-home-button').addEventListener('click', goHome);
  $('#victory-play-button').addEventListener('click', () => { AudioEngine.click(); startLevel(0); });
  $('#victory-home-button').addEventListener('click', goHome);
  $('#install-button').addEventListener('click', async () => {
    if (!deferredInstallPrompt) {
      toast('Para instalar, abra o menu do navegador e toque em “Adicionar à tela inicial”. 📲', 5200);
      return;
    }
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    hide('install-button');
  });
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); deferredInstallPrompt = event; show('install-button');
  });
  window.addEventListener('appinstalled', () => { hide('install-button'); toast('🎉 Jogo instalado! Agora ele também funciona offline.'); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'playing') pauseGame();
  });
}

/* ---------------- Inicialização ---------------- */
function initThree() {
  const canvas = $('#game-canvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.LinearEncoding; // mantém as cores vibrantes dos materiais
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.set(0, 12, 42);
  clock = new THREE.Clock();

  const hemisphere = new THREE.HemisphereLight(0xdbeafe, 0x4ade80, 0.68);
  scene.add(hemisphere);
  sunLight = new THREE.DirectionalLight(0xfff2cc, 1.38);
  sunLight.castShadow = true;
  const shadowSize = window.innerWidth < 760 ? 1024 : 1536;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.left = -34; sunLight.shadow.camera.right = 34;
  sunLight.shadow.camera.top = 34; sunLight.shadow.camera.bottom = -34;
  sunLight.shadow.camera.near = 1; sunLight.shadow.camera.far = 110;
  sunLight.shadow.bias = -0.00035;
  scene.add(sunLight); scene.add(sunLight.target);
  const fill = new THREE.DirectionalLight(0xa5b4fc, 0.34);
  fill.position.set(30, 18, 35); scene.add(fill);

  player = makePlayer();
  player.position.copy(WORLD.start);
  scene.add(player);
  buildWorld(state.levelIndex);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (state.mode === 'playing' && (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window)) show('touch-controls');
  });
}

let hudSecond = -1;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  const time = clock.elapsedTime;
  if (state.mode === 'playing') {
    state.elapsed += dt;
    const second = Math.floor(state.elapsed);
    if (second !== hudSecond) { hudSecond = second; $('#hud-time').textContent = formatTime(state.elapsed); }
  }
  updatePlayer(dt, time);
  updateWorldAnimation(dt, time);
  updateNearest();
  updateCamera(dt);
  if (state.mode !== 'menu') drawMinimap();
  renderer.render(scene, camera);
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {
        // O jogo continua funcionando online mesmo se o navegador bloquear o Service Worker.
      });
    });
  }
}

try {
  initThree();
  setupControls();
  setupUi();
  renderLevels();
  updateMenuProgress();
  updateHud();
  registerServiceWorker();
  animate();
  window.setTimeout(() => $('#loading').classList.add('done'), 300);
} catch (error) {
  console.error(error);
  const loading = $('#loading');
  loading.innerHTML = '<div class="loading-castle" aria-hidden="true">🧭</div><strong>Ops! Este navegador não conseguiu abrir o mundo 3D.</strong><span>Tente atualizar o navegador ou ativar a aceleração de hardware.</span>';
}
