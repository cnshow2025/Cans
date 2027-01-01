// 氣墊球的 3D 畫面。檯面就是 z = 0，x、y 和 air-physics.js 一樣，z 朝上
import * as T from '../vendor/three.js';
import * as P from './air-physics.js';
import { createParty } from './party.js';

const { A, B, C, GOAL, R, M } = P, RAIL = 0.085, FONT = 'system-ui, "Noto Sans TC", "PingFang TC", sans-serif';
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); draw(c.getContext('2d'), w, h); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const mat = (color, roughness = 0.5, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more }), flat = (color, more = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
export const LOOKS = {
  wave: { name: '海浪', text: '藍白浪花，淺色檯面看得最清楚', tube: '#19d3ff', body: '#a9d8f6', corner: '#1c62d8', knob: ['#ffc21a', '#f4f8ff'], puck: ['#ff3b30', '#ff8a00', '#8a2be2', '#00a85a'], digit: ['#0b3a86', 0.5], light: 1.5 },
  maze: { name: '迷宮', text: '黑底螢光線條，燈光最亮', tube: '#ff3d9a', body: '#e0307c', corner: '#1a1020', knob: ['#ff7a1c', '#19d8c0'], puck: ['#ffe93b', '#ff5ad0', '#4dff7a', '#ff8a3c'], digit: ['#ffffff', 0.62], light: 1.1 },
};

// ===== 檯面的圖案，自己畫的 =====
function holes(g, w, h, c) { g.fillStyle = c; for (let y = 22; y < h; y += 44) for (let x = 22; x < w; x += 44) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } }
function waveArt(g, w, h) {
  const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#5fb9f2'); k.addColorStop(0.5, '#d8f1ff'); k.addColorStop(1, '#5fb9f2'); g.fillStyle = k; g.fillRect(0, 0, w, h);
  const half = () => {
    // 一層一層的浪
    [['#3f9fe8', 0.74, 34], ['#2b7fd6', 0.81, 42], ['#1b62bd', 0.885, 38], ['#134b9a', 0.95, 30]].forEach(([c, y, a], n) => {
      g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * y + Math.sin(x / 92 + n * 1.9) * a + Math.sin(x / 39 + n) * a * 0.3); g.lineTo(w, h); g.fillStyle = c; g.fill();
      g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * y + Math.sin(x / 92 + n * 1.9) * a + Math.sin(x / 39 + n) * a * 0.3); g.strokeStyle = '#ffffffc8'; g.lineWidth = 9 - n; g.stroke();
    });
    // 捲起來的浪頭
    for (const [x, y, r, d] of [[0.2, 0.67, 118, 1], [0.82, 0.62, 84, -1]]) { g.save(); g.translate(x * w, y * h); g.scale(d, 1); g.strokeStyle = '#2b7fd6'; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.lineWidth = 20 - i * 4; g.strokeStyle = ['#1b62bd', '#2b7fd6', '#55b0ee', '#ffffff'][i]; g.beginPath(); for (let a = 0; a < 7.6 - i * 0.5; a += 0.15) { const q = (r - i * 17) * (1 - a / 10); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); } g.restore(); }
    g.fillStyle = '#ffffffd0'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 173) % w, h * (0.56 + ((i * 37) % 30) / 100), 3 + (i % 4) * 3, 0, 7); g.fill(); }
    // 衝浪板
    g.save(); g.translate(w * 0.63, h * 0.78); g.rotate(-0.5); g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(0, 0, 148, 34, 0, 0, 7); g.fill(); g.fillStyle = '#ff6a3a'; g.fillRect(-30, -34, 16, 68); g.fillRect(-4, -34, 8, 68); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 148, 34, 0, 0, 7); g.stroke(); g.restore();
  };
  for (const r of [0, Math.PI]) { g.save(); g.translate(w / 2, h / 2); g.rotate(r); g.translate(-w / 2, -h / 2); half(); g.restore(); }
  lines(g, w, h, '#1c62d8', '#ffffffe0'); holes(g, w, h, '#0b3a8640');
}
function mazeArt(g, w, h) {
  g.fillStyle = '#0c0a14'; g.fillRect(0, 0, w, h);
  const half = (c, s) => {
    g.strokeStyle = c; g.lineWidth = 8; g.lineJoin = 'round'; g.shadowColor = c; g.shadowBlur = 16;
    const box = (x, y, a, b) => { for (const q of [x, w - x - a]) { g.beginPath(); g.roundRect(q, y, a, b, 22); g.stroke(); } }, y0 = h / 2;
    box(70, y0 + 170, 190, 74); box(330, y0 + 210, 120, 180); box(70, y0 + 310, 74, 250); box(204, y0 + 310, 66, 120); box(204, y0 + 494, 246, 66); box(70, y0 + 626, 160, 66); box(290, y0 + 626, 66, 190); box(70, y0 + 758, 160, 58); g.beginPath(); g.roundRect(w / 2 - 92, y0 + 626, 184, 66, 22); g.stroke();
    g.shadowBlur = 0; g.fillStyle = s; for (let y = y0 + 134; y < h - 60; y += 46) for (let x = 36; x < w; x += 46.4) { const q = Math.min(x, w - x), d = y - y0, on = (q < 60) || (d > 262 && d < 304) || (q > 150 && q < 198 && d > 300) || (q > 276 && q < 326) || (q > 456) || (d > 566 && d < 622) || (d > 700 && d < 752 && q < 284); if (on && !(Math.abs(x - w / 2) < 100 && d > 610 && d < 706)) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }
  };
  half('#35e06a', '#8dffae'); g.save(); g.translate(w, h); g.rotate(Math.PI); half('#ff4a9e', '#ffb0d6'); g.restore();
  lines(g, w, h, '#ffe93b', '#0c0a14'); holes(g, w, h, '#ffffff14');
}
// 中線、中圈、球門前的半圓，中間一個閃電飛盤
function lines(g, w, h, c, bg) {
  const u = w / (2 * A); g.strokeStyle = c; g.lineWidth = 12; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); for (const y of [0, h]) { g.beginPath(); g.arc(w / 2, y, (GOAL + 0.05) * u, 0, 7); g.stroke(); }
  g.fillStyle = bg; g.beginPath(); g.arc(w / 2, h / 2, 118, 0, 7); g.fill(); g.stroke(); g.fillStyle = c; g.save(); g.translate(w / 2, h / 2); for (let i = 0; i < 2; i++) { g.rotate(Math.PI); g.beginPath(); g.moveTo(18, -82); g.lineTo(-46, 12); g.lineTo(0, 10); g.lineTo(0, -10); g.closePath(); g.fill(); } g.restore();
}

