import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- Constants ----------

const CUBIE_SIZE = 0.9;
const GAP = 1.0;
const STICKER_SIZE = 0.72;
const STICKER_OFFSET = CUBIE_SIZE / 2 + 0.005;

const FACE_DEFS = [
  { axis: 'x', dir: 1, normal: [1, 0, 0] },
  { axis: 'x', dir: -1, normal: [-1, 0, 0] },
  { axis: 'y', dir: 1, normal: [0, 1, 0] },
  { axis: 'y', dir: -1, normal: [0, -1, 0] },
  { axis: 'z', dir: 1, normal: [0, 0, 1] },
  { axis: 'z', dir: -1, normal: [0, 0, -1] },
];

const OTHER_AXES = { x: ['y', 'z'], y: ['x', 'z'], z: ['x', 'y'] };

const MOVES = {
  U:  { axis: 'y', layer: 1, angle: -Math.PI / 2 },
  "U'": { axis: 'y', layer: 1, angle: Math.PI / 2 },
  D:  { axis: 'y', layer: -1, angle: Math.PI / 2 },
  "D'": { axis: 'y', layer: -1, angle: -Math.PI / 2 },
  R:  { axis: 'x', layer: 1, angle: -Math.PI / 2 },
  "R'": { axis: 'x', layer: 1, angle: Math.PI / 2 },
  L:  { axis: 'x', layer: -1, angle: Math.PI / 2 },
  "L'": { axis: 'x', layer: -1, angle: -Math.PI / 2 },
  F:  { axis: 'z', layer: 1, angle: -Math.PI / 2 },
  "F'": { axis: 'z', layer: 1, angle: Math.PI / 2 },
  B:  { axis: 'z', layer: -1, angle: Math.PI / 2 },
  "B'": { axis: 'z', layer: -1, angle: -Math.PI / 2 },
};

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

// ---------- Scene setup ----------

const canvasWrap = document.getElementById('canvas-wrap');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d12);

const camera = new THREE.PerspectiveCamera(45, canvasWrap.clientWidth / canvasWrap.clientHeight, 0.1, 100);
camera.position.set(4.2, 4.0, 5.2);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(canvasWrap.clientWidth, canvasWrap.clientHeight);
canvasWrap.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minDistance = 3.5;
controls.maxDistance = 12;
controls.target.set(0, 0, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.65));
const key = new THREE.DirectionalLight(0xffffff, 0.9);
key.position.set(5, 8, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 0.4);
fill.position.set(-6, -3, -4);
scene.add(fill);

const cubeGroup = new THREE.Group();
scene.add(cubeGroup);

window.addEventListener('resize', () => {
  camera.aspect = canvasWrap.clientWidth / canvasWrap.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(canvasWrap.clientWidth, canvasWrap.clientHeight);
});

// ---------- Cube construction ----------

const bodyGeo = new THREE.BoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE);
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.55, metalness: 0.15 });
const stickerGeo = new THREE.PlaneGeometry(STICKER_SIZE, STICKER_SIZE);

function makeStickerMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.75, metalness: 0.02 });
}

function createSticker(normal) {
  const mesh = new THREE.Mesh(stickerGeo, makeStickerMaterial());
  const n = new THREE.Vector3(...normal);
  mesh.position.copy(n).multiplyScalar(STICKER_OFFSET);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  mesh.userData.localNormal = new THREE.Vector3(0, 0, 1);
  mesh.userData.mark = null;
  mesh.userData.markMesh = null;
  mesh.userData.isSticker = true;
  return mesh;
}

function createCubie(x, y, z) {
  const group = new THREE.Group();
  group.position.set(x * GAP, y * GAP, z * GAP);
  group.userData.gridPos = { x, y, z };
  group.userData.stickers = [];

  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  const pos = { x, y, z };
  for (const f of FACE_DEFS) {
    if (pos[f.axis] === f.dir) {
      const sticker = createSticker(f.normal);
      group.add(sticker);
      group.userData.stickers.push(sticker);
    }
  }
  return group;
}

const cubies = [];
for (let x = -1; x <= 1; x++) {
  for (let y = -1; y <= 1; y++) {
    for (let z = -1; z <= 1; z++) {
      const cubie = createCubie(x, y, z);
      cubeGroup.add(cubie);
      cubies.push(cubie);
    }
  }
}

function getAllStickers() {
  const list = [];
  for (const c of cubies) list.push(...c.userData.stickers);
  return list;
}

// ---------- Mark rendering ----------

