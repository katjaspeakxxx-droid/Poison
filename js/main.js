/**
 * Giftpflanzen sortieren – 3D-Lernspiel
 *
 * Tisch in der Mitte, darauf zwei Körbe mit den Schildern GIFTIG / UNGIFTIG.
 * Pflanzenkarten erscheinen vorne auf dem Tisch und werden per Drag & Drop
 * in den passenden Korb einsortiert.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { PLANTS, shuffled } from './plants.js';
import { makeCardTexture, makeSignTexture } from './textures.js';
import { loadTable, loadBasket } from './models.js';

/* ------------------------------------------------------------ Konstanten */

const TABLE_WIDTH = 2.5;
const BASKET_WIDTH = 0.58;
// Seitenverhältnis der Kartentextur (512 × 760)
const CARD_W = 0.44;
const CARD_H = 0.653;

const TOXIC = 0;   // linker Korb
const SAFE = 1;    // rechter Korb

/* --------------------------------------------------------------- DOM-Refs */

const $ = (id) => document.getElementById(id);
const ui = {
  canvas: $('scene'),
  hud: $('hud'),
  hint: $('hint'),
  progress: $('progress'),
  progressBar: $('progress-bar'),
  scoreRight: $('score-right'),
  scoreWrong: $('score-wrong'),
  toast: $('toast'),
  loading: $('loading'),
  loadingText: $('loading-text'),
  start: $('start'),
  btnStart: $('btn-start'),
  result: $('result'),
  resultScore: $('result-score'),
  resultWrong: $('result-wrong'),
  btnAgain: $('btn-again'),
  btnSound: $('btn-sound'),
  error: $('error'),
  errorText: $('error-text')
};

/* ------------------------------------------------------------- Grundgerüst */

const renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = makeSkyTexture();
scene.fog = new THREE.Fog(0xb8cbd6, 8, 24);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minDistance = 1.6;
controls.maxDistance = 5.5;
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = 1.32;
// Linke Maustaste / ein Finger bleibt fürs Ziehen der Karten reserviert.
controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

setupLights();
const ground = makeGround();
scene.add(ground);

function makeSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#dfeaf0');
  g.addColorStop(0.55, '#c3d6dd');
  g.addColorStop(1, '#8fa78a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function setupLights() {
  scene.add(new THREE.HemisphereLight(0xdfe9f2, 0x6c7a52, 1.1));

  const key = new THREE.DirectionalLight(0xfff3dd, 2.1);
  key.position.set(2.6, 4.4, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 14;
  key.shadow.camera.left = -3;
  key.shadow.camera.right = 3;
  key.shadow.camera.top = 3;
  key.shadow.camera.bottom = -3;
  key.shadow.bias = -0.0012;
  key.shadow.normalBias = 0.02;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.5);
  fill.position.set(-3, 2.5, -2);
  scene.add(fill);
}

