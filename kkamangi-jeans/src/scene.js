import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","NanumGothic","Gothic A1",sans-serif';
const DEMO = new URLSearchParams(location.search).has('demo');
// ---- compatibility / device profile ----
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) { // Safari < 16, old WebViews
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Array.isArray(r) ? r[0] : (r || 0); r = Math.max(0, Math.min(r, w / 2, h / 2));
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
}
const UA = navigator.userAgent || '';
const LOW = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad|iPod|Mobile/i.test(UA); // phones/tablets: lighter rendering
const kkFail = (why, err) => { try { console.warn('kkamangi fallback:', why, err || ''); } catch (_) {} if (window.__kkFail) window.__kkFail(why); };
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
let seed = 7; const srnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---------------- renderer / scene ----------------
const PR = Math.min(window.devicePixelRatio || 1, LOW ? 1.5 : 2); // never above 2 (1.5 on phones for mid-range GPUs)
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: !(LOW && PR > 1.4), powerPreference: 'high-performance', preserveDrawingBuffer: DEMO });
  if (!renderer.getContext()) throw new Error('no webgl context');
} catch (err) { kkFail('webgl', err); throw err; }
renderer.setPixelRatio(PR);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = LOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('app').appendChild(renderer.domElement);
const cv = renderer.domElement;
let ctxLost = false, ctxTimer = 0;
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ctxLost = true; if (window.__kkNotice) window.__kkNotice('화면을 다시 불러오는 중이에요… 잠시만 기다려 주세요 🐰'); clearTimeout(ctxTimer); ctxTimer = setTimeout(() => { if (ctxLost && window.__kkNotice) window.__kkNotice('화면이 멈췄어요. 아래 버튼으로 새로고침해 주세요.', true); }, 4000); }, false);
cv.addEventListener('webglcontextrestored', () => { ctxLost = false; clearTimeout(ctxTimer); if (window.__kkNotice) window.__kkNotice(''); }, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f3e6d8');
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.03, 40);

// ---------------- helpers ----------------
function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = LOW ? 2 : 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.userData.canvas = c; t.userData.ctx = g;
  return t;
}
function mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o }); }
function add(geo, material, { pos = [0, 0, 0], rot = [0, 0, 0], scale = null, parent = scene, cast = true, recv = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos); m.rotation.set(...rot);
  if (scale) { Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale); }
  m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m;
}
const rbox = (w, h, d, r = 0.02, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));

// ---------------- textures ----------------
const woodFloorTex = canvasTex(1024, 1024, (g, w, h) => {
  const rows = 8; const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -srnd() * 300;
    while (x < w) {
      const len = 260 + srnd() * 260; const l = 78 + srnd() * 8;
      g.fillStyle = 'hsl(' + (30 + srnd() * 6) + ',45%,' + l + '%)';
      g.fillRect(x, r * rh, len, rh);
      for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(150,100,60,' + (0.05 + srnd() * 0.07) + ')'; g.lineWidth = 1 + srnd() * 2; const yy = r * rh + srnd() * rh; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + len * 0.3, yy + rnd(-6, 6), x + len * 0.6, yy + rnd(-6, 6), x + len, yy + rnd(-4, 4)); g.stroke(); }
      g.fillStyle = 'rgba(120,80,50,0.35)'; g.fillRect(x, r * rh, 3, rh);
      x += len;
    }
    g.fillStyle = 'rgba(120,80,50,0.3)'; g.fillRect(0, r * rh, w, 3);
  }
}, { repeat: [3, 3] });
const lightWoodTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#ecd3ad'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 90; k++) { g.strokeStyle = 'rgba(170,120,70,' + rnd(0.04, 0.12) + ')'; g.lineWidth = rnd(1, 3); const y = rnd(0, h); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd(-10, 10), w * 0.7, y + rnd(-10, 10), w, y + rnd(-6, 6)); g.stroke(); }
});
const wallTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#f4e6d2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = i * 64 + (j % 2) * 32 + 32, y = j * 64 + 32;
    g.fillStyle = 'rgba(255,190,190,0.28)'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
  for (let i = 0; i < 6000; i++) { g.fillStyle = 'rgba(160,120,80,' + rnd(0.01, 0.04) + ')'; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); }
}, { repeat: [4, 2] });

// fur
const furMap = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#3d3d45'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) {
    const x = rnd(0, w), y = rnd(0, h), a = rnd(0, Math.PI * 2), len = rnd(2, 7);
    g.strokeStyle = Math.random() < 0.55 ? 'rgba(22,22,26,0.55)' : 'rgba(120,120,132,0.35)';
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
}, { repeat: [3, 3] });
const furBump = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 22000; i++) { const x = rnd(0, w), y = rnd(0, h), a = rnd(0, Math.PI * 2), len = rnd(2, 8); g.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255' : '0,0,0') + ',0.4)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); }
}, { srgb: false, repeat: [3, 3] });
function strands(g, w, h, n, holeFn) {
  for (let i = 0; i < n; i++) {
    const x = rnd(0, w), y = rnd(0, h);
    if (holeFn && holeFn(x, y)) continue;
    const a = rnd(0, Math.PI * 2), len = rnd(2, 6);
    g.strokeStyle = Math.random() < 0.5 ? 'rgba(70,70,80,1)' : 'rgba(115,115,128,1)';
    g.lineWidth = rnd(1, 2.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
}
const shellTex = canvasTex(512, 512, (g, w, h) => strands(g, w, h, 9000), { repeat: [3, 3] });
// head shell with a hole where the face opening is (sphere uv: u=phi/2pi, canvas y = theta/pi)
const HOLE = { cx: 0.25, cy: 0.522, rx: 0.106, ry: 0.15 };
const headShellTex = canvasTex(1024, 1024, (g, w, h) => strands(g, w, h, 52000, (x, y) => {
  const dx = (x / w - HOLE.cx) / HOLE.rx, dy = (y / h - HOLE.cy) / HOLE.ry; return dx * dx + dy * dy < 1;
}));
const furMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: furMap, bumpMap: furBump, bumpScale: 2.0, roughness: 1, sheen: 1, sheenColor: new THREE.Color('#a8a8b8'), sheenRoughness: 0.4 });
const SHELLS = 5;
const shellMats = (tex) => Array.from({ length: SHELLS }, (_, i) => new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 1, opacity: 0.95 - i * 0.16 }));
const bodyShellMats = shellMats(shellTex), headShellMats = shellMats(headShellTex);
function furry(m, mats = bodyShellMats, step = 0.016) {
  mats.forEach((sm, i) => { const s = new THREE.Mesh(m.geometry, sm); s.scale.setScalar(1 + step * (i + 1)); s.receiveShadow = true; s.renderOrder = 2 + i; m.add(s); });
  return m;
}

// ---------------- lights ----------------
scene.add(new THREE.HemisphereLight('#fff6ea', '#d8b894', 0.85));
scene.add(new THREE.AmbientLight('#ffe9d6', 0.25));
const sun = new THREE.DirectionalLight('#fff1d6', 2.6);
sun.position.set(-7, 4.6, -0.2); sun.target.position.set(0.2, 0, -1.2);
sun.castShadow = true; sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const fill = new THREE.PointLight('#ffd9b0', 6, 9, 1.6); fill.position.set(0.8, 2.4, 0.6); scene.add(fill);
const front = new THREE.DirectionalLight('#ffffff', 0.55); front.position.set(1.5, 2, 4); scene.add(front);