function createMarkTexture(mark) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  if (mark === 'X') {
    ctx.strokeStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(30, 30); ctx.lineTo(98, 98);
    ctx.moveTo(98, 30); ctx.lineTo(30, 98);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#3d84ff';
    ctx.beginPath();
    ctx.arc(64, 64, 36, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function placeMark(sticker, mark) {
  sticker.userData.mark = mark;
  const tex = createMarkTexture(mark);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const overlay = new THREE.Mesh(new THREE.PlaneGeometry(STICKER_SIZE * 0.85, STICKER_SIZE * 0.85), mat);
  overlay.position.set(0, 0, 0.004);
  overlay.renderOrder = 1;
  sticker.add(overlay);
  sticker.userData.markMesh = overlay;
}

// ---------- Move engine ----------

let isAnimating = false;

function doMove(moveName) {
  if (isAnimating || gameOver || phase !== 'move') return;
  const move = MOVES[moveName];
  isAnimating = true;
  setMoveButtonsEnabled(false);

  const layerCubies = cubies.filter(c => c.userData.gridPos[move.axis] === move.layer);
  const pivot = new THREE.Group();
  cubeGroup.add(pivot);
  for (const c of layerCubies) pivot.attach(c);

  const axisVec = new THREE.Vector3(
    move.axis === 'x' ? 1 : 0,
    move.axis === 'y' ? 1 : 0,
    move.axis === 'z' ? 1 : 0
  );

  const duration = 300;
  const startTime = performance.now();

  function animate(now) {
    const t = Math.min((now - startTime) / duration, 1);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    pivot.setRotationFromAxisAngle(axisVec, move.angle * eased);
    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      finishMove();
    }
  }
  requestAnimationFrame(animate);

  function finishMove() {
    for (const c of [...layerCubies]) {
      cubeGroup.attach(c);
      c.position.round();
      const v = new THREE.Vector3(c.userData.gridPos.x, c.userData.gridPos.y, c.userData.gridPos.z);
      v.applyAxisAngle(axisVec, move.angle);
      c.userData.gridPos = { x: Math.round(v.x), y: Math.round(v.y), z: Math.round(v.z) };
    }
    cubeGroup.remove(pivot);
    isAnimating = false;
    onMoveComplete();
  }
}

// ---------- Face grid derivation & win checking ----------

function getStickerWorldNormal(sticker) {
  const q = new THREE.Quaternion();
  sticker.getWorldQuaternion(q);
  return sticker.userData.localNormal.clone().applyQuaternion(q).round();
}

function computeFaceGrids() {
  const allStickers = getAllStickers();
  const grids = {};
  for (const face of FACE_DEFS) {
    const key = face.axis + (face.dir > 0 ? '+' : '-');
    const grid = new Array(9).fill(null);
    for (const s of allStickers) {
      const n = getStickerWorldNormal(s);
      if (n[face.axis] !== face.dir) continue;
      const [a1, a2] = OTHER_AXES[face.axis];
      const pos = s.getWorldPosition(new THREE.Vector3());
      const row = Math.round(pos[a1]) + 1;
      const col = Math.round(pos[a2]) + 1;
      grid[row * 3 + col] = s;
    }
    grids[key] = grid;
  }
  return grids;
}

function checkWinForPlayer(grids, mark) {
  for (const key in grids) {
    const grid = grids[key];
    for (const line of LINES) {
      const [a, b, c] = line;
      if (
        grid[a] && grid[b] && grid[c] &&
        grid[a].userData.mark === mark &&
        grid[b].userData.mark === mark &&
        grid[c].userData.mark === mark
      ) {
        return true;
      }
    }
  }
  return false;
}

// ---------- Game state ----------

let currentPlayer = 'X';
let phase = 'place'; // 'place' | 'move'
let gameOver = false;

const bannerEl = document.getElementById('banner');
const moveButtons = Array.from(document.querySelectorAll('.move-btn'));
const modalOverlay = document.getElementById('modal-overlay');
const modalText = document.getElementById('modal-text');
document.getElementById('new-game-btn').addEventListener('click', () => location.reload());

moveButtons.forEach(btn => {
  btn.addEventListener('click', () => doMove(btn.dataset.move));
});

function setMoveButtonsEnabled(enabled) {
  moveButtons.forEach(b => (b.disabled = !enabled));
}

function updateUI() {
  if (gameOver) {
    setMoveButtonsEnabled(false);
    return;
  }
  const playerLabel = currentPlayer === 'X' ? 'Player 1 (X)' : 'Player 2 (O)';
  if (phase === 'place') {
    bannerEl.textContent = `${playerLabel}: click an empty white sticker to place your mark`;
    setMoveButtonsEnabled(false);
  } else {
    bannerEl.textContent = `${playerLabel}: now make exactly one move`;
    setMoveButtonsEnabled(true);
  }
}

function showEndModal(text) {
  modalText.textContent = text;
  modalOverlay.classList.remove('hidden');
}

function onMarkPlaced() {
  phase = 'move';
  updateUI();
}

function onMoveComplete() {
  const grids = computeFaceGrids();
  if (checkWinForPlayer(grids, currentPlayer)) {
    gameOver = true;
    const label = currentPlayer === 'X' ? 'Player 1 (X)' : 'Player 2 (O)';
    bannerEl.textContent = `${label} wins!`;
    showEndModal(`${label} wins!`);
    updateUI();
    return;
  }
  const filled = getAllStickers().every(s => s.userData.mark);
  if (filled) {
    gameOver = true;
    bannerEl.textContent = "It's a draw!";
    showEndModal("It's a draw!");
    updateUI();
    return;
  }
  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  phase = 'place';
  updateUI();
}

// ---------- Sticker click-to-place (drag-distance gated so it doesn't fight OrbitControls) ----------

const raycaster = new THREE.Raycaster();
let pointerDownPos = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!pointerDownPos) return;
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  pointerDownPos = null;
  if (dist < 5) handleStickerClick(e);
});

function handleStickerClick(e) {
  if (phase !== 'place' || isAnimating || gameOver) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const intersects = raycaster.intersectObjects(getAllStickers(), false);
  if (intersects.length === 0) return;
  const sticker = intersects[0].object;
  if (sticker.userData.mark) return;
  placeMark(sticker, currentPlayer);
  onMarkPlaced();
}

// ---------- Render loop ----------

function animateLoop() {
  requestAnimationFrame(animateLoop);
  controls.update();
  renderer.render(scene, camera);
}
animateLoop();

updateUI();

window.__debug = {
  scene, camera, renderer, cubies, controls,
  computeFaceGrids, getAllStickers, doMove,
  getState: () => ({ currentPlayer, phase, gameOver }),
  projectSticker: (sticker) => {
    const pos = sticker.getWorldPosition(new THREE.Vector3());
    pos.project(camera);
    const rect = renderer.domElement.getBoundingClientRect();
    return {
      x: rect.left + (pos.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-pos.y * 0.5 + 0.5) * rect.height,
    };
  },
};
