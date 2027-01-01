// 投籃機的 3D 畫面，照夜市的機台：霓虹燈管、大螢幕、透明籃板、木紋球道。座標和 hoop-physics.js 一樣
import * as T from '../vendor/three.js';
import { BALL, RIM, BOARD, CAGE, RAMP, HAND } from './hoop-physics.js';
import { createScreen } from './hoop-screen.js';
import { createParty } from './party.js';

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const mat = (color, roughness = 0.6, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more });
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const W = CAGE.half, TOP = 3.12;
// 燈光的顏色：兩種顏色來回跑（色相 0～1）
const LIGHTS = { idle: null, 0: [0.52, 0.86], 1: [0.36, 0.78], 2: [0.13, 0.95], hot: [0, 0.1] };

export function createHoopScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(48, 1, 0.05, 40);
  scene.background = new T.Color('#0b0818'); scene.fog = new T.Fog('#0b0818', 6, 15);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22; pm.dispose();
  scene.add(new T.HemisphereLight('#cfd4ff', '#2a1450', 0.35));
  const sun = new T.DirectionalLight('#fff2da', 1.35); sun.position.set(0.5, 4.8, 2.8); sun.target.position.set(0, 1, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.9, bottom: -1.7, near: 0.5, far: 7 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.01; scene.add(sun, sun.target);
  const sideL = new T.PointLight('#ff3bd0', 3, 3.2), sideR = new T.PointLight('#22e0ff', 3, 3.2); sideL.position.set(-W + 0.08, 1.7, 0.9); sideR.position.set(W - 0.08, 1.7, 0.9); scene.add(sideL, sideR);
  const add = (geo, m, x, y, z, parent = scene, shadow = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };

  // 後面：遠處的夜市
  const sky = new T.Mesh(new T.PlaneGeometry(30, 14), new T.MeshBasicMaterial({ toneMapped: false, fog: false, map: canvasTex(1024, 480, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#0b0818'); k.addColorStop(0.75, '#2a1644'); k.addColorStop(1, '#4a2046'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(${['255,190,80', '255,90,140', '90,210,255', '255,240,205', '150,110,255'][i % 5]},${0.08 + (i % 5) * 0.06})`; g.beginPath(); g.arc((i * 197) % w, h * 0.25 + (i * 83) % (h * 0.65), 3 + (i % 6) * 2.6, 0, 7); g.fill(); }
  }) })); sky.position.set(0, 2.4, -5.5); scene.add(sky);
  add(new T.PlaneGeometry(20, 12), mat('#241c33', 0.35, { metalness: 0.3 }), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;

  // ===== 機台（旁邊還有兩台一樣的） =====
  const len = CAGE.front - CAGE.back, mid = (CAGE.front + CAGE.back) / 2, slope = Math.atan((RAMP.back - RAMP.front) / len), run = len / Math.cos(slope);
  const black = mat('#15121f', 0.45, { metalness: 0.5 }), lcd = createScreen(0.048), idle = createScreen(0.11), glassM = s => new T.MeshBasicMaterial({ map: s.tex, toneMapped: false, fog: false }), lcdM = glassM(lcd), idleM = glassM(idle);
  const wood = canvasTex(512, 1024, (g, w, h) => {
    const cs = ['#e2b071', '#d9a362', '#e8ba7e', '#d49a58', '#dfab6a']; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { g.fillStyle = cs[(i * 3 + j * 2) % 5]; g.fillRect(i * w / 9, j * h / 5 - (i % 3) * 70, w / 9, h / 5); g.fillStyle = '#7a4a2050'; g.fillRect(i * w / 9, j * h / 5 - (i % 3) * 70, w / 9, 3); }
    g.fillStyle = '#7a4a2070'; for (let i = 1; i < 9; i++) g.fillRect(i * w / 9 - 1, 0, 2.5, h); g.strokeStyle = '#7a4a2018'; g.lineWidth = 2; for (let i = 0; i < 70; i++) { const x = (i * 73) % w, y = (i * 131) % h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 4, y + 50, x - 4, y + 90, x + 2, y + 140); g.stroke(); }
    g.strokeStyle = '#e8382c'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, h * 0.3, 130, 0, Math.PI); g.stroke(); g.strokeRect(w / 2 - 130, -20, 260, h * 0.3 + 20);
  });
  const front = canvasTex(1024, 512, (g, w, h) => {   // 前面的塗鴉面板
    g.fillStyle = '#d61f2c'; g.fillRect(0, 0, w, h);
    const cs = ['#ffd21f', '#ff7a1a', '#18c7e8', '#e0218a', '#1b0f3a']; for (let i = 0; i < 26; i++) { g.fillStyle = cs[i % 5]; g.save(); g.translate((i * 211) % w, (i * 97) % h); g.rotate(i * 0.9); g.beginPath(); g.moveTo(-90, 0); g.lineTo(0, -26); g.lineTo(110, -6); g.lineTo(10, 30); g.fill(); g.restore(); }
    g.fillStyle = '#0c0818d8'; g.beginPath(); g.moveTo(130, 30); g.lineTo(930, 12); g.lineTo(900, 196); g.lineTo(96, 210); g.fill();
    g.save(); g.translate(w / 2, 112); g.rotate(-0.02); g.font = '900 138px "Noto Sans TC", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#e0218a'; g.lineWidth = 26; g.strokeText('夜市投籃機', 0, 0); g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeText('夜市投籃機', 0, 0); const k = g.createLinearGradient(0, -60, 0, 60); k.addColorStop(0, '#ffe93b'); k.addColorStop(1, '#ff6a00'); g.fillStyle = k; g.fillText('夜市投籃機', 0, 0); g.restore();
  });
  const netTex = (nx, ny) => { const t = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); for (const [a, b, c, d] of [[0, 0, w, h], [w, 0, 0, h]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(nx, ny); return t; };
  const sideM = new T.MeshBasicMaterial({ map: netTex(24, 20), transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false }), woodM = mat(0xffffff, 0.32, { map: wood }), frontM = mat(0xffffff, 0.45, { map: front });
  // 燈管：很多小段，一段一個顏色，才能讓光跑起來。[起點, 終點, 粗細, 排在第幾層]
  const tubes = [];
  function machine(cx, full) {
    const g = new T.Group(); g.position.x = cx; scene.add(g);
    const ramp = add(box(W * 2, 0.04, run), [black, black, woodM, black, black, black], 0, (RAMP.back + RAMP.front) / 2 - 0.02, mid, g); ramp.rotation.x = slope;
    add(box(W * 2 + 0.2, 0.62, 0.06), black, 0, 0.5, CAGE.front + 0.03, g); add(new T.PlaneGeometry(W * 2 + 0.16, 0.6), frontM, 0, 0.5, CAGE.front + 0.062, g, false);
    add(box(W * 2, 2.35, 0.05), black, 0, 1.95, CAGE.back - 0.04, g); const scr = new T.Mesh(new T.PlaneGeometry(1.08, 1.944), full ? lcdM : idleM); scr.position.set(0, 2.06, CAGE.back - 0.01); g.add(scr);
    add(box(W * 2 + 0.1, 0.07, 0.5), black, 0, TOP, CAGE.back + 0.2, g, full);
    for (const s of [-1, 1]) {
      add(box(0.05, 0.26, run), black, s * (W + 0.025), 0.86, mid, g, full).rotation.x = slope;
      for (let i = 0; i < (full ? 7 : 4); i++) { const z = CAGE.back + 0.05 + i * (full ? 0.26 : 0.45), top = Math.min(TOP, TOP - (z - 0.05) * 1.35); add(box(0.022, top - 0.9, 0.022), black, s * (W + 0.025), (top + 0.9) / 2, z, g, false); }
      if (full) { const n = new T.Mesh(new T.PlaneGeometry(len * 0.62, 2.1), sideM); n.position.set(s * W, 2, CAGE.back + len * 0.31); n.rotation.y = Math.PI / 2; g.add(n); }
    }
    for (let k = 0; k < (full ? 3 : 2); k++) {   // 從前面斜斜拉到頂上，一層包一層
      const o = k * 0.062, x = W + 0.05 + o, y = TOP + 0.03 + o, f = [CAGE.front + 0.02, 0.84], b = [0.02 - k * 0.03, y], r = k === 0 ? 0.017 : 0.012;
      tubes.push([[cx - x, f[1], f[0]], [cx - x, b[1], b[0]], r, k], [[cx - x, y, b[0]], [cx + x, y, b[0]], r, k], [[cx + x, b[1], b[0]], [cx + x, f[1], f[0]], r, k]);
    }
    if (full) for (const s of [-1, 1]) { tubes.push([[s * (W - 0.012), RAMP.front + 0.24, CAGE.front - 0.02], [s * (W - 0.012), RAMP.back + 0.24, CAGE.back + 0.05], 0.009, 1]); tubes.push([[s * 0.565, 1.08, CAGE.back + 0.02], [s * 0.565, 3.05, CAGE.back + 0.02], 0.01, 0]); }
    if (full) tubes.push([[-W - 0.08, 0.8, CAGE.front + 0.07], [W + 0.08, 0.8, CAGE.front + 0.07], 0.013, 0]);
    return g;
  }
  machine(0, true); machine(-1.62, false); machine(1.62, false);
  const parts = []; { const a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0); let at = 0; for (const [p, q, r, k] of tubes) { a.set(...p); b.set(...q); const d = b.clone().sub(a), L = d.length(), n = Math.max(1, Math.round(L / 0.1)); d.normalize(); const rot = new T.Quaternion().setFromUnitVectors(up, d); for (let i = 0; i < n; i++) parts.push({ pos: a.clone().addScaledVector(d, (i + 0.5) * L / n), rot, r, h: L / n, k, s: at + (i + 0.5) * L / n }); at += L; } }
  const core = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8, 1, true), new T.MeshBasicMaterial({ toneMapped: false, fog: false }), parts.length);
  const add2 = o => { o.frustumCulled = false; scene.add(o); return o; };
  const haloTex = canvasTex(64, 8, (g, w, h) => { const k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, '#000'); k.addColorStop(0.5, '#fff'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  const halo = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide }), parts.length);
  const col = new T.Color(), white = new T.Color('#ffffff'); parts.forEach((_, i) => { core.setColorAt(i, col); halo.setColorAt(i, col); }); add2(core); add2(halo);
  function aimTubes() {   // 光暈的平面要面向鏡頭
    const m = new T.Matrix4(), s = new T.Vector3(), up = new T.Vector3(), to = new T.Vector3(), side = new T.Vector3(), n = new T.Vector3();
    parts.forEach((p, i) => { m.compose(p.pos, p.rot, s.set(p.r, p.h, p.r)); core.setMatrixAt(i, m); up.set(0, 1, 0).applyQuaternion(p.rot); to.copy(camera.position).sub(p.pos); side.crossVectors(up, to).normalize(); n.crossVectors(side, up); m.makeBasis(side.clone().multiplyScalar(p.r * 11), up.clone().multiplyScalar(p.h), n).setPosition(p.pos); halo.setMatrixAt(i, m); });
    core.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
  }

  // ===== 會移動的籃框 =====
  const hoop = new T.Group(); scene.add(hoop);
  add(box(W * 2, 0.035, 0.035), black, 0, 1.84, -0.42); add(box(0.1, 0.14, 0.2), black, 0, 1.86, -0.34, hoop);
  const bh = BOARD.high - BOARD.low, by = (BOARD.high + BOARD.low) / 2;
  const glass = new T.Mesh(box(BOARD.half * 2, bh, BOARD.thick), new T.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.1, depthWrite: false })); glass.position.set(0, by, BOARD.z - BOARD.thick / 2); hoop.add(glass);
  const edge = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), red = new T.MeshBasicMaterial({ color: '#ff3b2f', toneMapped: false }), bz = BOARD.z + 0.004;
  const frame = (w, h, y, t, m) => { for (const s of [-1, 1]) { add(box(w, t, t), m, 0, y + s * h / 2, bz, hoop, false); add(box(t, h + t, t), m, s * w / 2, y, bz, hoop, false); } };
  frame(BOARD.half * 2, bh, by, 0.018, edge); frame(0.26, 0.2, 2.11, 0.012, red);
  const rimM = mat('#ff5a1f', 0.35, { emissive: '#c22a00', emissiveIntensity: 0.7 }), ring = add(new T.TorusGeometry(RIM.r, RIM.tube, 12, 44), rimM, 0, RIM.y, 0, hoop); ring.rotation.x = Math.PI / 2; add(box(0.1, 0.02, 0.09), rimM, 0, RIM.y, -0.23, hoop);
  const net = new T.Mesh(new T.CylinderGeometry(RIM.r, 0.115, 0.27, 28, 6, true), new T.MeshBasicMaterial({ map: netTex(11, 4), transparent: true, side: T.DoubleSide, depthWrite: false, alphaTest: 0.05 })); net.position.set(0, RIM.y - 0.135, 0); hoop.add(net);

  // 籃球：橘、白、深藍的拼色球
  const skin = multi => canvasTex(512, 256, (g, w, h) => {
    const cs = multi ? ['#f0702a', '#1f3f8f', '#fff4e2', '#f0702a', '#1f3f8f', '#fff4e2'] : ['#e8702a']; cs.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / cs.length, 0, w / cs.length + 1, h); });
    g.fillStyle = '#00000010'; for (let i = 0; i < 1500; i++) g.fillRect((i * 97) % w, (i * 61) % h, 2, 2); g.strokeStyle = '#1d1210'; g.lineWidth = 7; g.beginPath();
    if (multi) for (let i = 0; i <= 6; i++) { g.moveTo(i * w / 6, 0); g.lineTo(i * w / 6, h); } else { g.moveTo(0, h / 2); g.lineTo(w, h / 2); for (const x of [0, w / 2, w]) { g.moveTo(x, 0); g.lineTo(x, h); } } g.stroke();
    if (!multi) for (const x of [w / 4, w * 3 / 4]) { g.beginPath(); g.ellipse(x, h / 2, 62, 92, 0, 0, 7); g.stroke(); }
  });
  const geo = new T.SphereGeometry(BALL.r, 28, 20), bm = [mat(0xffffff, 0.5, { map: skin(true) }), mat(0xffffff, 0.55, { map: skin(false) })];
  const balls = Array.from({ length: BALL.count }, (_, i) => { const b = add(geo, bm[i % 5 === 1 || i % 5 === 3 ? 1 : 0], 0, -5, 0); b.rotation.set(i, i * 2, i); return b; });
  const party = createParty(scene), v = new T.Vector3(), q = new T.Quaternion(), look = new T.Vector3(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sway = 0, shake = 0, push = 0, eyeZ = 4, flash = 0, mode = 'idle', clock = 0;

  function lights(dt) {
    clock += dt * (calm ? 0.25 : mode === 'hot' ? 2 : 1); flash *= Math.exp(-dt * 4);
    const two = LIGHTS[mode];
    parts.forEach((p, i) => {
      if (!two) col.setHSL(((p.s * 0.16 + p.k * 0.12 - clock * 0.28) % 1 + 1) % 1, 1, 0.5);
      else { const w = 0.5 + 0.5 * Math.sin(p.s * 1.7 + p.k * 1.4 - clock * 3.4), run = Math.max(0, Math.sin(p.s * 2.6 - clock * 7 + p.k)) ** 10, a = two[0], d = ((two[1] - a + 1.5) % 1) - 0.5; col.setHSL((a + d * w + 1) % 1, 1, 0.5).lerp(white, run * 0.6); }
      if (flash > 0.02) col.lerp(white, flash * 0.6);
      halo.setColorAt(i, col); core.setColorAt(i, col.lerp(white, 0.1));
      if (i === 8) { sideL.color.copy(col); edge.color.copy(col).lerp(white, 0.4); } if (i === parts.length >> 1) sideR.color.copy(col);
    });
    sideL.intensity = sideR.intensity = 3 + flash * 5; halo.instanceColor.needsUpdate = core.instanceColor.needsUpdate = true;
  }
  // 跑不順就自動降畫質：先降解析度，再關影子
  let level = 0, slow = 0, seen = 0, before = 0;
  function quality() {
    const now = performance.now(), ms = now - before; before = now;
    if (ms > 200 || level === 2) return;   // 剛從背景回來的不算
    seen++; if (ms > 27) slow++;
    if (seen >= 120) { if (slow > 60) { level++; if (level === 2) { renderer.shadowMap.enabled = false; sun.castShadow = false; } resize(); } seen = slow = 0; }
  }
  function resize() {
    const w = innerWidth, h = innerHeight, tall = w < h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [2, 1.4, 1][level])); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = tall ? 46 : 40; camera.updateProjectionMatrix();
    const pts = [[-W - 0.16, TOP + 0.18, 0], [W + 0.16, TOP + 0.18, 0], [-W - 0.12, 1.9, 0.6], [W + 0.12, 1.9, 0.6], [0, HAND.y - 0.24, HAND.z]], hi = tall ? 0.83 : 0.98, lo = tall ? -0.86 : -0.95;
    look.set(0, 1.8, 0);
    for (let z = 3; z < 12; z += 0.05) {
      let a, b, x;
      for (let k = 0; k < 4; k++) { eyeZ = z; camera.position.set(0, look.y + 0.1, z); camera.lookAt(look); camera.updateMatrixWorld(); a = 9; b = -9; x = 0; for (const p of pts) { v.set(...p).project(camera); x = Math.max(x, Math.abs(v.x)); a = Math.min(a, v.y); b = Math.max(b, v.y); } look.y += ((a + b) / 2 - (hi + lo) / 2) * z * Math.tan(camera.fov * Math.PI / 360); }
      if (x < 0.97 && b - a < hi - lo) break;
    }
    aimTubes(); renderer.render(scene, camera);
  }
  return {
    renderer, resize,
    screen(s) { lcd.set(s); mode = !s.on ? 'idle' : s.hot ? 'hot' : s.stage; },
    say(text, color) { lcd.say(text, color); },
    // spin：手上的球不轉，飛的時候往後轉，滾的時候照速度轉
    ball(i, p, vel, fly, dt) {
      const b = balls[i]; b.position.set(p.x, p.y, p.z);
      if (!vel) return;
      const wx = fly ? 9 : vel.z / BALL.r, wz = fly ? 0 : -vel.x / BALL.r, s = Math.hypot(wx, wz);
      if (s > 0.05) b.quaternion.premultiply(q.setFromAxisAngle(v.set(wx / s, 0, wz / s), s * dt));
    },
    hoop(x) { hoop.position.x = x; },
    swish() { sway = 1; flash = calm ? 0.3 : 1; }, clank(f) { shake = Math.min(1, f / 5); },
    frame(dt, zoom) {
      sway *= Math.exp(-dt * 5); shake *= Math.exp(-dt * 9); const t = performance.now();
      net.scale.set(1 - sway * 0.12 * Math.cos(t / 40), 1 + sway * 0.22 * Math.sin(t / 45), 1 - sway * 0.12 * Math.cos(t / 40));
      hoop.rotation.x = Math.sin(t / 22) * shake * 0.012;
      push += (zoom - push) * Math.min(1, dt * 4); camera.position.set(0, look.y + 0.1, eyeZ - push * 0.15); camera.lookAt(look);
      lights(dt); lcd.frame(dt); if (level < 2 && camera.aspect > 0.5) idle.frame(dt); party.frame(dt); quality(dt);
    },
    render() { renderer.render(scene, camera); },
    toScreen(x, y, z) { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
    confetti() { party.confetti(new T.Vector3(0, 1.9, 0.6), 1); },
    // match：比賽結束，中間要留給名次表
    prize(kind, size, match) {
      const tall = camera.aspect < 1, pos = new T.Vector3(match && !tall ? 0.72 : 0, tall ? (match ? 0.62 : 0.3) : 0.25, -1).unproject(camera).sub(camera.position).normalize().multiplyScalar(1.6).add(camera.position);
      party.show(kind, { pos, size, face: camera.quaternion.clone() });
    },
    hidePrize() { party.hide(); },
  };
}