// ---------------- room ----------------
const RX = 3.2, BZ = -2.5, H = 2.8;
const floor = add(new THREE.PlaneGeometry(2 * RX, 6.5), mat('#ffffff', { map: woodFloorTex, roughness: 0.6 }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0, 0.75], cast: false });
const wallMat = mat('#ffffff', { map: wallTex, roughness: 0.95 });
add(new THREE.PlaneGeometry(2 * RX, H), wallMat, { pos: [0, H / 2, BZ], cast: false });
add(new THREE.PlaneGeometry(6.5, H), mat('#f7e3dc', { roughness: 0.95 }), { pos: [RX, H / 2, 0.75], rot: [0, -Math.PI / 2, 0], cast: false });
add(new THREE.PlaneGeometry(2 * RX, 6.5), mat('#fbf4ec'), { pos: [0, H, 0.75], rot: [Math.PI / 2, 0, 0], cast: false });
// skirting
add(new THREE.BoxGeometry(2 * RX, 0.08, 0.02), mat('#fffaf3'), { pos: [0, 0.04, BZ + 0.01] });
// left wall with window hole (z from -1.7 to 0.1, y from 0.85 to 2.25)
const LW = mat('#f9e7e4', { roughness: 0.95 });
const WZ0 = -1.75, WZ1 = 0.15, WY0 = 0.85, WY1 = 2.25;
const lwPiece = (z0, z1, y0, y1) => add(new THREE.BoxGeometry(0.08, y1 - y0, z1 - z0), LW, { pos: [-RX - 0.04, (y0 + y1) / 2, (z0 + z1) / 2] });
lwPiece(BZ, 4, 0, WY0); lwPiece(BZ, 4, WY1, H); lwPiece(BZ, WZ0, WY0, WY1); lwPiece(WZ1, 4, WY0, WY1);
const frameM = mat('#ffffff', { roughness: 0.5 });
add(new THREE.BoxGeometry(0.12, 0.05, WZ1 - WZ0 + 0.12), frameM, { pos: [-RX + 0.02, WY0, (WZ0 + WZ1) / 2] });
add(new THREE.BoxGeometry(0.1, 0.05, WZ1 - WZ0 + 0.1), frameM, { pos: [-RX, WY1, (WZ0 + WZ1) / 2] });
add(new THREE.BoxGeometry(0.1, WY1 - WY0, 0.05), frameM, { pos: [-RX, (WY0 + WY1) / 2, WZ0] });
add(new THREE.BoxGeometry(0.1, WY1 - WY0, 0.05), frameM, { pos: [-RX, (WY0 + WY1) / 2, WZ1] });
add(new THREE.BoxGeometry(0.06, WY1 - WY0, 0.035), frameM, { pos: [-RX, (WY0 + WY1) / 2, (WZ0 + WZ1) / 2] });
add(new THREE.BoxGeometry(0.06, 0.035, WZ1 - WZ0), frameM, { pos: [-RX, (WY0 + WY1) / 2 + 0.1, (WZ0 + WZ1) / 2] });
const skyTex = canvasTex(512, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfe3ff'); gr.addColorStop(0.7, '#fff6e0'); gr.addColorStop(1, '#fff1d0');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.9)'; for (const [x, y, r] of [[120, 120, 40], [160, 110, 50], [210, 125, 38], [380, 90, 34], [420, 80, 44]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = '#b9dca6'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(i * 40 + rnd(-8, 8), h - 40 + rnd(-20, 10), rnd(40, 70), 0, 7); g.fill(); }
});
add(new THREE.PlaneGeometry(4, 2.6), new THREE.MeshBasicMaterial({ map: skyTex }), { pos: [-RX - 1.2, 1.55, (WZ0 + WZ1) / 2], rot: [0, Math.PI / 2, 0], cast: false, recv: false });
// sheer curtains
function curtain(z0, z1, open) {
  const geo = new THREE.PlaneGeometry(z1 - z0, 1.75, 40, 10);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 38) * 0.025 * (1 + (0.9 - y) * 0.2)); }
  geo.computeVertexNormals();
  const m = add(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 1, emissive: '#fff3e6', emissiveIntensity: 0.35, depthWrite: false }), { pos: [-RX + 0.1, 1.5, (z0 + z1) / 2], rot: [0, Math.PI / 2, 0], cast: false });
  return m;
}
curtain(WZ0 - 0.25, WZ0 + 0.45); curtain(WZ1 - 0.45, WZ1 + 0.25);
add(new THREE.CylinderGeometry(0.015, 0.015, WZ1 - WZ0 + 0.8, 12), mat('#f2d3b0'), { pos: [-RX + 0.1, 2.42, (WZ0 + WZ1) / 2], rot: [Math.PI / 2, 0, 0] });
// sunbeam
const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,200,0.0)'); gr.addColorStop(0.3, 'rgba(255,240,200,0.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
for (let i = 0; i < 3; i++) {
  const b = add(new THREE.PlaneGeometry(0.55, 3.2), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), { pos: [-2.1, 1.0, -1.2 + i * 0.55], rot: [0, Math.PI / 2, -0.95], cast: false, recv: false });
}

// rug (pastel rainbow)
const rugTex = canvasTex(1024, 560, (g, w, h) => {
  const cols = ['#f9b8c4', '#fcd0a8', '#fde9a0', '#c4ecc6', '#bfe0f6', '#d8c8f2', '#fff7ee'];
  const cx = w / 2, cy = h - 20; let r = 490;
  g.fillStyle = 'rgba(255,255,255,0.9)';
  cols.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.lineTo(cx + r, cy + 20); g.lineTo(cx - r, cy + 20); g.fill(); r -= 70; });
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; r = 490; for (let i = 0; i < 7; i++) { g.setLineDash([10, 8]); g.beginPath(); g.arc(cx, cy, r - 6, Math.PI, 0); g.stroke(); r -= 70; }
});
add(new THREE.PlaneGeometry(2.3, 1.26), mat('#ffffff', { map: rugTex, transparent: true, alphaTest: 0.5, roughness: 1 }), { pos: [0.55, 0.006, -0.55], rot: [-Math.PI / 2, 0, 0], cast: false });

// desk
const DESK = { x: -0.5, z: -2.12, w: 1.55, d: 0.66, h: 0.74 };
const deskWood = mat('#ffffff', { map: lightWoodTex, roughness: 0.55 });
add(rbox(DESK.w, 0.045, DESK.d, 0.015), deskWood, { pos: [DESK.x, DESK.h - 0.0225, DESK.z] });
for (const sx of [1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.05, DESK.h - 0.045, 0.05), deskWood, { pos: [DESK.x + sx * (DESK.w / 2 - 0.06), (DESK.h - 0.045) / 2, DESK.z + sz * (DESK.d / 2 - 0.06)] });
const cab = add(rbox(0.42, DESK.h - 0.05, DESK.d - 0.06, 0.015), mat('#fff6f0'), { pos: [DESK.x - DESK.w / 2 + 0.24, (DESK.h - 0.05) / 2, DESK.z] });
for (let i = 0; i < 3; i++) {
  const y = 0.13 + i * 0.22;
  add(rbox(0.38, 0.19, 0.02, 0.008), mat(['#ffd6dc', '#fff0b8', '#d6f0e0'][i]), { pos: [DESK.x - DESK.w / 2 + 0.24, y, DESK.z + DESK.d / 2 - 0.025] });
  add(new THREE.SphereGeometry(0.018, 16, 12), mat('#e8b86a', { metalness: 0.5, roughness: 0.3 }), { pos: [DESK.x - DESK.w / 2 + 0.24, y, DESK.z + DESK.d / 2 - 0.005] });
}
const TOP = DESK.h;
// pen cup
const cup = add(new THREE.CylinderGeometry(0.045, 0.04, 0.11, 24), mat('#bfe6d6'), { pos: [-1.1, TOP + 0.055, -2.3] });
['#ff9eb5', '#ffd60a', '#8ecdf2', '#b9a4f0', '#9be0a8'].forEach((c, i) => {
  const a = i / 5 * Math.PI * 2;
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.17, 8), mat(c), { pos: [-1.1 + Math.cos(a) * 0.018, TOP + 0.12, -2.3 + Math.sin(a) * 0.018], rot: [Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15] });
});
// notebook
const nb = new THREE.Group(); nb.position.set(-1.0, TOP, -1.98); nb.rotation.y = 0.35; scene.add(nb);
add(rbox(0.17, 0.012, 0.23, 0.004), mat('#ffb7c8'), { pos: [0, 0.006, 0], parent: nb });
add(new THREE.BoxGeometry(0.16, 0.01, 0.225), mat('#fffdf6'), { pos: [0.004, 0.0065, 0], parent: nb });
add(rbox(0.17, 0.004, 0.23, 0.002), mat('#ffb7c8'), { pos: [0, 0.014, 0], parent: nb });
const nbLabel = canvasTex(256, 340, (g, w, h) => { g.fillStyle = '#ffb7c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(40, 90, 176, 80, 14); g.fill(); g.fillStyle = '#d35b7d'; g.font = 'bold 34px ' + FONT; g.textAlign = 'center'; g.fillText('치수 노트', 128, 143); g.font = '44px ' + FONT; g.fillText('♡', 128, 250); });
add(new THREE.PlaneGeometry(0.168, 0.228), mat('#ffffff', { map: nbLabel }), { pos: [0, 0.0165, 0], rot: [-Math.PI / 2, 0, 0], parent: nb, cast: false });

// laptop
const lap = new THREE.Group(); lap.position.set(-0.55, TOP, -2.13); lap.rotation.y = 0.08; scene.add(lap);
const black = mat('#1e1f24', { roughness: 0.45, metalness: 0.3 });
add(rbox(0.6, 0.022, 0.4, 0.008), black, { pos: [0, 0.011, 0], parent: lap });
const kbTex = canvasTex(600, 400, (g, w, h) => {
  g.fillStyle = '#26272d'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a3b43';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) g.fillRect(28 + c * 39, 30 + r * 38, 33, 32);
  g.fillRect(150, 30 + 5 * 38, 300, 32);
  g.fillStyle = '#34353c'; g.beginPath(); g.roundRect(210, 268, 180, 112, 10); g.fill();
});
add(new THREE.PlaneGeometry(0.58, 0.38), mat('#ffffff', { map: kbTex, roughness: 0.6 }), { pos: [0, 0.0225, 0], rot: [-Math.PI / 2, 0, 0], parent: lap, cast: false });
const lid = new THREE.Group(); lid.position.set(0, 0.02, -0.195); lid.rotation.x = -0.26; lap.add(lid);
add(rbox(0.6, 0.39, 0.014, 0.006), black, { pos: [0, 0.195, 0], parent: lid });
const SCR_W = 1024, SCR_H = 640;
const scrTex = canvasTex(SCR_W, SCR_H, () => { });
const screenMesh = add(new THREE.PlaneGeometry(0.56, 0.35), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }), { pos: [0, 0.198, 0.0075], parent: lid, cast: false, recv: false });
const glow = new THREE.PointLight('#cfe4ff', 0.7, 1.4, 2); glow.position.set(0, 0.2, 0.25); lid.add(glow);
// mouse pad + mouse
const padTex = canvasTex(440, 360, (g, w, h) => {
  g.fillStyle = '#ffe1ea'; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.setLineDash([14, 10]); g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 30); g.stroke();
  g.setLineDash([]); g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 30px ' + FONT; g.textAlign = 'center'; g.fillText('마우스 패드', w / 2, h - 34);
  g.fillStyle = 'rgba(255,160,185,0.55)'; for (const [x, y] of [[60, 60], [380, 70], [70, 280], [370, 270]]) { g.font = '40px ' + FONT; g.fillText('♥', x, y + 12); }
});
const padMesh = add(new THREE.PlaneGeometry(0.24, 0.19), mat('#ffffff', { map: padTex, transparent: true, alphaTest: 0.4, roughness: 0.9 }), { pos: [-0.02, TOP + 0.002, -1.99], rot: [-Math.PI / 2, 0, 0], cast: false });
padMesh.rotation.z = 0.0;
const mouseObj = new THREE.Group(); scene.add(mouseObj);
add(new THREE.SphereGeometry(1, 32, 20), mat('#fdf7f9', { roughness: 0.35 }), { scale: [0.034, 0.02, 0.054], pos: [0, 0.012, 0], parent: mouseObj });
add(new THREE.BoxGeometry(0.002, 0.004, 0.035), mat('#d9c9cf'), { pos: [0, 0.03, -0.02], parent: mouseObj, cast: false });
add(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12), mat('#ff9eb5'), { pos: [0, 0.03, -0.022], rot: [0, 0, Math.PI / 2], parent: mouseObj, cast: false });
mouseObj.position.set(-0.0, TOP + 0.003, -1.98);
const mouseTarget = mouseObj.position.clone();

