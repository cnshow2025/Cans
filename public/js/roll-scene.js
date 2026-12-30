// 滾球檯的 3D 畫面。table 這一組的座標和 roll-physics.js 一樣
import * as T from '../vendor/three.js';
import { BALL, HOLE, TABLE, HOLES, LINES, MID, GAP } from './roll-physics.js';
import { createParty } from './party.js';

const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const mat = (color, roughness = 0.7, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more });
export const COLORS = ['#f0b429', '#2f6fd0', '#d8432f', '#7a4bb8', '#f07a2e', '#2f9a58', '#a3283d', '#26a3b8', '#e0689a'];
const START = 0, FRONT = TABLE.front + 0.07, LEN = FRONT - TABLE.back, MOUTH = HOLE.r + HOLE.lip;

function topTexture() {
  const px = 640, w = Math.round(TABLE.half * 2 * px), h = Math.round(LEN * px), X = x => (x + TABLE.half) * px, Y = z => (z - TABLE.back) * px;
  return paint(w, h, g => {
    g.fillStyle = '#1f7f86'; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.06; g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) if (i % 2) g.fillRect(w * i / 7, 0, w / 7, h); g.globalAlpha = 1;
    // 九宮格
    const s = GAP * 1.5 * px, cx = X(0), cy = Y(MID);
    g.fillStyle = '#fff1d6'; g.beginPath(); g.roundRect(cx - s - 10, cy - s - 10, s * 2 + 20, s * 2 + 20, 26); g.fill();
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#f6cf8a' : '#f3b8a4'; g.beginPath(); g.roundRect(cx + (i % 3 - 1.5) * GAP * px + 5, cy + (Math.floor(i / 3) - 1.5) * GAP * px + 5, GAP * px - 10, GAP * px - 10, 16); g.fill(); }
    // 往前的箭頭和起點線
    g.strokeStyle = '#ffffff40'; g.lineWidth = 12; g.lineCap = g.lineJoin = 'round';
    for (const z of [-0.2, -0.36, -0.52]) { g.beginPath(); g.moveTo(cx - 44, Y(z) + 26); g.lineTo(cx, Y(z) - 12); g.lineTo(cx + 44, Y(z) + 26); g.stroke(); }
    g.strokeStyle = '#ffd257'; g.lineWidth = 7; g.setLineDash([22, 16]); g.beginPath(); g.moveTo(12, Y(START)); g.lineTo(w - 12, Y(START)); g.stroke();
  });
}