function makeGround() {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(14, 64),
    new THREE.MeshStandardMaterial({ color: 0x7e9463, roughness: 1 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

/* ------------------------------------------------------------- Animationen */

const animations = [];
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;
const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

function anim(duration, onUpdate, onComplete, ease = easeOutCubic) {
  const entry = { t: 0, duration, onUpdate, onComplete, ease };
  animations.push(entry);
  return entry;
}

function updateAnimations(dt) {
  for (let i = animations.length - 1; i >= 0; i--) {
    const a = animations[i];
    a.t += dt;
    const k = Math.min(1, a.t / a.duration);
    a.onUpdate(a.ease(k), k);
    if (k >= 1) {
      animations.splice(i, 1);
      if (a.onComplete) a.onComplete();
    }
  }
}

/* -------------------------------------------------------------- Spielwelt */

const world = {
  tableTopY: 0,
  tableSize: new THREE.Vector3(),
  basketSize: new THREE.Vector3(),
  baskets: [],
  rings: [],
  cardY: 0,
  spawn: new THREE.Vector3(),
  dropRadius: 0.45
};

async function buildScene() {
  const table = await loadTable(TABLE_WIDTH);
  scene.add(table.model);
  world.tableSize.copy(table.size);
  world.tableTopY = table.size.y;

  ui.loadingText.textContent = 'Körbe werden aufgestellt …';

  const basketX = table.size.x * 0.24;
  const basketZ = -table.size.z * 0.06;

  for (let i = 0; i < 2; i++) {
    const basket = await loadBasket(BASKET_WIDTH);
    const pivot = new THREE.Group();
    pivot.add(basket.model);
    pivot.position.set(i === TOXIC ? -basketX : basketX, world.tableTopY, basketZ);
    pivot.rotation.y = (i === TOXIC ? -1 : 1) * 0.25;
    scene.add(pivot);
    world.baskets.push(pivot);
    world.basketSize.copy(basket.size);
  }

  const basketRadius = world.basketSize.x / 2;
  world.dropRadius = Math.max(basketRadius * 1.5, 0.42);

  // Abwurf-Ringe um die Körbe
  const ringGeo = new THREE.RingGeometry(basketRadius * 1.08, basketRadius * 1.42, 64);
  world.baskets.forEach((basket, i) => {
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: i === TOXIC ? 0xc0392b : 0x4f9f45,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(basket.position.x, world.tableTopY + 0.004, basket.position.z);
    scene.add(ring);
    world.rings.push(ring);
  });

  // Schilder unter den Körben
  const signs = [
    { text: 'GIFTIG', accent: { top: '#d1443a', bottom: '#8e2a20' } },
    { text: 'UNGIFTIG', accent: { top: '#5cae4f', bottom: '#2f6f2a' } }
  ];
  signs.forEach((cfg, i) => {
    const tex = makeSignTexture(cfg.text, cfg.accent);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.194),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, transparent: true })
    );
    sign.rotation.x = -Math.PI / 2;
    // vor dem Korb, aber immer noch auf der Tischplatte
    const signZ = Math.min(basketZ + basketRadius * 1.5 + 0.14, table.size.z / 2 - 0.13);
    sign.position.set(world.baskets[i].position.x, world.tableTopY + 0.006, signZ);
    sign.receiveShadow = true;
    scene.add(sign);
  });

  // Die Karte schwebt vor der Tischkante – so verdeckt sie die Schilder nicht.
  world.cardY = world.tableTopY + 0.36;
  world.spawn.set(0, world.cardY, table.size.z / 2 + 0.3);

  camera.position.set(0, world.tableTopY + 1.45, 2.2);
  controls.target.set(0, world.tableTopY + 0.2, -0.05);
  controls.update();
}

/* ------------------------------------------------------------------ Karten */

const cardGeometry = new THREE.PlaneGeometry(CARD_W, CARD_H);
const textureCache = new Map();

async function getTexture(plant) {
  if (!textureCache.has(plant.slug)) {
    textureCache.set(plant.slug, await makeCardTexture(plant));
  }
  return textureCache.get(plant.slug);
}

function makeCard(texture) {
  const mesh = new THREE.Mesh(
    cardGeometry,
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.1,
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide
    })
  );
  mesh.rotation.order = 'YXZ';
  mesh.castShadow = true;
  return mesh;
}

function faceCamera(card) {
  card.rotation.y = Math.atan2(
    camera.position.x - card.position.x,
    camera.position.z - card.position.z
  );
}

/* ------------------------------------------------------------ Spielzustand */

const game = {
  state: 'loading',       // loading | ready | playing | resolving | done
  queue: [],
  index: 0,
  right: 0,
  wrong: 0,
  mistakes: [],
  card: null,
  plant: null
};

function startRound() {
  game.queue = shuffled(PLANTS);
  game.index = 0;
  game.right = 0;
  game.wrong = 0;
  game.mistakes = [];
  updateHud();
  nextCard();
}

async function nextCard() {
  if (game.index >= game.queue.length) return finishRound();

  game.plant = game.queue[game.index];
  const texture = await getTexture(game.plant);
  const card = makeCard(texture);
  card.position.copy(world.spawn);
  card.position.y -= 0.25;
  card.scale.setScalar(0.01);
  faceCamera(card);
  card.rotation.x = -0.12;
  scene.add(card);
  game.card = card;
  game.state = 'playing';
  updateHud();

  anim(0.5, (k) => {
    card.scale.setScalar(k);
    card.position.y = world.spawn.y - 0.25 * (1 - k);
  }, null, easeOutBack);

  // Textur der nächsten Karte schon einmal vorbereiten
  const upcoming = game.queue[game.index + 1];
  if (upcoming) getTexture(upcoming);
}

function resolve(basketIndex) {
  if (game.state !== 'playing' || !game.card) return;
  game.state = 'resolving';

  const card = game.card;
  const plant = game.plant;
  const correctIndex = plant.toxic ? TOXIC : SAFE;
  const isCorrect = basketIndex === correctIndex;

  if (isCorrect) {
    game.right++;
    card.material.emissive = new THREE.Color(0x1d5a17);
    showToast(`Richtig! ${plant.name} ist ${plant.toxic ? 'giftig' : 'ungiftig'}.`, 'good');
    beep(true);
  } else {
    game.wrong++;
    game.mistakes.push(plant);
    card.material.emissive = new THREE.Color(0x6d1410);
    showToast(
      `Leider falsch – ${plant.name} gehört zu "${plant.toxic ? 'GIFTIG' : 'UNGIFTIG'}".`,
      'bad'
    );
    beep(false);
  }

  updateHud();
  flashRing(correctIndex, isCorrect);

  const startShake = card.position.clone();
  const flyIn = () => flyToBasket(card, correctIndex, () => {
    scene.remove(card);
    card.material.dispose();
    game.card = null;
    game.index++;
    setTimeout(() => {
      if (game.state === 'resolving') nextCard();
    }, 220);
  });

  if (isCorrect) {
    flyIn();
  } else {
    anim(0.4, (k) => {
      card.position.x = startShake.x + Math.sin(k * Math.PI * 6) * 0.06 * (1 - k);
    }, flyIn, (t) => t);
  }
}