// wall shelves
const shelfM = mat('#ffffff', { map: lightWoodTex, roughness: 0.6 });
const SH = [1.42, 1.86];
for (const y of SH) {
  add(rbox(1.35, 0.03, 0.22, 0.008), shelfM, { pos: [-0.55, y, BZ + 0.11] });
  for (const sx of [-0.5, 0.5]) add(new THREE.BoxGeometry(0.02, 0.08, 0.12), mat('#f3f0ea'), { pos: [-0.55 + sx * 1.1, y - 0.055, BZ + 0.07] });
}
function plant(x, y, z, potCol, kind) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  add(new THREE.CylinderGeometry(0.055, 0.042, 0.09, 20), mat(potCol), { pos: [0, 0.045, 0], parent: g });
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 20), mat('#7a5a40'), { pos: [0, 0.085, 0], parent: g });
  const leaf = mat(kind ? '#8fd19e' : '#6fbf86', { roughness: 0.7 });
  if (kind === 1) { // cactus
    add(new THREE.CapsuleGeometry(0.03, 0.08, 6, 12), leaf, { pos: [0, 0.15, 0], parent: g });
    add(new THREE.CapsuleGeometry(0.015, 0.03, 6, 10), leaf, { pos: [0.035, 0.16, 0], rot: [0, 0, -0.8], parent: g });
    add(new THREE.SphereGeometry(0.012, 10, 8), mat('#ff9eb5'), { pos: [0, 0.205, 0], parent: g });
  } else {
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; add(new THREE.SphereGeometry(0.04, 14, 10), leaf, { pos: [Math.cos(a) * 0.035, 0.12 + (i % 2) * 0.03, Math.sin(a) * 0.035], scale: [1, 1.5, 0.6], rot: [0, -a, Math.cos(a) * 0.4], parent: g }); }
  }
  return g;
}
function teddy(x, y, z, col, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
  const m = mat(col, { roughness: 1 }); const lm = mat('#f6e1c4', { roughness: 1 });
  add(new THREE.SphereGeometry(0.05, 20, 16), m, { pos: [0, 0.05, 0], scale: [1, 1.05, 0.9], parent: g });
  add(new THREE.SphereGeometry(0.045, 20, 16), m, { pos: [0, 0.13, 0], parent: g });
  for (const sx of [-1, 1]) {
    add(new THREE.SphereGeometry(0.017, 12, 10), m, { pos: [sx * 0.035, 0.168, 0], parent: g });
    add(new THREE.SphereGeometry(0.018, 12, 10), m, { pos: [sx * 0.04, 0.012, 0.025], parent: g });
    add(new THREE.SphereGeometry(0.016, 12, 10), m, { pos: [sx * 0.05, 0.07, 0.01], parent: g });
    add(new THREE.SphereGeometry(0.005, 8, 6), mat('#222'), { pos: [sx * 0.016, 0.14, 0.041], parent: g });
  }
  add(new THREE.SphereGeometry(0.018, 12, 10), lm, { pos: [0, 0.122, 0.038], scale: [1.2, 0.9, 0.8], parent: g });
  add(new THREE.SphereGeometry(0.006, 8, 6), mat('#3a2a20'), { pos: [0, 0.127, 0.052], parent: g });
  add(new THREE.SphereGeometry(0.03, 14, 10), lm, { pos: [0, 0.05, 0.03], scale: [1, 1, 0.5], parent: g });
  return g;
}
function bunnyFig(x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
  const m = mat('#fffafa', { roughness: 0.6 });
  add(new THREE.SphereGeometry(0.045, 20, 16), m, { pos: [0, 0.045, 0], parent: g });
  add(new THREE.SphereGeometry(0.04, 20, 16), m, { pos: [0, 0.115, 0.005], parent: g });
  for (const sx of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.012, 0.06, 6, 10), m, { pos: [sx * 0.018, 0.19, 0], rot: [0, 0, -sx * 0.15], parent: g });
    add(new THREE.CapsuleGeometry(0.006, 0.045, 6, 10), mat('#ffc4d2'), { pos: [sx * 0.018, 0.19, 0.008], rot: [0, 0, -sx * 0.15], parent: g });
    add(new THREE.SphereGeometry(0.005, 8, 6), mat('#222'), { pos: [sx * 0.015, 0.12, 0.04], parent: g });
    add(new THREE.SphereGeometry(0.008, 8, 6), mat('#ffb7c8'), { pos: [sx * 0.025, 0.108, 0.036], parent: g, cast: false });
  }
  return g;
}
const sz = BZ + 0.11;
plant(-1.1, SH[0] + 0.015, sz, '#ffd6dc'); bunnyFig(-0.82, SH[0] + 0.015, sz, 1.1); teddy(-0.5, SH[0] + 0.015, sz, '#c99a6e'); plant(-0.2, SH[0] + 0.015, sz, '#cfe8ff', 1);
teddy(-1.05, SH[1] + 0.015, sz, '#e8c4a0', 0.95); plant(-0.72, SH[1] + 0.015, sz, '#fff0b8'); teddy(-0.4, SH[1] + 0.015, sz, '#f5b8c6', 0.9);
// books on top shelf
['#bfe0f6', '#ffd6dc', '#fde9a0', '#d8c8f2'].forEach((c, i) => add(rbox(0.03, 0.16 - i * 0.012, 0.13, 0.005), mat(c), { pos: [-0.08 + i * 0.033, SH[1] + 0.015 + (0.16 - i * 0.012) / 2, sz] }));

// framed bunny pictures
function frame(x, y, w, h, bg, seedA) {
  const t = canvasTex(256, Math.round(256 * h / w), (g, W, Hh) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
    const cx = W / 2, cy = Hh * 0.58;
    g.fillStyle = '#ffffff'; g.strokeStyle = '#5b4a46'; g.lineWidth = 4;
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(cx + sx * 22, cy - 70, 14, 42, sx * 0.15, 0, 7); g.fill(); g.stroke(); }
    g.beginPath(); g.ellipse(cx, cy, 52, 46, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#5b4a46'; g.beginPath(); g.arc(cx - 18, cy - 4, 5, 0, 7); g.arc(cx + 18, cy - 4, 5, 0, 7); g.fill();
    g.fillStyle = '#ffb7c8'; g.beginPath(); g.arc(cx - 30, cy + 10, 8, 0, 7); g.arc(cx + 30, cy + 10, 8, 0, 7); g.fill();
    g.strokeStyle = '#5b4a46'; g.beginPath(); g.moveTo(cx - 6, cy + 10); g.quadraticCurveTo(cx, cy + 16, cx + 6, cy + 10); g.stroke();
    g.fillStyle = seedA; g.font = '28px ' + FONT; g.textAlign = 'center'; g.fillText('♥', W * 0.82, Hh * 0.2);
  });
  add(rbox(w + 0.04, h + 0.04, 0.025, 0.006), mat('#fffaf2', { roughness: 0.5 }), { pos: [x, y, BZ + 0.015] });
  add(new THREE.PlaneGeometry(w, h), mat('#ffffff', { map: t, roughness: 0.9 }), { pos: [x, y, BZ + 0.029], cast: false });
}
frame(0.55, 1.62, 0.3, 0.38, '#ffe4ea', '#ff7aa0'); frame(1.95, 1.78, 0.34, 0.28, '#e3f2ff', '#ffb000'); frame(2.55, 1.68, 0.26, 0.32, '#fff3c4', '#ff7aa0');