export function createAirScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 40), v = new T.Vector3(), m4 = new T.Matrix4(), col = new T.Color(), white = new T.Color('#fff'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.45; pm.dispose();
  const sun = new T.DirectionalLight('#ffffff', 1.5); sun.position.set(-0.7, 0.9, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 2048); Object.assign(sun.shadow.camera, { left: -0.75, right: 0.75, top: 1.3, bottom: -1.3, near: 1, far: 5 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.004; scene.add(sun, sun.target, new T.HemisphereLight('#ffffff', '#4a3a70', 0.4));
  // 地板：電玩店的水泥地，映著機台的燈
  const floor = new T.Mesh(new T.PlaneGeometry(9, 9), flat('#ffffff')); floor.position.z = -0.9; scene.add(floor);
  const party = createParty(scene); let S = null, id = '', both = false, clock = 0, flash = [0, 0], shake = 0, drawn = '', frenzy = 0;

  function build(look) {
    const L = LOOKS[look], root = new T.Group(), add = (geo, m, x, y, z, shadow = true, parent = root) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
    const rr = (shape, a, b, c) => { shape.moveTo(-a + c, -b); shape.lineTo(a - c, -b); shape.absarc(a - c, -b + c, c, -Math.PI / 2, 0, false); shape.lineTo(a, b - c); shape.absarc(a - c, b - c, c, 0, Math.PI / 2, false); shape.lineTo(-a + c, b); shape.absarc(-a + c, b - c, c, Math.PI / 2, Math.PI, false); shape.lineTo(-a, -b + c); shape.absarc(-a + c, -b + c, c, Math.PI, Math.PI * 1.5, false); return shape; };
    add(new T.PlaneGeometry(2 * A, 2 * B), mat('#ffffff', 1, { envMapIntensity: 0.5, map: canvasTex(1024, Math.round(1024 * B / A), look === 'wave' ? waveArt : mazeArt) }), 0, 0, 0, false);
    // 外框：中間挖洞，兩頭再挖出球門
    const frame = rr(new T.Shape(), A + RAIL, B + RAIL, C + RAIL), g = GOAL, hole = new T.Path(), b = B + 0.055;
    hole.moveTo(-A + C, -B); hole.lineTo(-g, -B); hole.lineTo(-g, -b); hole.lineTo(g, -b); hole.lineTo(g, -B); hole.lineTo(A - C, -B); hole.absarc(A - C, -B + C, C, -Math.PI / 2, 0, false); hole.lineTo(A, B - C); hole.absarc(A - C, B - C, C, 0, Math.PI / 2, false); hole.lineTo(g, B); hole.lineTo(g, b); hole.lineTo(-g, b); hole.lineTo(-g, B); hole.lineTo(-A + C, B); hole.absarc(-A + C, B - C, C, Math.PI / 2, Math.PI, false); hole.lineTo(-A, -B + C); hole.absarc(-A + C, -B + C, C, Math.PI, Math.PI * 1.5, false); frame.holes.push(hole);
    add(new T.ExtrudeGeometry(frame, { depth: 0.05, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 20 }), mat(L.body, 0.3), 0, 0, -0.008);
    add(new T.ExtrudeGeometry(rr(new T.Shape(), A + RAIL - 0.02, B + RAIL - 0.02, C + 0.04), { depth: 0.3, bevelEnabled: false, curveSegments: 12 }), mat(look === 'wave' ? '#1b4fa8' : '#15101c', 0.5), 0, 0, -0.32);
    // 球門：黑色的洞、上面一條色塊
    for (const s of [-1, 1]) { add(new T.PlaneGeometry(2 * g, 0.056), flat('#05060c'), 0, s * (B + 0.0275), 0.0006, false); add(new T.BoxGeometry(2 * g + 0.05, 0.03, 0.02), mat(L.corner, 0.35), 0, s * (B + 0.071), 0.056); }
    // 四個角和中間的燈座
    for (const sx of [-1, 1]) { for (const sy of [-1, 1]) { const q = new T.Shape(), r1 = C + RAIL - 0.008, r0 = C + 0.008; q.absarc(0, 0, r1, 0, Math.PI / 2, false); q.absarc(0, 0, r0, Math.PI / 2, 0, true); const o = add(new T.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false, curveSegments: 16 }), mat(L.corner, 0.8), sx * (A - C), sy * (B - C), 0.046); o.rotation.z = sx > 0 ? (sy > 0 ? 0 : -Math.PI / 2) : (sy > 0 ? Math.PI / 2 : Math.PI); } add(new T.BoxGeometry(RAIL - 0.006, 0.16, 0.05), mat(L.corner, 0.8), sx * (A + RAIL / 2), 0, 0.06); }
    // 燈管：兩邊四條、兩頭四條。s 是哪一個玩家那一邊
    const tubes = [], tube = (x, y, len, side, across) => { const m = flat(L.tube), o = add(new T.CylinderGeometry(0.013, 0.013, len, 12), m, x, y, 0.05, false); if (across) o.rotation.z = Math.PI / 2; const h = add(new T.PlaneGeometry(0.19, len + 0.12), flat(L.tube, { map: glow, transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false }), x, y, 0.066, false); if (across) h.rotation.z = Math.PI / 2; tubes.push({ m, h: h.material, side }); };
    const glow = canvasTex(64, 64, (g, w) => { const k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, '#000'); k.addColorStop(0.5, '#fff8'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, w, w); const q = g.createLinearGradient(0, 0, 0, w); q.addColorStop(0, '#000'); q.addColorStop(0.12, '#0000'); q.addColorStop(0.88, '#0000'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
    const long = B - C - 0.1; for (const sy of [-1, 1]) { const side = sy < 0 ? 0 : 1; for (const sx of [-1, 1]) { tube(sx * (A + RAIL / 2), sy * (0.095 + long / 2), long - 0.02, side, false); const a = g + 0.035, e = A - C - 0.005; tube(sx * (a + e) / 2, sy * (B + RAIL / 2), e - a, side, true); } }
    // 中間的透明擋板
    const z1 = 0.13, glass = add(new T.BoxGeometry(2 * A + RAIL, 0.006, z1 - 0.055), new T.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false }), 0, 0, 0.055 + (z1 - 0.055) / 2, false); glass.receiveShadow = false; const top = add(new T.CylinderGeometry(0.0045, 0.0045, 2 * A + RAIL, 10), flat(L.tube), 0, 0, z1, false); top.rotation.z = Math.PI / 2; for (const sx of [-1, 1]) add(new T.BoxGeometry(0.02, 0.02, 0.1), mat(L.corner, 0.35), sx * (A + RAIL / 2), 0, 0.09);
    // 比分燈：亮在檯面上，各自朝自己的玩家
    const boards = [0, 1].map(i => { const c = document.createElement('canvas'); c.width = c.height = 160; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const o = new T.Mesh(new T.PlaneGeometry(0.2, 0.2), flat('#ffffff', { map: t, transparent: true, opacity: L.digit[1], depthWrite: false })); o.position.set(0, (i ? 1 : -1) * 0.25, 0.001); root.add(o); return { c, t, o }; });
    // 推盤：碗形底座加握把
    const prof = [[0, 0.004], [M - 0.012, 0.004], [M, 0.012], [M, 0.034], [M - 0.008, 0.038], [M - 0.016, 0.034], [M - 0.022, 0.016], [0.034, 0.014], [0.03, 0.05], [0.027, 0.062], [0.016, 0.07], [0, 0.072]].map(([x, y]) => new T.Vector2(x, y)), geo = new T.LatheGeometry(prof, 40); geo.rotateX(Math.PI / 2);
    const mallets = L.knob.map(c => add(geo, mat(c, 0.28, { side: T.DoubleSide }), 0, 0, 0));
    const disc = new T.CylinderGeometry(R, R, 0.014, 36); disc.rotateX(Math.PI / 2); const ringG = new T.TorusGeometry(R * 0.66, 0.0035, 8, 36);
    const pucks = Array.from({ length: 9 }, () => { const o = add(disc, mat('#ffffff', 0.75, { envMapIntensity: 0.6, emissive: '#000000' }), 0, 0, 0.011), q = add(ringG, flat('#ffffff'), 0, 0, 0.0075, false, o); q.receiveShadow = false; o.visible = false; return o; });
    const N = 90, tail = new T.InstancedMesh(new T.CircleGeometry(R, 20), flat('#ffffff', { transparent: true, opacity: 0.5, blending: look === 'maze' ? T.AdditiveBlending : undefined, depthWrite: false }), N); tail.frustumCulled = false; for (let i = 0; i < N; i++) { tail.setMatrixAt(i, m4.makeTranslation(0, 0, -5)); tail.setColorAt(i, white); } root.add(tail);
    const sparks = Array.from({ length: 10 }, () => { const o = new T.Mesh(new T.PlaneGeometry(0.16, 0.16), flat('#ffffff', { map: star, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); o.visible = false; o.life = 0; root.add(o); return o; });
    return { L, root, tubes, top, boards, mallets, pucks, tail, N, sparks, trail: new Map(), next: 0, dispose() { const ts = new Set(); root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.dispose) o.dispose(); if (o.material) { if (o.material.map && o.material.map !== star) ts.add(o.material.map); o.material.dispose(); } }); ts.forEach(t => t.dispose()); } };
  }
  const star = canvasTex(64, 64, g => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(0.25, '#fff9'); k.addColorStop(1, '#0000'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
  function style(next) {
    if (!LOOKS[next]) next = 'wave'; if (next === id) return id;
    if (S) { scene.remove(S.root); S.dispose(); } id = next; S = build(id); scene.add(S.root); drawn = ''; sun.intensity = S.L.light;
    if (floor.material.map) floor.material.map.dispose(); floor.material.map = canvasTex(512, 512, (g, w) => { g.fillStyle = id === 'wave' ? '#0e1230' : '#160c22'; g.fillRect(0, 0, w, w); for (const [x, y, r, c] of id === 'wave' ? [[256, 256, 210, '#1d5fd0'], [256, 90, 130, '#a02a78'], [110, 130, 90, '#7a2a9a'], [400, 130, 90, '#c03a70']] : [[256, 256, 210, '#7a1f6a'], [256, 90, 130, '#2a3a9a'], [110, 140, 100, '#1f6a8a'], [400, 120, 90, '#a02a50']]) { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `${c}b0`); k.addColorStop(1, `${c}00`); g.fillStyle = k; g.fillRect(0, 0, w, w); } }); floor.material.needsUpdate = true;
    resize(); return id;
  }
  let level = 0, slow = 0, seen = 0, before = 0;
  function quality() { const now = performance.now(), ms = now - before; before = now; if (ms > 200 || level === 2) return; seen++; if (ms > 22) slow++; if (seen >= 120) { if (slow > 60) { level++; if (level === 2) { renderer.shadowMap.enabled = false; sun.castShadow = false; } resize(); } seen = slow = 0; } }   // 跑不順就降畫質
  // 直拿：自己打的時候從自己這一頭斜斜看過去，兩個人打就從正上方看。橫拿：檯子橫過來
  function resize() {
    const w = innerWidth, h = innerHeight, tall = w < h, tilt = both || !tall ? 0 : 0.27; canvas.dataset.tall = tall;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [2, 1.5, 1][level])); renderer.setSize(w, h, false); camera.aspect = w / h; camera.clearViewOffset();
    const top = tall ? (both ? 58 : 66) : 4, bottom = tall ? (both ? 8 : 18) : 4, side = tall ? 3 : 70, X = A + RAIL + 0.01, Y = B + RAIL + 0.01, pts = [[-X, -Y], [X, -Y], [-X, Y], [X, Y]]; let lo = 1, hi = 14, f = null;
    for (let i = 0; i < 30; i++) {
      const d = (lo + hi) / 2; camera.up.set(tall ? 0 : 1, tall ? 1 : 0, 0); camera.position.set(0, -Math.sin(tilt) * d, Math.cos(tilt) * d); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      const q = pts.map(([x, y]) => { v.set(x, y, 0.05).project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }), xs = q.map(p => p[0]), ys = q.map(p => p[1]); f = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      if (f[1] - f[0] > w - 2 * side || f[3] - f[2] > h - top - bottom) lo = d; else hi = d;
    }
    const free = h - top - bottom - (f[3] - f[2]); camera.setViewOffset(w, h, (f[0] + f[1]) / 2 - w / 2, f[2] - top - free * (both ? 0.5 : 0.45), w, h); camera.updateProjectionMatrix();
  }
  const toTable = (px, py) => { v.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0.5).unproject(camera).sub(camera.position); const t = (0.03 - camera.position.z) / v.z; return { x: camera.position.x + v.x * t, y: camera.position.y + v.y * t }; };
  return {
    resize, style, toTable, get id() { return id; },
    view(two) { if (two !== both) { both = two; drawn = ''; resize(); } },
    score(s) { const key = `${s}${both}${innerWidth > innerHeight}`; if (key === drawn) return; drawn = key; S.boards.forEach((b, i) => { const g = b.c.getContext('2d'); g.clearRect(0, 0, 160, 160); g.fillStyle = S.L.digit[0]; g.font = `900 150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s[i], 80, 88); b.t.needsUpdate = true; b.o.rotation.z = both && i ? Math.PI : innerWidth > innerHeight && !both ? -Math.PI / 2 : 0; }); },
    hit(h) { if (h.force < 0.35) return; const o = S.sparks[S.next++ % 10]; o.life = 1; o.size = Math.min(1.5, 0.4 + h.force * 0.35); o.position.set(h.x, h.y, 0.03); },
    goal(side) { flash[side] = calm ? 0.35 : 1; if (!calm) shake = 1; },   // side：誰得分
    frenzy(on) { frenzy = on ? 1 : 0; },
    sync(table, dt) {
      table.mallets.forEach((m, i) => S.mallets[i].position.set(m.x, m.y, 0));
      S.pucks.forEach((o, i) => { const p = table.pucks[i]; o.visible = !!p; if (!p) return; o.position.set(p.x, p.y, 0.011); o.rotation.z += (p.vx - p.vy) * dt * 3; const c = S.L.puck[p.color % 4]; if (o.tint !== c) { o.tint = c; o.material.color.set(c); o.material.emissive.set(c); o.material.emissiveIntensity = id === 'maze' ? 0.55 : 0.12; } });
      for (const k of S.trail.keys()) if (!table.pucks.some(p => p.id === k)) S.trail.delete(k);
      let n = 0; for (const p of table.pucks) { const l = S.trail.get(p.id) || []; l.unshift([p.x, p.y]); if (l.length > 9) l.pop(); S.trail.set(p.id, l); if (Math.hypot(p.vx, p.vy) < 0.7) continue; l.forEach(([x, y], i) => { if (!i || n >= S.N) return; const k = 0.95 - i * 0.08; m4.makeScale(k, k, 1).setPosition(x, y, 0.0035 - i * 0.0002); S.tail.setMatrixAt(n, m4); S.tail.setColorAt(n++, col.set(S.L.puck[p.color % 4]).multiplyScalar(id === 'maze' ? 0.75 - i * 0.075 : 1)); }); }
      for (let i = n; i < S.N; i++) S.tail.setMatrixAt(i, m4.makeTranslation(0, 0, -5)); S.tail.instanceMatrix.needsUpdate = true; S.tail.instanceColor.needsUpdate = true; S.tail.material.opacity = id === 'maze' ? 0.6 : 0.09;
    },
    frame(dt) {
      clock += dt; const base = col.set(S.L.tube).clone();
      S.tubes.forEach(({ m, h, side }) => { const f = flash[side], on = f > 0.03 && Math.sin(clock * 34) > -0.2 ? f : 0; m.color.copy(base); if (frenzy) m.color.setHSL((clock * (calm ? 0.1 : 0.7) + side * 0.5) % 1, 1, 0.6); m.color.lerp(col.set('#fff3a0'), on); h.color.copy(m.color); h.opacity = 0.34 + 0.06 * Math.sin(clock * 2) + on * 0.45; });
      for (const i of [0, 1]) flash[i] *= Math.exp(-dt * 1.6); S.top.material.color.copy(S.tubes[0].m.color);
      for (const o of S.sparks) { o.life = Math.max(0, o.life - dt * 5); o.visible = o.life > 0; if (o.visible) { o.scale.setScalar(o.size * (1.3 - o.life * 0.5)); o.material.opacity = o.life; } }
      shake = Math.max(0, shake - dt * 3.5); S.root.position.x = Math.sin(clock * 70) * shake * 0.008; S.root.position.y = Math.cos(clock * 57) * shake * 0.008; party.frame(dt); quality();
    },
    render() { renderer.render(scene, camera); },
    confetti(y = 0) { party.confetti(new T.Vector3(0, y, 0.3), 0.55); },
  };
}