function flyToBasket(card, basketIndex, onDone) {
  const basket = world.baskets[basketIndex];
  const from = card.position.clone();
  const above = new THREE.Vector3(
    basket.position.x,
    world.tableTopY + world.basketSize.y + 0.3,
    basket.position.z
  );
  const inside = new THREE.Vector3(
    basket.position.x,
    world.tableTopY + world.basketSize.y * 0.35,
    basket.position.z
  );

  anim(0.45, (k) => {
    card.position.lerpVectors(from, above, k);
    card.position.y += Math.sin(k * Math.PI) * 0.16;
    card.rotation.x = -0.12 - k * 0.7;
    card.material.emissive.multiplyScalar(0.93);
  }, () => {
    anim(0.28, (k) => {
      card.position.lerpVectors(above, inside, k);
      card.scale.setScalar(1 - k * 0.9);
      card.rotation.x = -0.82 - k * 0.75;
    }, onDone, easeInCubic);
  });
}

function flashRing(index, isCorrect) {
  const ring = world.rings[index];
  const base = isCorrect ? 0.22 : 0.22;
  anim(0.8, (k) => {
    ring.material.opacity = base + (1 - k) * 0.55;
  }, () => {
    ring.material.opacity = base;
  }, (t) => t);
}

function finishRound() {
  game.state = 'done';
  const total = game.queue.length;
  ui.resultScore.innerHTML = `<b>${game.right}</b> von <b>${total}</b> Pflanzen richtig zugeordnet.`;

  if (game.mistakes.length) {
    const items = game.mistakes
      .map((p) => `<li>${p.name}<span class="tag ${p.toxic ? 'bad' : 'good'}">${p.toxic ? 'giftig' : 'ungiftig'}</span></li>`)
      .join('');
    ui.resultWrong.innerHTML = `<h2>Das üben wir nochmal</h2><ul>${items}</ul>`;
  } else {
    ui.resultWrong.innerHTML = '<h2>Alles richtig – perfekt! 🌿</h2>';
  }

  ui.result.classList.remove('hidden');
  ui.hint.classList.add('hidden');
}

/* ----------------------------------------------------------------- Eingabe */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
const grabOffset = new THREE.Vector3();

let dragging = false;
let hoverBasket = -1;

function setPointer(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
}

function pointerOnTablePlane(y) {
  dragPlane.constant = -y;
  raycaster.setFromCamera(pointer, camera);
  return raycaster.ray.intersectPlane(dragPlane, hitPoint) ? hitPoint : null;
}

function basketUnder(position) {
  for (let i = 0; i < world.baskets.length; i++) {
    const b = world.baskets[i];
    const dx = position.x - b.position.x;
    const dz = position.z - b.position.z;
    if (Math.hypot(dx, dz) < world.dropRadius) return i;
  }
  return -1;
}

function onPointerDown(event) {
  if (game.state !== 'playing' || !game.card || event.button !== 0) return;
  setPointer(event);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(game.card, false)[0];
  if (!hit) return;

  const point = pointerOnTablePlane(world.cardY);
  if (!point) return;

  dragging = true;
  grabOffset.set(game.card.position.x - point.x, 0, game.card.position.z - point.z);
  ui.canvas.classList.add('grabbing');
  ui.canvas.setPointerCapture?.(event.pointerId);
  event.preventDefault();
}