// bed
const BED = { x: 2.38, z: -1.45, w: 1.4, l: 2.05 };
add(rbox(BED.w, 0.28, BED.l, 0.03), mat('#ffffff', { map: lightWoodTex }), { pos: [BED.x, 0.14, BED.z] });
add(rbox(BED.w + 0.04, 0.85, 0.07, 0.03), mat('#ffffff', { map: lightWoodTex }), { pos: [BED.x, 0.55, BZ + 0.04] });
add(rbox(BED.w - 0.06, 0.2, BED.l - 0.08, 0.06), mat('#fffaf2', { roughness: 1 }), { pos: [BED.x, 0.37, BED.z + 0.02] });
const blanketTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ffd3dc'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { if ((i + j) % 2) g.fillRect(i * 64, j * 64, 64, 64); } g.fillStyle = 'rgba(255,170,190,0.6)'; g.font = '36px ' + FONT; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) g.fillText('♥', i * 64 + 16, j * 64 + 44); });
add(rbox(BED.w + 0.02, 0.1, 1.35, 0.05), mat('#ffffff', { map: blanketTex, roughness: 1 }), { pos: [BED.x, 0.47, BED.z + 0.36] });
add(rbox(BED.w + 0.02, 0.06, 0.18, 0.03), mat('#fff6e8', { roughness: 1 }), { pos: [BED.x, 0.5, BED.z - 0.28] });
for (const sx of [-0.32, 0.32]) add(new THREE.SphereGeometry(0.3, 28, 18), mat('#fff3dc', { roughness: 1 }), { pos: [BED.x + sx, 0.53, BZ + 0.32], scale: [1, 0.36, 0.55], rot: [0.25, 0, 0] });
teddy(BED.x + 0.0, 0.52, BZ + 0.6, '#d8a878', 1.9);

// string garland
const gpts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; gpts.push(new THREE.Vector3(-2.9 + t * 5.8, 2.5 - Math.sin(t * Math.PI * 2) ** 2 * 0.18, BZ + 0.03)); }
const gcurve = new THREE.CatmullRomCurve3(gpts);
add(new THREE.TubeGeometry(gcurve, 120, 0.004, 6), mat('#c9a98a'), { cast: false });
const flagCols = ['#ffb7c8', '#fde9a0', '#c4ecc6', '#bfe0f6', '#d8c8f2', '#fcd0a8'];
for (let i = 1; i < 26; i++) {
  const p = gcurve.getPoint(i / 26);
  if (i % 2) {
    const tri = new THREE.Shape(); tri.moveTo(-0.055, 0); tri.lineTo(0.055, 0); tri.lineTo(0, -0.12); tri.closePath();
    add(new THREE.ShapeGeometry(tri), mat(flagCols[i % 6], { side: THREE.DoubleSide, roughness: 1 }), { pos: [p.x, p.y, p.z + 0.008], cast: false });
  } else add(new THREE.SphereGeometry(0.022, 12, 10), new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffd27a', emissiveIntensity: 1.6 }), { pos: [p.x, p.y - 0.03, p.z + 0.02], cast: false });
}
// garland over the window too
// ---------------- 까망이 ----------------
const kk = new THREE.Group(); kk.position.set(0.74, 0, -1.36); kk.rotation.y = -0.32; kk.scale.setScalar(0.72); scene.add(kk);
const bodyPivot = new THREE.Group(); kk.add(bodyPivot);
const legs = [-1, 1].map(s => furry(add(new THREE.CapsuleGeometry(0.105, 0.09, 8, 18), furMat, { pos: [s * 0.13, 0.15, 0.02], parent: bodyPivot })));
const body = furry(add(new THREE.SphereGeometry(1, 48, 32), furMat, { pos: [0, 0.45, 0], scale: [0.33, 0.34, 0.3], parent: bodyPivot }), bodyShellMats, 0.024);
// v2: 배 위의 흰 천(belly band) 제거 — 배는 털 그대로
// head
const headPivot = new THREE.Group(); headPivot.position.set(0, 0.76, 0); bodyPivot.add(headPivot);
const head = add(new THREE.SphereGeometry(1, 64, 40), furMat, { pos: [0, 0.31, 0], scale: [0.41, 0.37, 0.38], parent: headPivot });
furry(head, headShellMats, 0.015);
// face panel
const FACE_W = 820, FACE_H = 512;
const faceTex = canvasTex(FACE_W, FACE_H, () => { });
const facePanel = new THREE.Mesh(new THREE.SphereGeometry(1.006, 64, 40, Math.PI / 2 - 0.75, 1.5, Math.PI / 2 - 0.45, 1.05), new THREE.MeshStandardMaterial({ map: faceTex, alphaTest: 0.5, roughness: 0.95 }));
head.add(facePanel);
const feltNoise = []; for (let i = 0; i < 4000; i++) feltNoise.push([Math.random() * FACE_W, Math.random() * FACE_H, Math.random()]);
function drawFace(mood) {
  const g = faceTex.userData.ctx, w = FACE_W, h = FACE_H;
  g.clearRect(0, 0, w, h);
  g.save(); g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.475, h * 0.47, 0, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#f4ebd9'; g.fillRect(0, 0, w, h);
  for (const [x, y, v] of feltNoise) { g.fillStyle = v < 0.5 ? 'rgba(200,185,160,0.18)' : 'rgba(255,255,255,0.35)'; g.fillRect(x, y, 3, 3); }
  const rg = g.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.55); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(90,70,50,0.35)');
  g.fillStyle = rg; g.fillRect(0, 0, w, h);
  g.restore();
  const ex = [w * 0.37, w * 0.63], ey = h * 0.47;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#151515'; g.fillStyle = '#151515';
  // blush
  g.fillStyle = mood === 'fit' ? 'rgba(255,140,165,0.55)' : 'rgba(255,150,170,0.32)';
  for (const x of [w * 0.27, w * 0.73]) { g.beginPath(); g.ellipse(x, h * 0.62, 34, 18, 0, 0, 7); g.fill(); }
  if (mood === 'fit') {
    g.lineWidth = 20;
    for (const x of ex) { g.beginPath(); g.moveTo(x - 38, ey + 14); g.quadraticCurveTo(x, ey - 46, x + 38, ey + 14); g.stroke(); }
    g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2 - 34, h * 0.66); g.quadraticCurveTo(w / 2 - 17, h * 0.73, w / 2, h * 0.665); g.quadraticCurveTo(w / 2 + 17, h * 0.73, w / 2 + 34, h * 0.66); g.stroke();
    g.fillStyle = '#ffd60a'; drawSparkle(g, w * 0.83, h * 0.24, 22); drawSparkle(g, w * 0.17, h * 0.3, 15);
  } else {
    g.lineWidth = 22;
    // left eye ">", right eye "<"
    g.beginPath(); g.moveTo(ex[0] - 38, ey - 32); g.lineTo(ex[0] + 30, ey); g.lineTo(ex[0] - 38, ey + 32); g.stroke();
    g.beginPath(); g.moveTo(ex[1] + 38, ey - 32); g.lineTo(ex[1] - 30, ey); g.lineTo(ex[1] + 38, ey + 32); g.stroke();
    // worried brows (inner ends up)
    g.lineWidth = 9;
    g.beginPath(); g.moveTo(ex[0] - 40, ey - 62); g.lineTo(ex[0] + 18, ey - 82); g.stroke();
    g.beginPath(); g.moveTo(ex[1] + 40, ey - 62); g.lineTo(ex[1] - 18, ey - 82); g.stroke();
    // wavy frown
    g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2 - 36, h * 0.7);
    for (let i = 1; i <= 4; i++) g.quadraticCurveTo(w / 2 - 36 + (i - 0.5) * 18, h * 0.7 + (i % 2 ? -12 : 12) - 4, w / 2 - 36 + i * 18, h * 0.7 - (i === 2 ? 3 : 0));
    g.stroke();
    // sweat drop
    const sx = w * 0.82, sy = h * 0.28;
    const gr = g.createLinearGradient(sx, sy - 40, sx, sy + 40); gr.addColorStop(0, '#d6f1ff'); gr.addColorStop(1, '#7cc8f2');
    g.fillStyle = gr; g.strokeStyle = '#4a9ccc'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(sx, sy - 46); g.bezierCurveTo(sx + 10, sy - 18, sx + 32, sy + 4, sx + 30, sy + 22); g.arc(sx, sy + 20, 30, 0, Math.PI); g.bezierCurveTo(sx - 32, sy + 4, sx - 10, sy - 18, sx, sy - 46); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(sx - 10, sy + 12, 6, 11, 0.3, 0, 7); g.fill();
  }
  faceTex.needsUpdate = true;
}
function drawSparkle(g, x, y, r) { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
// ears
const ears = [-1, 1].map(s => {
  const p = new THREE.Group(); p.position.set(s * 0.155, 0.6, -0.03); headPivot.add(p);
  const e = furry(add(new THREE.CapsuleGeometry(0.088, 0.25, 8, 18), furMat, { pos: [0, 0.19, 0], scale: [1, 1, 0.8], parent: p }));
  p.userData.side = s; return p;
});
// arms (reach to the front of the waist to hold the tape)
const WAIST_Y = 0.47;
function arm(side) {
  const sh = new THREE.Vector3(side * 0.27, 0.62, 0.02);
  const pawT = new THREE.Vector3(side * 0.075, WAIST_Y + 0.01, 0.335);
  const dir = pawT.clone().sub(sh); const len = dir.length(); dir.normalize();
  const p = new THREE.Group(); p.position.copy(sh); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); bodyPivot.add(p);
  furry(add(new THREE.CapsuleGeometry(0.07, Math.max(0.02, len - 0.14), 8, 16), furMat, { pos: [0, -len / 2 + 0.02, 0], parent: p }));
  furry(add(new THREE.SphereGeometry(0.082, 24, 16), furMat, { pos: [0, -len + 0.01, 0], parent: p }));
  return p;
}
const arms = [arm(-1), arm(1)];