function makeBall(i) {
  const map = paint(256, 128, (g, w, h) => {
    g.fillStyle = COLORS[i]; g.fillRect(0, 0, w, h);
    for (const x of [64, 192]) { g.fillStyle = '#fff8ea'; g.beginPath(); g.arc(x, 64, 25, 0, 7); g.fill(); g.fillStyle = '#1b1633'; g.font = '900 34px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x, 66); }
  });
  const m = new T.Mesh(new T.SphereGeometry(BALL.r, 28, 20), mat(0xffffff, 0.24, { map }));
  m.castShadow = true; m.visible = false;
  return m;
}

export function createRollScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.88;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1, 0.05, 30);
  scene.background = new T.Color('#1b1633');
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose();
  scene.add(new T.HemisphereLight('#ffe9c9', '#4a2a4c', 0.7));
  const sun = new T.DirectionalLight('#fff0d0', 2.3);
  sun.position.set(0.7, 2.6, 0.5); sun.target.position.set(0, 0.9, -0.75); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1, near: 0.5, far: 5 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.006;
  scene.add(sun, sun.target);

  // 地毯
  const rug = paint(512, 512, (g, w, h) => { g.fillStyle = '#3b2352'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = (i * 97) % w, y = (i * 173) % h; g.fillStyle = ['#ffd25733', '#ff7a6b2e', '#7fd6ff2b'][i % 3]; g.beginPath(); if (i % 2) g.arc(x, y, 9 + i % 5 * 4, 0, 7); else for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? 9 : 22; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } });
  rug.wrapS = rug.wrapT = T.RepeatWrapping; rug.repeat.set(7, 7);
  const floor = new T.Mesh(new T.PlaneGeometry(14, 14), mat(0xffffff, 0.95, { map: rug })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const table = new T.Group(); table.position.y = 0.85; table.rotation.x = TABLE.slope; scene.add(table);
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; table.add(o); return o; };
  // 檯面：真的挖了九個洞
  const face = new T.Shape(); face.moveTo(-TABLE.half, -FRONT); face.lineTo(TABLE.half, -FRONT); face.lineTo(TABLE.half, -TABLE.back); face.lineTo(-TABLE.half, -TABLE.back);
  HOLES.forEach(h => { const p = new T.Path(); p.absarc(h.x, -h.z, MOUTH, 0, Math.PI * 2, true); face.holes.push(p); });
  const topGeo = new T.ShapeGeometry(face, 40), uv = topGeo.attributes.uv, ps = topGeo.attributes.position;
  for (let i = 0; i < ps.count; i++) uv.setXY(i, (ps.getX(i) + TABLE.half) / (TABLE.half * 2), (ps.getY(i) + FRONT) / LEN);
  const top = add(topGeo, mat(0xffffff, 0.5, { map: topTexture() }), 0, 0, 0); top.rotation.x = -Math.PI / 2; top.castShadow = false;
  const prof = [new T.Vector2(MOUTH + 0.0025, 0)]; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; prof.push(new T.Vector2(MOUTH - Math.sin(a) * HOLE.lip, -HOLE.lip + Math.cos(a) * HOLE.lip)); }
  const lip = new T.LatheGeometry(prof, 36), cup = new T.LatheGeometry([new T.Vector2(HOLE.r, -HOLE.lip), new T.Vector2(HOLE.r, -HOLE.depth), new T.Vector2(0, -HOLE.depth)], 36);
  const dark = mat('#2a1c3a', 0.8, { side: T.DoubleSide });
  const rings = HOLES.map(h => { const m = mat('#fff8ea', 0.35, { side: T.DoubleSide, emissive: '#000000' }); add(lip, m, h.x, 0.0006, h.z).castShadow = false; add(cup, dark, h.x, 0, h.z).castShadow = false; return m; });
  // 邊框、背板、腳
  const red = mat('#d8432f', 0.45), cream = mat('#fff1d6', 0.5), rail = 0.045, H = 0.075;
  for (const s of [-1, 1]) { add(new T.BoxGeometry(rail, H + 0.12, LEN + rail), red, s * (TABLE.half + rail / 2), H / 2 - 0.06, (FRONT + TABLE.back - rail) / 2); add(new T.BoxGeometry(rail, 0.012, LEN + rail), cream, s * (TABLE.half + rail / 2), H + 0.006, (FRONT + TABLE.back - rail) / 2); }
  add(new T.BoxGeometry(TABLE.half * 2, H + 0.12, rail), red, 0, H / 2 - 0.06, TABLE.back - rail / 2);
  add(new T.BoxGeometry(TABLE.half * 2 + rail * 2, 0.16, 0.05), red, 0, -0.075, FRONT + 0.025);
  add(new T.BoxGeometry(TABLE.half * 2 + rail * 2, 0.05, LEN), mat('#7b3a2a', 0.8), 0, -0.1, (FRONT + TABLE.back) / 2);
  const sign = paint(1024, 340, (g, w, h) => {
    g.fillStyle = '#5a2a78'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd257'; g.lineWidth = 16; g.strokeRect(20, 20, w - 40, h - 40);
    g.fillStyle = '#ffd257'; g.font = '900 150px system-ui, "Noto Sans TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('九宮格滾球', w / 2, h / 2 + 8);
  });
  const board = add(new T.BoxGeometry(TABLE.half * 2 + rail * 2, 0.25, 0.03), [red, red, red, red, mat(0xffffff, 0.6, { map: sign }), red], 0, 0.2, TABLE.back - rail - 0.02);
  board.rotation.x = -0.25;
  const bulb = new T.MeshBasicMaterial({ color: '#ffe9ae', toneMapped: false }), dot = new T.SphereGeometry(0.011, 10, 8);
  for (let i = 0; i < 12; i++) { const o = new T.Mesh(dot, bulb); o.position.set((i - 5.5) * 0.068, 0.335, TABLE.back - rail - 0.05); table.add(o); }
  for (const x of [-0.3, 0.3]) for (const z of [0.05, -1.4]) { const o = new T.Mesh(new T.CylinderGeometry(0.03, 0.022, 0.8 - z * 0.16, 12), cream); o.position.set(x, 0.4 - z * 0.08, z); scene.add(o); }
  // 連線時亮起來的光條
  const glow = new T.MeshBasicMaterial({ color: '#ffe066', toneMapped: false, transparent: true, opacity: 0.85 });
  const bars = LINES.map(([a, , c]) => { const p = HOLES[a], q = HOLES[c], len = Math.hypot(q.x - p.x, q.z - p.z) + GAP * 0.75, o = new T.Mesh(new T.BoxGeometry(len, 0.004, 0.014), glow); o.position.set((p.x + q.x) / 2, 0.012, (p.z + q.z) / 2); o.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); o.visible = false; table.add(o); return o; });
  const balls = COLORS.map((_, i) => { const b = makeBall(i); table.add(b); return b; });
  const party = createParty(scene), v = new T.Vector3(), eye = new T.Vector3(), look = new T.Vector3();
  let blink = 0;

  const world = (x, y, z) => table.localToWorld(v.set(x, y, z));
  function resize() {
    const w = innerWidth, h = innerHeight, tall = w < h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = tall ? 42 : 34; camera.updateProjectionMatrix();
    table.updateMatrixWorld();
    // 找一個剛好看得到整張檯子的距離
    const up = (tall ? 54 : 31) * Math.PI / 180, pts = [], hi = tall ? 0.74 : 0.98, lo = tall ? -0.93 : -0.99;
    for (const x of [-1, 1]) for (const [y, z] of [[H, FRONT + 0.05], [0.33, TABLE.back - 0.08], [-0.1, FRONT + 0.05]]) pts.push(world(x * (TABLE.half + rail), y, z).clone());
    look.copy(world(0, 0, -0.7));
    for (let d = 1.2; d < 9; d += 0.05) {
      let box;
      for (let k = 0; k < 3; k++) {
        eye.set(look.x, look.y + Math.sin(up) * d, look.z + Math.cos(up) * d); camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld();
        box = { x: 0, a: 9, b: -9 };
        for (const p of pts) { v.copy(p).project(camera); box.x = Math.max(box.x, Math.abs(v.x)); box.a = Math.min(box.a, v.y); box.b = Math.max(box.b, v.y); }
        const off = ((box.a + box.b) / 2 - (hi + lo) / 2) * d * Math.tan(camera.fov * Math.PI / 360);
        look.y += off * Math.cos(up); look.z -= off * Math.sin(up);
      }
      if (box.x < 0.97 && box.b - box.a < hi - lo) break;
    }
    render();
  }
  function render() { renderer.render(scene, camera); }
  return {
    renderer, resize, render, balls,
    reset() { balls.forEach(b => { b.visible = false; b.quaternion.identity(); }); bars.forEach(b => { b.visible = false; }); rings.forEach(m => { m.color.set('#fff8ea'); m.emissive.set('#000000'); }); party.hide(); },
    place(i, p, w, dt) {   // w：角速度，球真的會轉
      const b = balls[i]; b.visible = true; b.position.set(p.x, p.y, p.z);
      if (w) { const s = Math.hypot(w.x, w.y, w.z); if (s > 1e-3) b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(v.set(w.x / s, w.y / s, w.z / s), s * dt)); }
    },
    pose(i) { balls[i].rotation.set(-0.8, 0, 0); },
    hide(i) { balls[i].visible = false; },
    hidePrize() { party.hide(); },
    light(hole, inLine) { rings[hole].color.set('#ffd257'); rings[hole].emissive.set(inLine ? '#c98a10' : '#4a3000'); },
    bar(i) { bars[i].visible = true; blink = 1.4; },
    frame(dt) { if (blink > 0) { blink -= dt; glow.opacity = 0.55 + 0.4 * Math.cos(blink * 14); } party.frame(dt); },
    toScreen(x, y, z) { world(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
    // match：比賽結束，中間要留給名次表
    celebrate(kind, size, calm, match) {
      const tall = camera.aspect < 1, pos = new T.Vector3(match && !tall ? 0.72 : 0, tall ? (match ? 0.62 : 0.25) : 0.2, -1).unproject(camera).sub(camera.position).normalize().multiplyScalar(1.3).add(camera.position);
      party.show(kind, { pos, size, face: camera.quaternion.clone() });
      if (!calm) party.confetti(pos, 0.45);
    },
  };
}
