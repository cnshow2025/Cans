// 夜市彈珠檯的 3D 畫面。檯面座標和 marble-physics.js 一樣，整台放大 K 倍
import * as T from '../vendor/three.js';
import * as P from './marble-physics.js';
import { drawBoard, drawPanel } from './marble-art.js';
import { createParty } from './party.js';

const K = 5, DEEP = 0.034;   // DEEP：玻璃到檯面的深度
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); draw(c.getContext('2d'), w, h); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const mat = (color, roughness = 0.5, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more });
const X0 = P.LEFT, X1 = P.OUT, LOW = -0.082, BOX = { l: -0.1, r: 0.178, y: -0.137, h: 0.05 };   // LOW：發射道的底；BOX：裝珠子的盒子
export const BUTTON = { x: -0.16, y: -0.112 };

export function createMarbleScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 0.1, 60); scene.background = new T.Color('#0e0a1e');
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.32; pm.dispose();
  const sun = new T.DirectionalLight('#fff4e0', 1.75); sun.position.set(-1.6, 5.2, 5); sun.target.position.set(0, 1.1, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 2, bottom: -2.2, near: 1, far: 12 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.004; scene.add(sun, sun.target, new T.HemisphereLight('#ffffff', '#4a3a70', 0.25));
  const root = new T.Group(); root.scale.setScalar(K); scene.add(root);
  const add = (geo, m, x, y, z, shadow = true, parent = root) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
  const box = (x0, x1, y0, y1, z0, z1, m, shadow) => add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, shadow);

  // 後面：夜市的燈
  const sky = new T.Mesh(new T.PlaneGeometry(40, 24), new T.MeshBasicMaterial({ toneMapped: false, map: canvasTex(1024, 640, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#0e0a1e'); k.addColorStop(1, '#4a2050'); g.fillStyle = k; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${['255,190,80', '255,90,140', '90,210,255', '255,240,205'][i % 4]},${0.06 + (i % 5) * 0.05})`; g.beginPath(); g.arc((i * 197) % w, (i * 113) % h, 4 + (i % 6) * 3, 0, 7); g.fill(); } }) })); sky.position.set(0, 1.5, -7); scene.add(sky);

  // ===== 檯面 =====
  const arts = P.LAYOUTS.map(() => null), faceM = mat(0xffffff, 0.9), art = n => (arts[n] ||= canvasTex(1024, Math.round(1024 * (P.TOP - LOW) / (X1 - X0)), (g, w, h) => drawBoard(g, w, h, n)));
  add(new T.PlaneGeometry(X1 - X0, P.TOP - LOW), faceM, (X0 + X1) / 2, (P.TOP + LOW) / 2, 0, false);
  const gold = mat('#f2b632', 0.24, { metalness: 0.95 }), wood = mat('#8a4a24', 0.5), yellow = mat('#ffc814', 0.38), steel = mat('#e8edf5', 0.14, { metalness: 1 }), dark = mat('#1a1626', 0.5), blue = mat('#1757c4', 0.4);
  // 外框：中間挖一個上面兩角是圓的洞
  const s = new T.Shape(); s.moveTo(X0 - 0.022, LOW); s.lineTo(X0 - 0.022, P.TOP + 0.03); s.lineTo(X1 + 0.022, P.TOP + 0.03); s.lineTo(X1 + 0.022, LOW); s.closePath();
  const hole = new T.Path(); hole.moveTo(X0, LOW + 0.0005); hole.lineTo(X0, P.TOP - P.ARC.l); hole.absarc(X0 + P.ARC.l, P.TOP - P.ARC.l, P.ARC.l, Math.PI, Math.PI / 2, true); hole.lineTo(X1 - P.ARC.r, P.TOP); hole.absarc(X1 - P.ARC.r, P.TOP - P.ARC.r, P.ARC.r, Math.PI / 2, 0, true); hole.lineTo(X1, LOW + 0.0005); hole.closePath(); s.holes.push(hole);
  add(new T.ExtrudeGeometry(s, { depth: DEEP, bevelEnabled: false, curveSegments: 40 }), yellow, 0, 0, 0);
  for (const e of [X0 - 0.03, X1 + 0.03]) { box(e - 0.011, e + 0.011, -0.175, 0.69, -0.03, DEEP + 0.012, wood); for (const q of [-0.011, 0.011]) add(new T.CylinderGeometry(0.0045, 0.0045, 0.865, 12), gold, e + q, 0.2575, DEEP + 0.013); }
  for (const y of [-0.175, P.TOP + 0.031, 0.69, LOW - 0.001]) { const o = add(new T.CylinderGeometry(0.0045, 0.0045, X1 - X0 + 0.084, 12), gold, (X0 + X1) / 2, y, DEEP + 0.013); o.rotation.z = Math.PI / 2; }
  // 發射道的隔板、活門
  box(P.RIGHT, P.RIGHT + 0.004, LOW, P.GATE, 0, 0.024, mat('#ffffff', 0.35)); { const L = Math.hypot(P.OUT - P.RIGHT, 0.05), o = add(new T.BoxGeometry(L, 0.002, 0.02), steel, (P.OUT + P.RIGHT) / 2, P.GATE + 0.025, 0.012); o.rotation.z = Math.atan2(0.05, P.OUT - P.RIGHT); }
  // 12 道：黃色隔片、洞、燈
  box(X0, P.RIGHT, LOW, 0, 0, 0.026, blue); { const t = add(new T.PlaneGeometry(0.4, 0.06), mat(0xffffff, 0.5, { map: canvasTex(1024, 154, (g, w, h) => { g.fillStyle = '#1757c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd21f'; for (let i = 0; i < 24; i++) { g.save(); g.translate(22 + i * 44, 118); g.rotate(i); g.fillRect(-6, -6, 12, 12); g.restore(); } g.font = '900 62px "Noto Sans TC", "PingFang TC", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('亮燈的道才算中', w / 2, 58); }) }), 0, -0.038, 0.0265, false); void t; }
  const lampOff = new T.Color('#6a6878'), lampOn = new T.Color('#ff0f2c'), lamps = [], halos = [], glow = canvasTex(64, 64, (g) => { const k = g.createRadialGradient(32, 32, 4, 32, 32, 32); k.addColorStop(0, '#ff405080'); k.addColorStop(0.4, '#ff405070'); k.addColorStop(1, '#ff000000'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
  for (let i = 0; i <= P.LANES; i++) box(P.LEFT + P.PITCH * i - 0.0015, P.LEFT + P.PITCH * i + 0.0015, 0, P.DIV, 0, 0.024, yellow);
  for (let i = 0; i < P.LANES; i++) {
    const x = P.laneX(i); box(x - 0.0095, x + 0.0095, 0.001, 0.046, -0.02, 0.001, dark, false); box(x - 0.005, x + 0.005, 0.001, 0.04, 0.001, 0.0016, steel, false);
    const ring = add(new T.CylinderGeometry(0.0125, 0.0125, 0.002, 28), dark, x, 0.0625, 0.0012, false); ring.rotation.x = Math.PI / 2;
    const l = add(new T.CylinderGeometry(0.0108, 0.0108, 0.0024, 28), new T.MeshBasicMaterial({ color: lampOff, toneMapped: false }), x, 0.0625, 0.0016, false); l.rotation.x = Math.PI / 2; lamps.push(l);
    const q = new T.Mesh(new T.PlaneGeometry(0.056, 0.056), new T.MeshBasicMaterial({ map: glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); q.position.set(x, 0.0625, 0.004); root.add(q); halos.push(q);
  }
  // 釘子：每關重排
  let pins = null;
  function layout(n) {
    faceM.map = art(n); faceM.needsUpdate = true;
    if (pins) { root.remove(pins); pins.traverse(o => o.geometry && o.geometry.dispose()); }
    pins = new T.Group(); root.add(pins);
    const all = P.createTable(n).pins, hard = all.filter(p => !p.soft), soft = all.filter(p => p.soft), m = new T.Matrix4(), put = (geo, mt, list, z) => { const o = new T.InstancedMesh(geo, mt, list.length); list.forEach((p, i) => o.setMatrixAt(i, m.makeTranslation(p.x, p.y, z))); o.castShadow = true; o.frustumCulled = false; pins.add(o); };
    const rod = (r, h) => { const g = new T.CylinderGeometry(r, r, h, 12); g.rotateX(Math.PI / 2); return g; }, orange = mat('#ff6a2a', 0.45);
    put(rod(P.PIN * 1.05, 0.022), steel, hard, 0.011); put(new T.SphereGeometry(P.PIN * 1.9, 14, 12), steel, hard, 0.0225); put(rod(P.RUBBER * 1.1, 0.022), orange, soft, 0.011); put(new T.SphereGeometry(P.RUBBER * 1.1, 16, 12), orange, soft, 0.022);
  }
  // 彈簧和拉桿
  const cx = P.START.x, spring = new T.Group(), rodG = new T.Group(); root.add(spring, rodG); for (let i = 0; i < 9; i++) add(new T.TorusGeometry(0.0078, 0.0013, 8, 20), steel, 0, 0, 0, true, spring).rotation.x = Math.PI / 2 - 0.25; spring.position.set(cx, 0, P.R + 0.001);
  add(new T.CylinderGeometry(0.0095, 0.0095, 0.006, 20), steel, 0, -0.003, 0, true, rodG); add(new T.CylinderGeometry(0.003, 0.003, 0.12, 12), steel, 0, -0.064, 0, true, rodG); { const k = add(new T.SphereGeometry(0.0155, 24, 18), mat('#ffc22e', 0.22, { metalness: 0.5 }), 0, -0.116, 0.034, true, rodG); k.scale.y = 0.85; } rodG.position.set(cx, P.FLOOR, P.R + 0.001);
  box(P.RIGHT + 0.004, X1, LOW - 0.02, LOW, 0, 0.02, dark);

  // ===== 上面的燈箱、下面的盒子 =====
  box(X0 - 0.02, X1 + 0.02, P.TOP + 0.03, 0.69, -0.03, DEEP, blue); const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 340; const pt = new T.CanvasTexture(pc); pt.colorSpace = T.SRGBColorSpace; pt.anisotropy = 8;
  add(new T.PlaneGeometry(0.446, 0.446 * 340 / 1024), new T.MeshBasicMaterial({ map: pt, toneMapped: false }), (X0 + X1) / 2, (P.TOP + 0.031 + 0.69) / 2, DEEP + 0.001, false);
  box(X0 - 0.02, X1 + 0.02, -0.175, LOW - 0.02, -0.03, DEEP - 0.016, mat('#c8202c', 0.4)); box(BOX.l, BOX.r, BOX.y, BOX.y + BOX.h, DEEP - 0.016, DEEP - 0.0155, dark, false);
  for (const [a, b, c, d] of [[BOX.l - 0.005, BOX.r + 0.005, BOX.y - 0.005, BOX.y], [BOX.l - 0.005, BOX.l, BOX.y, BOX.y + BOX.h], [BOX.r, BOX.r + 0.005, BOX.y, BOX.y + BOX.h]]) box(a, b, c, d, DEEP - 0.016, DEEP + 0.008, yellow);
  const MAX = 68, per = 17, heap = new T.InstancedMesh(new T.SphereGeometry(0.0078, 18, 14), steel, MAX); heap.castShadow = true; heap.frustumCulled = false; root.add(heap);
  const drops = Array.from({ length: MAX }, (_, i) => { const r = Math.floor(i / per), c = i % per; return { x: BOX.l + 0.0085 + c * 0.01625 + (r % 2 ? 0.0035 : 0), y: BOX.y + 0.008 + r * 0.0125, z: DEEP - 0.0065 + ((i * 7) % 3) * 0.001, h: 0, wait: 0, v: 0 }; }); let shown = 0;
  // 跑馬燈泡
  const bulbs = []; { const a = X0 - 0.012, b = X1 + 0.012, y0 = LOW + 0.02, y1 = P.TOP + 0.016; for (let y = y0; y < y1; y += 0.0235) bulbs.push([a, y]); for (let x = a; x < b; x += 0.0235) bulbs.push([x, y1]); for (let y = y1; y > y0; y -= 0.0235) bulbs.push([b, y]); }
  const bulb = new T.InstancedMesh(new T.SphereGeometry(0.0042, 12, 10), new T.MeshBasicMaterial({ toneMapped: false }), bulbs.length), m4 = new T.Matrix4(), col = new T.Color(), white = new T.Color('#fff'); bulbs.forEach(([x, y], i) => { bulb.setMatrixAt(i, m4.makeTranslation(x, y, DEEP + 0.002)); bulb.setColorAt(i, white); }); bulb.frustumCulled = false; root.add(bulb);

  const ball = add(new T.SphereGeometry(P.R, 32, 24), mat('#f4f7fb', 0.07, { metalness: 1, envMapIntensity: 1.8 }), 0, 0, 0); ball.visible = false;
  const party = createParty(scene), v = new T.Vector3(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let clock = 0, flash = 0, lit = new Set(), winLane = -1, blink = 0;

  let level = 0, slow = 0, seen = 0, before = 0;
  function quality() { const now = performance.now(), ms = now - before; before = now; if (ms > 200 || level === 2) return; seen++; if (ms > 27) slow++; if (seen >= 120) { if (slow > 60) { level++; if (level === 2) { renderer.shadowMap.enabled = false; sun.castShadow = false; } resize(); } seen = slow = 0; } }   // 跑不順就降畫質
  function resize() {
    const w = innerWidth, h = innerHeight, tall = w < h, top = tall ? 68 : 6, bottom = tall ? 10 : 6, side = tall ? 4 : 120;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [2.5, 1.6, 1][level])); renderer.setSize(w, h, false); camera.aspect = w / h;
    const y0 = (tall ? -0.182 : -0.18) * K, y1 = (tall ? 0.696 : P.TOP + 0.036) * K, wide = (X1 - X0 + 0.088) * K, px = Math.min((h - top - bottom) / (y1 - y0), (w - side * 2) / wide);   // 一單位有幾個像素
    const d = h / px / 2 / Math.tan(camera.fov * Math.PI / 360), free = h - top - bottom - (y1 - y0) * px, mid = (y0 + y1) / 2 + (top - bottom + free * 0.1) / 2 / px, x = (X0 + X1) / 2 * K;
    camera.position.set(x, mid, d + DEEP * K); camera.lookAt(x, mid, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); renderer.render(scene, camera);
  }
  layout(0);
  return {
    resize, layout,
    panel(s) { drawPanel(pc.getContext('2d'), 1024, 340, s); pt.needsUpdate = true; },
    lamps(on) { lit = new Set(on); },
    // pull：拉桿拉了多少 0～1
    plunger(pull) { const y = P.FLOOR - pull * 0.032; rodG.position.y = y; const n = spring.children.length, lo = LOW + 0.002, hi = y - 0.007; spring.children.forEach((o, i) => { o.position.y = lo + (hi - lo) * i / (n - 1); }); },
    ball(p, sink = 0) { ball.visible = !!p; if (p) ball.position.set(p.x, p.y, P.R + 0.0015 - sink * 0.03); },
    // 盒子裡有幾顆；多出來的從上面掉下來
    heap(n) { n = Math.min(MAX, n); for (let i = shown; i < n; i++) { drops[i].h = 0.05; drops[i].v = 0; drops[i].wait = (i - shown) * 0.07; } shown = n; },
    hit(lane) { winLane = lane; blink = 1.2; flash = calm ? 0.3 : 1; },
    frame(dt) {
      clock += dt * (calm ? 0.3 : 1); flash *= Math.exp(-dt * 3); blink = Math.max(0, blink - dt); if (!blink) winLane = -1;
      lamps.forEach((l, i) => { const on = lit.has(i) && !(i === winLane && Math.sin(blink * 32) > 0); l.material.color.copy(on ? lampOn : lampOff); halos[i].visible = on; });
      bulbs.forEach((_, i) => { const t = ((i - clock * 9) % 4 + 4) % 4; col.setHSL((i * 0.02 + clock * 0.05) % 1, 1, t < 1.4 ? 0.65 : 0.32).lerp(white, flash * 0.7); bulb.setColorAt(i, col); }); bulb.instanceColor.needsUpdate = true;
      for (let i = 0; i < MAX; i++) { const d = drops[i], show = i < shown && d.wait <= 0; if (i < shown) { if (d.wait > 0) d.wait -= dt; else if (d.h > 0) { d.v += 1.6 * dt; d.h -= d.v * dt; if (d.h < 0) { d.h = 0; if (d.v > 0.15) { d.v *= -0.3; d.h = 0.0001; } } } } heap.setMatrixAt(i, show ? m4.makeTranslation(d.x, d.y + Math.max(0, d.h), d.z) : m4.makeTranslation(0, -9, 0)); } heap.instanceMatrix.needsUpdate = true;
      party.frame(dt); quality();
    },
    render() { renderer.render(scene, camera); },
    toScreen(x, y, z = DEEP) { v.set(x * K, y * K, z * K).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
    confetti() { party.confetti(new T.Vector3(0, 1.6, 0.6), 0.8); },
  };
}