// ---------------- tape measure ----------------
const CM_PX = 16, TAPE_CM = 128;
const tapeRingTex = canvasTex(TAPE_CM * CM_PX, 64, (g, w, h) => {
  g.fillStyle = '#ffd60a'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
  g.fillStyle = '#111';
  for (let c = 0; c <= TAPE_CM; c++) {
    const x = c * CM_PX; const len = c % 5 === 0 ? 22 : 12;
    g.fillRect(x - 1, 0, 2.5, len);
    for (let mm = 1; mm < 2; mm++) g.fillRect(x + CM_PX / 2 - 0.5, 0, 1.5, 7);
    if (c % 5 === 0 && c > 0 && c < TAPE_CM) { g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillStyle = c % 10 === 0 ? '#d81b30' : '#111'; g.fillText(String(c), x, 50); g.fillStyle = '#111'; }
  }
});
tapeRingTex.wrapS = THREE.RepeatWrapping;
const tapeMat = mat('#ffffff', { map: tapeRingTex, roughness: 0.5, side: THREE.DoubleSide });
const tapeRing = add(new THREE.CylinderGeometry(1, 1, 0.05, 96, 1, true), tapeMat, { pos: [0, WAIST_Y, 0], parent: bodyPivot });
tapeRing.renderOrder = 10;
const tailTex = tapeRingTex.clone(); tailTex.wrapS = THREE.RepeatWrapping; tailTex.needsUpdate = true;
const tailGeo = new THREE.PlaneGeometry(1, 0.05); tailGeo.translate(0.5, 0, 0);
const tailPivot = new THREE.Group(); bodyPivot.add(tailPivot);
const tail = add(tailGeo, mat('#ffffff', { map: tailTex, roughness: 0.5, side: THREE.DoubleSide }), { parent: tailPivot });
tailPivot.rotation.y = -0.25;
const seamMark = add(new THREE.BoxGeometry(0.006, 0.062, 0.006), mat('#e53950'), { parent: bodyPivot, cast: false });
// tape case = draggable handle
const caseG = new THREE.Group(); tailPivot.add(caseG);
add(rbox(0.05, 0.15, 0.15, 0.03), mat('#ffd60a', { roughness: 0.35 }), { pos: [0.03, 0, 0], parent: caseG });
add(new THREE.CylinderGeometry(0.045, 0.045, 0.054, 28), mat('#2b2b2b', { roughness: 0.4 }), { pos: [0.03, 0, 0], rot: [0, 0, Math.PI / 2], parent: caseG });
add(new THREE.CylinderGeometry(0.02, 0.02, 0.058, 20), mat('#ffd60a', { roughness: 0.3 }), { pos: [0.03, 0, 0], rot: [0, 0, Math.PI / 2], parent: caseG });
add(new THREE.BoxGeometry(0.012, 0.07, 0.02), mat('#b8bcc4', { metalness: 0.8, roughness: 0.25 }), { pos: [0.0, 0, 0], parent: caseG });
caseG.rotation.y = Math.PI / 2;
const ringGlow = add(new THREE.TorusGeometry(0.13, 0.008, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffd60a', transparent: true, opacity: 0.8, toneMapped: false }), { parent: caseG, cast: false, recv: false });
ringGlow.rotation.y = Math.PI / 2; ringGlow.position.x = 0.03;
const handleHit = add(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshBasicMaterial({ visible: false }), { parent: caseG, cast: false, recv: false });
handleHit.position.x = 0.03;
// value label sprite
const labelTex = canvasTex(320, 120, () => { });
const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, depthTest: false, toneMapped: false })); label.scale.set(0.27, 0.1, 1); label.renderOrder = 50; caseG.add(label); label.position.set(0.03, 0.2, 0);
function drawLabel(v, mood) {
  const g = labelTex.userData.ctx; g.clearRect(0, 0, 320, 120);
  g.fillStyle = '#ffffff'; g.strokeStyle = mood === 'fit' ? '#2fb36b' : '#ff6b81'; g.lineWidth = 8;
  g.beginPath(); g.roundRect(8, 8, 304, 90, 40); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(140, 96); g.lineTo(160, 116); g.lineTo(180, 96); g.fill();
  g.fillStyle = '#222'; g.font = 'bold 56px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v + 'cm', 160, 56);
  labelTex.needsUpdate = true;
}

// ---------------- hearts / sweat particles ----------------
const heartTex = canvasTex(128, 128, (g) => { g.fillStyle = '#ff7aa0'; g.font = '110px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♥', 64, 70); });
const hearts = [];
function burstHearts() {
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false }));
    s.scale.setScalar(0.07); s.position.set(rnd(-0.25, 0.25), 1.05 + rnd(0, 0.1), rnd(0, 0.2)); s.userData = { life: 0, vx: rnd(-0.1, 0.1), vy: rnd(0.25, 0.45) };
    kk.add(s); hearts.push(s);
  }
}

// ---------------- state ----------------
const SIZES = [{ n: 'S', w: 70, hip: 92, len: 100 }, { n: 'M', w: 76, hip: 98, len: 102 }, { n: 'L', w: 82, hip: 104, len: 104 }, { n: 'XL', w: 88, hip: 110, len: 106 }];
const state = { waist: 80, sizeIdx: 1, screen: 'list', cursor: { x: 700, y: 420 }, mood: null, press: 0, hoverBtn: null, ripple: null };
function fitOf(body, jeans) {
  const d = jeans - body;
  if (Math.abs(d) <= 2) return { k: 'fit', text: '딱 맞아요!', sub: '허리가 꼭 맞아요 ♡' };
  if (d < -6) return { k: 'tight', text: '많이 끼어요…', sub: '단추가 안 잠길 것 같아요' };
  if (d < 0) return { k: 'tight', text: '조금 끼어요', sub: '앉으면 답답할 수 있어요' };
  if (d > 6) return { k: 'loose', text: '너무 헐렁해요', sub: '흘러내릴 것 같아요' };
  return { k: 'loose', text: '헐렁해요', sub: '벨트가 필요해요' };
}
function recommend(body) { let best = 0, bd = 1e9; SIZES.forEach((s, i) => { const d = Math.abs(s.w - body) - (s.w >= body ? 0.01 : 0); if (d < bd) { bd = d; best = i; } }); return best; }