function onPointerMove(event) {
  setPointer(event);

  // Karte wurde zwischendurch per Tastatur einsortiert
  if (dragging && (game.state !== 'playing' || !game.card)) {
    dragging = false;
    ui.canvas.classList.remove('grabbing');
  }

  if (!dragging) {
    if (game.state === 'playing' && game.card) {
      raycaster.setFromCamera(pointer, camera);
      const over = raycaster.intersectObject(game.card, false).length > 0;
      ui.canvas.classList.toggle('grabbable', over);
    }
    return;
  }

  const point = pointerOnTablePlane(world.cardY);
  if (!point) return;

  const card = game.card;
  const limitX = world.tableSize.x / 2 + 0.35;
  const limitZ = world.tableSize.z / 2 + 0.6;
  card.position.x = THREE.MathUtils.clamp(point.x + grabOffset.x, -limitX, limitX);
  card.position.z = THREE.MathUtils.clamp(point.z + grabOffset.z, -limitZ, limitZ);

  const target = basketUnder(card.position);
  if (target !== hoverBasket) {
    hoverBasket = target;
    world.rings.forEach((ring, i) => {
      ring.material.opacity = i === target ? 0.62 : 0.22;
    });
  }
  card.position.y = world.cardY + (target >= 0 ? 0.12 : 0.05);
}

function onPointerUp() {
  if (!dragging) return;
  dragging = false;
  ui.canvas.classList.remove('grabbing');

  const target = hoverBasket;
  hoverBasket = -1;
  world.rings.forEach((ring) => { ring.material.opacity = 0.22; });

  if (game.state !== 'playing' || !game.card) return;

  if (target >= 0) {
    resolve(target);
  } else if (game.card) {
    // zurück auf den Startplatz
    const from = game.card.position.clone();
    const card = game.card;
    anim(0.35, (k) => {
      card.position.lerpVectors(from, world.spawn, k);
    });
  }
}

function onKeyDown(event) {
  if (game.state !== 'playing') return;
  if (event.key === 'ArrowLeft') resolve(TOXIC);
  else if (event.key === 'ArrowRight') resolve(SAFE);
}

ui.canvas.addEventListener('pointerdown', onPointerDown);
window.addEventListener('pointermove', onPointerMove);
window.addEventListener('pointerup', onPointerUp);
window.addEventListener('pointercancel', onPointerUp);
window.addEventListener('keydown', onKeyDown);

/* ------------------------------------------------------------------- HUD */

function updateHud() {
  const total = game.queue.length || PLANTS.length;
  const current = Math.min(game.index + 1, total);
  ui.progress.textContent = `${current} / ${total}`;
  ui.progressBar.style.width = `${(game.index / total) * 100}%`;
  ui.scoreRight.textContent = game.right;
  ui.scoreWrong.textContent = game.wrong;
}

let toastTimer = null;
function showToast(text, kind) {
  ui.toast.textContent = text;
  ui.toast.className = `show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast.className = ''; }, 2200);
}

/* ------------------------------------------------------------------- Ton */

let audioCtx = null;
let soundOn = localStorage.getItem('gp-sound') !== 'off';
updateSoundButton();

function updateSoundButton() {
  ui.btnSound.textContent = soundOn ? '🔊' : '🔇';
  ui.btnSound.classList.toggle('off', !soundOn);
}

function beep(good) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const now = audioCtx.currentTime;
    const notes = good ? [660, 880] : [220, 165];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = good ? 'sine' : 'sawtooth';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(good ? 0.14 : 0.1, now + i * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.22);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.25);
    });
  } catch (err) {
    console.warn('Audio nicht verfügbar', err);
  }
}

ui.btnSound.addEventListener('click', () => {
  soundOn = !soundOn;
  localStorage.setItem('gp-sound', soundOn ? 'on' : 'off');
  updateSoundButton();
});

/* --------------------------------------------------------------- Renderloop */

const clock = new THREE.Clock();

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);

  updateAnimations(dt);
  controls.update();

  if (game.card && game.state === 'playing') {
    faceCamera(game.card);
    if (!dragging) {
      game.card.position.y = world.cardY + Math.sin(clock.elapsedTime * 1.6) * 0.012;
      game.card.rotation.x = -0.12;
    } else {
      game.card.rotation.x = -0.06;
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ------------------------------------------------------------------- Start */

ui.btnStart.addEventListener('click', () => {
  ui.start.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.hint.classList.remove('hidden');
  startRound();
});

ui.btnAgain.addEventListener('click', () => {
  ui.result.classList.add('hidden');
  ui.hint.classList.remove('hidden');
  startRound();
});

(async function init() {
  try {
    await buildScene();
    tick();
    ui.loading.classList.add('hidden');
    ui.start.classList.remove('hidden');
    game.state = 'ready';
  } catch (err) {
    console.error(err);
    ui.loading.classList.add('hidden');
    ui.error.classList.remove('hidden');
    ui.errorText.textContent =
      'Die Szene konnte nicht aufgebaut werden. Bitte die Seite über einen lokalen Webserver öffnen ' +
      '(z. B. "npx serve ." oder "python -m http.server") – direkt per Doppelklick blockiert der Browser das Laden der 3D-Modelle. ' +
      `(${err?.message ?? err})`;
  }
})();