// ---------------- laptop screen UI ----------------
let buttons = []; let screenDirty = true;
function drawJeans(g, cx, top, s, col) {
  g.save(); g.translate(cx, top); g.scale(s, s);
  g.fillStyle = col; g.beginPath(); g.moveTo(-60, 0); g.lineTo(60, 0); g.lineTo(66, 60); g.lineTo(80, 230); g.lineTo(14, 230); g.lineTo(0, 78); g.lineTo(-14, 230); g.lineTo(-80, 230); g.lineTo(-66, 60); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-60, 0, 120, 16);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(-50, 40); g.lineTo(-30, 40); g.lineTo(-40, 220); g.lineTo(-62, 220); g.fill(); g.beginPath(); g.moveTo(30, 40); g.lineTo(50, 40); g.lineTo(62, 220); g.lineTo(40, 220); g.fill();
  g.strokeStyle = '#f0b860'; g.lineWidth = 2.5; g.setLineDash([5, 4]);
  g.beginPath(); g.moveTo(-58, 18); g.quadraticCurveTo(-36, 46, -22, 18); g.stroke(); g.beginPath(); g.moveTo(58, 18); g.quadraticCurveTo(36, 46, 22, 18); g.stroke();
  g.beginPath(); g.moveTo(4, 18); g.lineTo(4, 62); g.quadraticCurveTo(4, 72, -8, 74); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (const x of [-44, -6, 32]) g.fillRect(x, -2, 8, 20);
  g.fillStyle = '#e8c070'; g.beginPath(); g.arc(4, 8, 6, 0, 7); g.fill();
  g.restore();
}
function btn(g, x, y, w, h, text, { bg = '#ffd60a', fg = '#222', r = 14, size = 26, action, id } = {}) {
  const hov = state.hoverBtn === id;
  g.save(); if (hov) { g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 14; }
  g.fillStyle = bg; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  if (hov) { g.strokeStyle = '#222'; g.lineWidth = 3; g.stroke(); }
  g.restore(); g.fillStyle = fg; g.font = 'bold ' + size + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + h / 2 + 1);
  buttons.push({ x, y, w, h, action, id });
}
const PRODUCTS = [
  { name: '까망 와이드 데님', price: '39,000원', col: '#4f7fc0', pick: true, star: '4.8' },
  { name: '세미오버 스트레이트', price: '42,000원', col: '#2f4f86', star: '4.6' },
  { name: '라이트 부츠컷', price: '36,000원', col: '#8fb3df', star: '4.5' },
  { name: '블랙 슬림 데님', price: '45,000원', col: '#33343a', star: '4.7' },
];
function header(g, title) {
  g.fillStyle = '#fff7f9'; g.fillRect(0, 0, SCR_W, SCR_H);
  g.fillStyle = '#ff9eb5'; g.fillRect(0, 0, SCR_W, 74);
  g.fillStyle = '#fff'; g.font = 'bold 34px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('🐰 까망몰', 26, 38);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(250, 17, 470, 40, 20); g.fill();
  g.fillStyle = '#999'; g.font = '22px ' + FONT; g.fillText('🔍  ' + title, 272, 38);
  g.fillStyle = '#fff'; g.font = 'bold 22px ' + FONT; g.textAlign = 'right'; g.fillText('♡ 찜   🛒 장바구니', SCR_W - 24, 38);
}
function drawList(g) {
  header(g, '청바지');
  g.fillStyle = '#333'; g.font = 'bold 26px ' + FONT; g.textAlign = 'left'; g.fillText('청바지 인기 상품', 32, 108);
  g.fillStyle = '#999'; g.font = '20px ' + FONT; g.fillText('전체 · 청바지 · 와이드 · 슬림', 270, 108);
  PRODUCTS.forEach((p, i) => {
    const x = 28 + i * 246, y = 136, w = 228, h = 440; const id = 'p' + i; const hov = state.hoverBtn === id;
    g.save(); g.shadowColor = 'rgba(0,0,0,' + (hov ? 0.25 : 0.08) + ')'; g.shadowBlur = hov ? 22 : 10; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y - (hov ? 6 : 0), w, h, 18); g.fill(); g.restore();
    const yy = y - (hov ? 6 : 0);
    g.fillStyle = ['#eaf3ff', '#e8eef8', '#f0f6ff', '#efeff3'][i]; g.beginPath(); g.roundRect(x + 12, yy + 12, w - 24, 270, 14); g.fill();
    drawJeans(g, x + w / 2, yy + 34, 0.98, p.col);
    if (p.pick) { g.fillStyle = '#ff7aa0'; g.beginPath(); g.roundRect(x + 18, yy + 20, 118, 34, 17); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 19px ' + FONT; g.textAlign = 'center'; g.fillText('까망이 PICK ♥', x + 77, yy + 38); }
    g.textAlign = 'left'; g.fillStyle = '#333'; g.font = 'bold 23px ' + FONT; g.fillText(p.name, x + 18, yy + 318);
    g.fillStyle = '#ff5b7f'; g.font = 'bold 26px ' + FONT; g.fillText(p.price, x + 18, yy + 358);
    g.fillStyle = '#f5a623'; g.font = '20px ' + FONT; g.fillText('★ ' + p.star + '  리뷰 ' + (120 + i * 37), x + 18, yy + 394);
    g.fillStyle = '#bbb'; g.font = '18px ' + FONT; g.fillText('무료배송', x + 18, yy + 422);
    buttons.push({ x, y, w, h, id, action: () => { state.product = i; go('detail'); } });
  });
  g.fillStyle = '#ff7aa0'; g.font = 'bold 22px ' + FONT; g.textAlign = 'center'; g.fillText('👆 마음에 드는 청바지를 클릭해 보세요', SCR_W / 2, 612);
}
function drawDetail(g) {
  const p = PRODUCTS[state.product ?? 0];
  header(g, p.name);
  btn(g, 22, 90, 110, 42, '‹ 목록', { bg: '#ffe1ea', fg: '#d35b7d', size: 22, id: 'back', action: () => go('list') });
  g.fillStyle = '#eaf3ff'; g.beginPath(); g.roundRect(28, 146, 330, 420, 20); g.fill();
  drawJeans(g, 193, 196, 1.38, p.col);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = '#333'; g.font = 'bold 32px ' + FONT; g.fillText(p.name, 390, 112);
  g.fillStyle = '#ff5b7f'; g.font = 'bold 32px ' + FONT; g.fillText(p.price, 390, 156);
  g.fillStyle = '#f5a623'; g.font = '21px ' + FONT; g.fillText('★ ' + p.star + '  "허리 사이즈를 꼭 확인하세요!"', 560, 158);
  // size chart
  g.fillStyle = '#333'; g.font = 'bold 24px ' + FONT; g.fillText('📏 사이즈표 (단위: cm)', 390, 204);
  const tx = 390, ty = 226, cw = 120, rh = 44, fc = 130;
  const rows = [['사이즈', ...SIZES.map(s => s.n)], ['허리', ...SIZES.map(s => s.w)], ['엉덩이', ...SIZES.map(s => s.hip)], ['총장', ...SIZES.map(s => s.len)]];
  rows.forEach((r, ri) => r.forEach((c, ci) => {
    const x = ci === 0 ? tx : tx + fc + (ci - 1) * cw, w = ci === 0 ? fc : cw;
    const sel = ci - 1 === state.sizeIdx;
    g.fillStyle = ri === 0 ? (sel ? '#ffd60a' : '#ffe9a8') : (sel ? '#fff6cc' : (ri % 2 ? '#ffffff' : '#fbf6f0'));
    if (ri === 1 && ci > 0) g.fillStyle = sel ? '#ffe46b' : '#fff3c4';
    g.fillRect(x, ty + ri * rh, w - 2, rh - 2);
    g.fillStyle = '#333'; g.font = (ri === 0 || ci === 0 || ri === 1 ? 'bold ' : '') + '22px ' + FONT; g.textAlign = 'center'; g.fillText(String(c), x + w / 2, ty + ri * rh + rh / 2);
  }));
  g.textAlign = 'left'; g.fillStyle = '#333'; g.font = 'bold 22px ' + FONT; g.fillText('사이즈 선택', 390, 430);
  SIZES.forEach((s, i) => btn(g, 520 + i * 92, 408, 80, 44, s.n, { bg: i === state.sizeIdx ? '#333' : '#fff', fg: i === state.sizeIdx ? '#ffd60a' : '#333', size: 24, id: 'sz' + i, action: () => setSize(i) }));
  const f = fitOf(Math.round(state.waist), SIZES[state.sizeIdx].w);
  g.fillStyle = f.k === 'fit' ? '#2fb36b' : '#ff5b7f'; g.font = 'bold 22px ' + FONT; g.textAlign = 'left';
  g.fillText('까망이 허리 ' + Math.round(state.waist) + 'cm → ' + SIZES[state.sizeIdx].n + ' 사이즈는 「' + f.text + '」', 390, 484);
  btn(g, 390, 512, 600, 64, '📏 내 사이즈 추천받기', { size: 28, id: 'rec', action: () => go('rec') });
}
function drawRec(g) {
  header(g, '내 사이즈 추천');
  btn(g, 22, 90, 140, 42, '‹ 상품으로', { bg: '#ffe1ea', fg: '#d35b7d', size: 22, id: 'back', action: () => go('detail') });
  const body = Math.round(state.waist); const ri = recommend(body); const rs = SIZES[ri];
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#333'; g.font = 'bold 36px ' + FONT; g.fillText('내 사이즈 추천', SCR_W / 2, 112);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(40, 150, 420, 330, 24); g.fill();
  g.fillStyle = '#777'; g.font = '24px ' + FONT; g.fillText('줄자로 잰 까망이 허리', 250, 190);
  g.fillStyle = '#222'; g.font = 'bold 92px ' + FONT; g.fillText(body + 'cm', 250, 275);
  g.fillStyle = '#ff7aa0'; g.font = 'bold 20px ' + FONT; g.fillText('줄자를 당기면 실시간으로 바뀌어요!', 250, 350);
  // scale bar 60-110
  const bx = 70, bw = 360, by = 410; g.fillStyle = '#eee'; g.beginPath(); g.roundRect(bx, by, bw, 14, 7); g.fill();
  SIZES.forEach(s => { const x = bx + (s.w - 60) / 50 * bw; g.fillStyle = '#bbb'; g.fillRect(x - 1, by - 6, 3, 26); g.fillStyle = '#888'; g.font = 'bold 17px ' + FONT; g.fillText(s.n, x, by + 38); });
  const px = bx + (body - 60) / 50 * bw; g.fillStyle = '#ff5b7f'; g.beginPath(); g.arc(px, by + 7, 12, 0, 7); g.fill();
  g.fillStyle = '#ffd60a'; g.beginPath(); g.roundRect(490, 150, 494, 200, 24); g.fill();
  g.fillStyle = '#333'; g.font = 'bold 26px ' + FONT; g.fillText('까망이에게 추천하는 사이즈', 737, 192);
  g.font = 'bold 100px ' + FONT; g.fillText(rs.n, 737, 272);
  g.font = 'bold 22px ' + FONT; g.fillText('허리 ' + rs.w + 'cm (차이 ' + (rs.w - body >= 0 ? '+' : '') + (rs.w - body) + 'cm)', 737, 328);
  const f = fitOf(body, SIZES[state.sizeIdx].w);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(490, 364, 494, 116, 24); g.fill();
  g.fillStyle = '#555'; g.font = '22px ' + FONT; g.fillText('지금 고른 사이즈: ' + SIZES[state.sizeIdx].n + ' (허리 ' + SIZES[state.sizeIdx].w + 'cm)', 737, 398);
  g.fillStyle = f.k === 'fit' ? '#2fb36b' : '#ff5b7f'; g.font = 'bold 34px ' + FONT; g.fillText((f.k === 'fit' ? '😊 ' : '😥 ') + f.text, 737, 448);
  btn(g, 40, 506, 460, 66, ri === state.sizeIdx ? '✔ 추천 사이즈 선택됨' : '추천 사이즈 ' + rs.n + '(으)로 바꾸기', { size: 26, id: 'pick', bg: ri === state.sizeIdx ? '#c4ecc6' : '#ffd60a', action: () => setSize(ri) });
  btn(g, 524, 506, 460, 66, '처음 화면으로', { size: 26, id: 'home', bg: '#ffe1ea', fg: '#d35b7d', action: () => go('list') });
}
function drawCursor(g) {
  const { x, y } = state.cursor;
  if (state.ripple) { const a = 1 - state.ripple.t; g.strokeStyle = 'rgba(255,122,160,' + a + ')'; g.lineWidth = 4; g.beginPath(); g.arc(state.ripple.x, state.ripple.y, 10 + 40 * state.ripple.t, 0, 7); g.stroke(); }
  g.save(); g.translate(x, y); g.scale(1.5, 1.5);
  g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 24); g.lineTo(6, 18); g.lineTo(11, 28); g.lineTo(15, 26); g.lineTo(10, 16); g.lineTo(18, 16); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function drawScreen() {
  const g = scrTex.userData.ctx; buttons = [];
  g.save();
  if (state.screen === 'list') drawList(g); else if (state.screen === 'detail') drawDetail(g); else drawRec(g);
  g.restore();
  // status bar
  g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(0, SCR_H - 6, SCR_W, 6);
  updateHover(); drawCursor(g);
  scrTex.needsUpdate = true; screenDirty = false;
}
function updateHover() { const b = hitButton(state.cursor.x, state.cursor.y); state.hoverBtn = b ? b.id : null; }
function hitButton(x, y) { for (let i = buttons.length - 1; i >= 0; i--) { const b = buttons[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; } return null; }
function go(s) { state.screen = s; screenDirty = true; syncHud(); }
function clickScreen(x, y) {
  state.cursor.x = x; state.cursor.y = y; state.ripple = { x, y, t: 0 }; state.press = 1;
  drawScreen(); const b = hitButton(x, y); if (b) b.action(); screenDirty = true;
}
function setCursor(x, y) { const nx = THREE.MathUtils.clamp(x, 0, SCR_W - 8), ny = THREE.MathUtils.clamp(y, 0, SCR_H - 8); if (nx !== state.cursor.x || ny !== state.cursor.y) { state.cursor.x = nx; state.cursor.y = ny; screenDirty = true; } }

// ---------------- HUD ----------------
const $ = (id) => document.getElementById(id);
const slider = $('waistSlider');
slider.addEventListener('input', () => setWaist(parseFloat(slider.value)));
document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => setSize(parseInt(b.dataset.size))));
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => preset(b.dataset.view)));
function setSize(i) { state.sizeIdx = i; screenDirty = true; syncHud(); }
function setWaist(v) { state.waist = THREE.MathUtils.clamp(v, 60, 110); syncHud(); screenDirty = true; }
let lastShown = null;
function syncHud() {
  const body = Math.round(state.waist); const s = SIZES[state.sizeIdx]; const f = fitOf(body, s.w);
  $('waistVal').textContent = body; slider.value = state.waist;
  $('jeansVal').textContent = s.n + ' · 허리 ' + s.w + 'cm';
  const fb = $('fitBadge'); fb.textContent = f.text; fb.className = 'fit ' + f.k; $('fitSub').textContent = f.sub;
  document.querySelectorAll('[data-size]').forEach(b => b.classList.toggle('on', parseInt(b.dataset.size) === state.sizeIdx));
  $('screenName').textContent = { list: '상품 목록', detail: '상품 상세 · 사이즈표', rec: '내 사이즈 추천' }[state.screen];
  const mood = f.k === 'fit' ? 'fit' : 'worry';
  if (mood !== state.mood) { if (state.mood !== null && mood === 'fit') { burstHearts(); state.pop = 1; } state.mood = mood; drawFace(mood); }
  const key = body + mood; if (key !== lastShown) { drawLabel(body, mood); lastShown = key; }
}

// ---------------- camera ----------------
camera.position.set(1.05, 1.5, 1.2);
const controls = new OrbitControls(camera, cv); // created after pointer handler registration below? (handled via capture flag)
controls.target.set(0.08, 0.66, -1.65);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
controls.minDistance = 0.55; controls.maxDistance = 3.3;
controls.minPolarAngle = 0.95; controls.maxPolarAngle = 1.5;
controls.minAzimuthAngle = -1.0; controls.maxAzimuthAngle = 0.95;
controls.update();
const VIEWS = {
  all: { pos: [1.05, 1.5, 1.2], tgt: [0.08, 0.66, -1.65] },
  tape: { pos: [1.3, 0.88, -0.1], tgt: [0.72, 0.5, -1.36] },
  laptop: { pos: [-0.14, 1.22, -1.22], tgt: [-0.32, 0.9, -2.12] },
};
let camAnim = null;
let curK = 1; // portrait screens: pull the camera back so the scene still fits sideways
function preset(name) { const v = VIEWS[name]; if (!v) return; const t1 = new THREE.Vector3(...v.tgt); const p1 = new THREE.Vector3(...v.pos).sub(t1).multiplyScalar(curK).add(t1); camAnim = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1, t1 }; }

// ---------------- pointer interaction ----------------
const raycaster = new THREE.Raycaster(); const ndc = new THREE.Vector2();
let drag = null, down = null;
const dragPlane = new THREE.Plane(); const tmpV = new THREE.Vector3();
function setNdc(e) { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(ndc, camera); }
function pick() { const hits = raycaster.intersectObjects([handleHit, padMesh, screenMesh], false); return hits[0] || null; }
const tapeGeom = { r: 0.35, L: 0.3 };
function waistToGeom(v) { const t = (v - 60) / 50; return { r: 0.338 + t * 0.055, L: 0.1 + (1 - t) * 0.36 }; }
function lengthToWaist(L) { return 60 + (1 - (L - 0.1) / 0.36) * 50; }
function tailLocalDir() { return new THREE.Vector3(Math.cos(tailPivot.rotation.y), 0, -Math.sin(tailPivot.rotation.y)); }
// closest point between the mouse ray and the tape line (in bodyPivot local space)
const invM = new THREE.Matrix4();
function tailParam() {
  bodyPivot.updateMatrixWorld(true); invM.copy(bodyPivot.matrixWorld).invert();
  const O = raycaster.ray.origin.clone().applyMatrix4(invM);
  const R = raycaster.ray.origin.clone().add(raycaster.ray.direction).applyMatrix4(invM).sub(O).normalize();
  const A = tailPivot.position.clone(), D = tailLocalDir();
  const w0 = A.clone().sub(O); const b = D.dot(R), d = D.dot(w0), e = R.dot(w0); const den = 1 - b * b;
  if (Math.abs(den) < 1e-4) return null;
  return (b * e - d) / den;
}
function padUvToCursor(uv) { setCursor(uv.x * SCR_W, (1 - uv.y) * SCR_H); }
function pointerHitPad() { const hits = raycaster.intersectObject(padMesh, false); if (hits.length) return hits[0]; return null; }
const padPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TOP + 0.002));
function padPlaneUv() { const p = new THREE.Vector3(); if (!raycaster.ray.intersectPlane(padPlane, p)) return null; const l = padMesh.worldToLocal(p.clone()); return { uv: new THREE.Vector2(THREE.MathUtils.clamp(l.x / 0.24 + 0.5, 0, 1), THREE.MathUtils.clamp(l.y / 0.19 + 0.5, 0, 1)), point: p }; }
function moveMouseTo(p) { mouseTarget.set(THREE.MathUtils.clamp(p.x, -0.13, 0.09), TOP + 0.003, THREE.MathUtils.clamp(p.z, -2.07, -1.91)); }
cv.addEventListener('pointerdown', (e) => {
  setNdc(e); const h = pick();
  if (!h) return;
  e.stopImmediatePropagation(); // keep OrbitControls from rotating
  try { cv.setPointerCapture(e.pointerId); } catch (_) { /* synthetic / unsupported pointer */ }
  down = { x: e.clientX, y: e.clientY, obj: h.object };
  if (h.object === handleHit) {
    drag = 'tape'; document.body.classList.add('grabbing');
    const s0 = tailParam(); drag = { kind: 'tape', off: tapeGeom.L - (s0 ?? tapeGeom.L) };
  } else if (h.object === padMesh) { drag = { kind: 'pad' }; padUvToCursor(h.uv); moveMouseTo(h.point); }
  else { drag = { kind: 'screen' }; setCursor(h.uv.x * SCR_W, (1 - h.uv.y) * SCR_H); }
}, true);
cv.addEventListener('pointermove', (e) => {
  setNdc(e);
  const dc = $('demoCursor'); if (dc) { dc.style.left = e.clientX + 'px'; dc.style.top = e.clientY + 'px'; }
  if (drag && drag.kind === 'tape') {
    const s1 = tailParam(); if (s1 !== null) setWaist(lengthToWaist(s1 + drag.off));
    return;
  }
  if (drag && drag.kind === 'pad') { const r = padPlaneUv(); if (r) { padUvToCursor(r.uv); moveMouseTo(r.point); } return; }
  if (drag && drag.kind === 'screen') { const h = raycaster.intersectObject(screenMesh, false)[0]; if (h) setCursor(h.uv.x * SCR_W, (1 - h.uv.y) * SCR_H); return; }
  const h = pick();
  cv.style.cursor = h ? (h.object === handleHit ? 'grab' : 'pointer') : 'auto';
  if (h && e.pointerType === 'mouse') {
    if (h.object === padMesh) { padUvToCursor(h.uv); moveMouseTo(h.point); }
    else if (h.object === screenMesh) setCursor(h.uv.x * SCR_W, (1 - h.uv.y) * SCR_H);
  }
}, true);
function endPointer(e) {
  if (!drag) return;
  const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : 99;
  if ((drag.kind === 'pad' || drag.kind === 'screen') && moved < 10) clickScreen(state.cursor.x, state.cursor.y);
  drag = null; down = null; document.body.classList.remove('grabbing');
}
cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);

// ---------------- resize ----------------
const BASE_FOV = 42;
function onResize() {
  const w = window.innerWidth, h = window.innerHeight, a = w / h; camera.aspect = a;
  // portrait phones: widen the vertical FOV so the room doesn't get cropped sideways
  camera.fov = a >= 1.1 ? BASE_FOV : Math.min(60, 2 * Math.atan(Math.tan(BASE_FOV * Math.PI / 360) * Math.pow(1.1 / a, 0.35)) * 180 / Math.PI);
  const k = a >= 1.1 ? 1 : Math.min(1.75, Math.pow(1.1 / a, 0.55));
  if (Math.abs(k - curK) > 1e-3) { camera.position.sub(controls.target).multiplyScalar(k / curK).add(controls.target); curK = k; controls.maxDistance = 3.3 * k; controls.update(); }
  if (a < 0.9 && w <= 760) camera.setViewOffset(w, h, 0, Math.round(h * 0.11), w, h); else camera.clearViewOffset(); // lift the scene above the bottom HUD on phones
  camera.updateProjectionMatrix(); renderer.setSize(w, h);
}
window.addEventListener('resize', onResize); window.addEventListener('orientationchange', () => setTimeout(onResize, 250));
if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
onResize();

// ---------------- animation ----------------
let simT = 0, manual = false; const clock = new THREE.Clock();
const ease = (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
function update(dt) {
  simT += dt; const t = simT;
  const breathe = Math.sin(t * 2.2) * 0.5 + 0.5;
  const g = waistToGeom(state.waist); tapeGeom.r += (g.r - tapeGeom.r) * Math.min(1, dt * 18); tapeGeom.L += (g.L - tapeGeom.L) * Math.min(1, dt * 18);
  const squeeze = THREE.MathUtils.clamp((72 - state.waist) / 12, 0, 1);
  const happy = state.mood === 'fit';
  state.pop = Math.max(0, (state.pop || 0) - dt * 2);
  const bounce = happy ? Math.abs(Math.sin(t * 5)) * 0.02 : 0;
  body.scale.set(0.33 * (1 + 0.015 * breathe) * (1 - 0.06 * squeeze), 0.34 * (1 + 0.02 * breathe) * (1 + 0.04 * squeeze), 0.3 * (1 + 0.015 * breathe));
  bodyPivot.rotation.z = Math.sin(t * 0.9) * 0.035; bodyPivot.position.y = bounce;
  headPivot.rotation.z = Math.sin(t * 0.9 + 0.7) * 0.05 + (happy ? 0 : 0.1);
  headPivot.rotation.x = happy ? -0.06 : 0.1; headPivot.position.y = 0.76 + 0.01 * breathe;
  const ps = 1 + Math.sin(state.pop * Math.PI) * 0.08; head.scale.set(0.41 * ps, 0.37 * ps, 0.38 * ps);
  ears.forEach((p, i) => {
    const s = p.userData.side; const flick = Math.pow(Math.max(0, Math.sin(t * 0.8 + i * 1.7)), 24) * 0.35;
    p.rotation.z = -s * (0.16 + Math.sin(t * 3.1 + i) * 0.05 + flick);
    p.rotation.x = happy ? -0.05 + Math.sin(t * 2 + i) * 0.04 : 0.42 + Math.sin(t * 2.4 + i) * 0.05;
  });
  // tape
  tapeRing.scale.set(tapeGeom.r, 1, tapeGeom.r * 0.93);
  tapeRingTex.repeat.x = state.waist / TAPE_CM;
  const front = new THREE.Vector3(0, WAIST_Y, tapeGeom.r * 0.93 + 0.004);
  tailPivot.position.copy(front); seamMark.position.copy(front).add(new THREE.Vector3(0, 0, 0.004));
  tail.scale.x = tapeGeom.L; tailTex.repeat.x = tapeGeom.L / 0.8 * 0.5 * 0.8; tailTex.offset.x = state.waist / TAPE_CM;
  caseG.position.set(tapeGeom.L, 0, 0);
  ringGlow.material.opacity = drag && drag.kind === 'tape' ? 1 : 0.35 + 0.35 * Math.sin(t * 4);
  ringGlow.scale.setScalar(1 + 0.06 * Math.sin(t * 4));
  arms.forEach((a, i) => { a.rotation.z += 0; });
  // hearts
  for (let i = hearts.length - 1; i >= 0; i--) { const s = hearts[i]; s.userData.life += dt; s.position.y += s.userData.vy * dt; s.position.x += s.userData.vx * dt; s.material.opacity = 1 - s.userData.life / 1.6; if (s.userData.life > 1.6) { kk.remove(s); hearts.splice(i, 1); } }
  // mouse
  mouseObj.position.lerp(mouseTarget, Math.min(1, dt * 14));
  state.press = Math.max(0, state.press - dt * 5); mouseObj.position.y = TOP + 0.003 - state.press * 0.004;
  if (state.ripple) { state.ripple.t += dt * 2.2; if (state.ripple.t >= 1) state.ripple = null; screenDirty = true; }
  if (screenDirty) drawScreen();
  // camera
  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt / 1.1); const k = ease(camAnim.t);
    camera.position.lerpVectors(camAnim.p0, camAnim.p1, k); controls.target.lerpVectors(camAnim.t0, camAnim.t1, k);
    if (camAnim.t >= 1) camAnim = null;
  }
  controls.update();
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -RX + 0.15, RX - 0.15);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.12, H - 0.15);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, BZ + 0.2, 3.5);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), 0.05); if (!manual && !ctxLost) update(dt); });

// ---------------- init ----------------
syncHud(); drawScreen(); update(0.016);
document.body.classList.add('ready');
if (DEMO) document.body.classList.add('demo');
// test / demo hooks
function toClient(v) { const p = v.clone().project(camera); const r = cv.getBoundingClientRect(); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; }
window.__kk = {
  state, setWaist, setSize, go, preset, clickScreen,
  manual(on = true) { manual = on; },
  step(dt = 1 / 30) { manual = true; update(dt); },
  handleClient(v) { const L = waistToGeom(v ?? state.waist).L; const geomR = waistToGeom(v ?? state.waist).r; kk.updateMatrixWorld(true); const front = new THREE.Vector3(0, WAIST_Y, geomR * 0.93 + 0.004); const p = front.add(tailLocalDir().multiplyScalar(L + 0.03)); return toClient(bodyPivot.localToWorld(p)); },
  padClient(cx, cy) { const l = new THREE.Vector3((cx / SCR_W - 0.5) * 0.24, (0.5 - cy / SCR_H) * 0.19, 0); padMesh.updateMatrixWorld(true); return toClient(padMesh.localToWorld(l)); },
  screenClient(cx, cy) { const l = new THREE.Vector3((cx / SCR_W - 0.5) * 0.56, (0.5 - cy / SCR_H) * 0.35, 0); screenMesh.updateMatrixWorld(true); return toClient(screenMesh.localToWorld(l)); },
  buttons() { return buttons.map(b => ({ id: b.id, cx: b.x + b.w / 2, cy: b.y + b.h / 2 })); },
  camAnimating() { return !!camAnim; },
};
