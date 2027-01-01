// 夜市彈珠檯的 3D 畫面，有四種機台造型。檯面座標和 marble-physics.js 一樣，整台放大 K 倍
// 每一種造型的釘子、道、按鈕位置都一樣，只有外觀不同
import * as T from '../vendor/three.js';
import * as P from './marble-physics.js';
import { drawBoard, drawPanel, drawSky, grain } from './marble-art.js';
import { createParty } from './party.js';

const K = 5, DEEP = 0.034;   // DEEP：玻璃到檯面的深度
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); draw(c.getContext('2d'), w, h); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const mat = (color, roughness = 0.5, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more });
const flat = (color, more = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
const X0 = P.LEFT, X1 = P.OUT, CX = (X0 + X1) / 2, LOW = -0.082, BOX = { l: -0.198, r: 0.066, y: -0.137, h: 0.05 };   // LOW：發射道的底；BOX：裝珠子的盒子
export const BUTTON = { x: 0.134, y: -0.114 }, BET = { l: -0.198, r: 0.082, y: -0.038 }, ALL = { l: 0.092, r: 0.198, y: -0.0285 };   // 開始按鈕、加碼、全押按鈕的位置
export const STYLES = {
  cat: { name: '招財貓', text: '金邊木框，夜市最熱鬧的那一台', top: 0.696, light: ['#fff4e0', 1.75, 0.25, 0.92], lamp: ['#6a6878', '#ff0f2c', '#ff4050'] },
  wood: { name: '古早味木檯', text: '廟口的木頭檯子，打玻璃彈珠', top: 0.72, light: ['#ffe2b0', 2, 0.45, 0.95], lamp: ['#d8b88a', '#ffe14a', '#a03808'] },
  retro: { name: '昭和柏青哥', text: '鍍鉻亮框和鬱金香，日本老店風', top: 0.702, light: ['#fffaf0', 1.55, 0.35, 0.95], lamp: ['#cfc4ae', '#ff5a14', '#ff8a3c'] },
  neon: { name: '霓虹未來', text: '黑色機身、流動燈管，中了整台閃', top: 0.702, light: ['#b8c8ff', 0.7, 0.2, 1], lamp: ['#2a1c54', '#ff2bd6', '#ff2bd6'] },
};

export function createMarbleScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 0.1, 60);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.32; pm.dispose();
  const sun = new T.DirectionalLight('#fff4e0', 1.75), hemi = new T.HemisphereLight('#ffffff', '#4a3a70', 0.25); sun.position.set(-1.6, 5.2, 5); sun.target.position.set(0, 1.1, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 2, bottom: -2.2, near: 1, far: 12 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.004; scene.add(sun, sun.target, hemi);
  const sky = new T.Mesh(new T.PlaneGeometry(40, 24), flat('#ffffff')); sky.position.set(0, 1.5, -7); scene.add(sky);
  const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 340; const pt = new T.CanvasTexture(pc); pt.colorSpace = T.SRGBColorSpace; pt.anisotropy = 8; const panelM = flat('#ffffff', { map: pt });
  const party = createParty(scene), v = new T.Vector3(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), one = new T.Vector3(1, 1, 1), col = new T.Color(), white = new T.Color('#fff'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAX = 64, per = 16, drops = Array.from({ length: MAX }, (_, i) => { const r = Math.floor(i / per), c = i % per; return { x: BOX.l + 0.0085 + c * 0.01625 + (r % 2 ? 0.0035 : 0), y: BOX.y + 0.008 + r * 0.0125, z: DEEP - 0.0065 + ((i * 7) % 3) * 0.001, h: 0, wait: 0, v: 0 }; });
  let id = '', S = null, shown = 0, arrange = 0, pulled = 0, lastPanel = null, slide = 0, clock = 0, flash = 0, lit = new Set(), winLane = -1, blink = 0;

  // ===== 做一台機台 =====
  function build(style) {
    const root = new T.Group(); root.scale.setScalar(K);
    const add = (geo, m, x, y, z, shadow = true, parent = root) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
    const box = (x0, x1, y0, y1, z0, z1, m, shadow) => add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, shadow);
    const bar = (x0, x1, y, r, m, z = DEEP + 0.013) => { const o = add(new T.CylinderGeometry(r, r, x1 - x0, 12), m, (x0 + x1) / 2, y, z); o.rotation.z = Math.PI / 2; return o; };
    const extrude = (shape, depth, m, z = 0, bevel = 0) => add(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 36 }), m, 0, 0, z);
    const poly = pts => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
    const round = (x0, x1, y0, y1, r) => { const s = new T.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false); return s; };
    // 檯面的輪廓，上面兩個角是圓的。o：往外擴多少
    const outline = (o, shape = new T.Path(), low = LOW + 0.0005 - o) => { const l = P.ARC.l + o, r = P.ARC.r + o; shape.moveTo(X0 - o, low); shape.lineTo(X0 - o, P.TOP - P.ARC.l); shape.absarc(X0 + P.ARC.l, P.TOP - P.ARC.l, l, Math.PI, Math.PI / 2, true); shape.lineTo(X1 - P.ARC.r, P.TOP + o); shape.absarc(X1 - P.ARC.r, P.TOP - P.ARC.r, r, Math.PI / 2, 0, true); shape.lineTo(X1 + o, low); shape.closePath(); return shape; };
    const woodTex = (base, dark, rx, ry) => { const t = canvasTex(512, 512, (g, w, h) => grain(g, w, h, base, dark, 60)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };
    const steel = mat('#e8edf5', 0.14, { metalness: 1 }), dark = mat('#1a1626', 0.5), c = STYLES[style].lamp;
    const M = {
      cat: () => ({ frame: mat('#ffc814', 0.38), strip: '#1757c4', dot: '#ffd21f', div: mat('#ffc814', 0.38), slot: dark, part: mat('#ffffff', 0.35), low: mat('#c8202c', 0.4), tray: mat('#ffc814', 0.38), trayIn: dark, pin: steel, rubber: mat('#ff6a2a', 0.45), knob: mat('#ffc22e', 0.22, { metalness: 0.5 }), ball: mat('#f4f7fb', 0.07, { metalness: 1, envMapIntensity: 1.8 }) }),
      wood: () => { const iron = mat('#6a6560', 0.45, { metalness: 0.8 }), w = mat('#ffffff', 0.75, { map: woodTex('#a8662c', '#5a2c0a', 3, 3) }), w2 = mat('#ffffff', 0.7, { map: woodTex('#c98f4e', '#6a3a14', 4, 4) }); return { frame: w, w2, iron, strip: '#9a5a26', dot: '#f0d9a8', div: mat('#e6c48c', 0.7), slot: mat('#4a260c', 0.9), part: mat('#e6c48c', 0.7), low: w, tray: w2, trayIn: mat('#4a260c', 0.9), pin: iron, rubber: mat('#b8321e', 0.8), knob: mat('#c62a1e', 0.45), ball: mat('#7fe0d0', 0.05, { emissive: '#1a5a50', emissiveIntensity: 0.5, envMapIntensity: 2.2 }) }; },
      retro: () => { const chrome = mat('#eef2f6', 0.1, { metalness: 1, envMapIntensity: 2.2 }), w = mat('#ffffff', 0.4, { map: woodTex('#8a4a22', '#3a1a08', 3, 2) }); return { frame: mat('#f7ecd2', 0.35), chrome, w, strip: '#1f9a96', dot: '#fff8e8', div: chrome, slot: mat('#0f4a4a', 0.5), part: mat('#fff8e8', 0.35), low: mat('#f7ecd2', 0.35), tray: mat('#ff7a1c', 0.25), trayIn: mat('#c4500c', 0.4), pin: mat('#e6c468', 0.2, { metalness: 1 }), rubber: mat('#ff8a2a', 0.3), knob: mat('#1f9a96', 0.25), ball: mat('#f4f7fb', 0.07, { metalness: 1, envMapIntensity: 1.8 }) }; },
      neon: () => { const body = mat('#0b0a16', 0.28, { metalness: 0.6, envMapIntensity: 1.4 }); return { frame: body, strip: '#0a0626', dot: '#19e3ff', div: flat('#6a3cff'), slot: mat('#020108', 0.6), part: flat('#19b8d8'), low: body, tray: mat('#1c1440', 0.3, { metalness: 0.5 }), trayIn: mat('#03020c', 0.5), pin: flat('#8ff4ff'), rubber: flat('#ff4bd8'), knob: mat('#ff2bd6', 0.3, { emissive: '#ff2bd6', emissiveIntensity: 0.9 }), ball: flat('#f2ffff') }; },
    }[style]();
    // 檯面、外框
    const arts = [], faceM = style === 'neon' ? flat('#ffffff') : mat('#ffffff', 0.9), art = n => (arts[n] ||= canvasTex(1024, Math.round(1024 * (P.TOP - LOW) / (X1 - X0)), (g, w, h) => drawBoard(style, g, w, h, n)));
    add(new T.PlaneGeometry(X1 - X0, P.TOP - LOW), faceM, CX, (P.TOP + LOW) / 2, 0, false);
    const ring = poly([[X0 - 0.022, LOW], [X0 - 0.022, P.TOP + 0.03], [X1 + 0.022, P.TOP + 0.03], [X1 + 0.022, LOW]]); ring.holes.push(outline(0)); extrude(ring, DEEP, M.frame);
    let panelY = (P.TOP + 0.031 + 0.69) / 2; const bulbs = [];   // bulbs：會跑的燈 { x, y, a 角度, l 長度 }
    const along = (pts, step) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / step)), a = Math.atan2(y1 - y0, x1 - x0); for (let k = 0; k < n; k++) bulbs.push({ x: x0 + (x1 - x0) * (k + 0.5) / n, y: y0 + (y1 - y0) * (k + 0.5) / n, a, l: L / n }); } };
    const lowBox = m => box(X0 - 0.02, X1 + 0.02, -0.175, LOW - 0.02, -0.03, DEEP - 0.016, m);
    if (style === 'cat') {
      const gold = mat('#f2b632', 0.24, { metalness: 0.95 }), wood = mat('#8a4a24', 0.5);
      for (const e of [X0 - 0.03, X1 + 0.03]) { box(e - 0.011, e + 0.011, -0.175, 0.69, -0.03, DEEP + 0.012, wood); for (const q of [-0.011, 0.011]) add(new T.CylinderGeometry(0.0045, 0.0045, 0.865, 12), gold, e + q, 0.2575, DEEP + 0.013); }
      for (const y of [-0.175, P.TOP + 0.031, 0.69, LOW - 0.001]) bar(X0 - 0.042, X1 + 0.042, y, 0.0045, gold);
      box(X0 - 0.02, X1 + 0.02, P.TOP + 0.03, 0.69, -0.03, DEEP, mat('#1757c4', 0.4)); lowBox(M.low);
      const a = X0 - 0.012, b = X1 + 0.012, y0 = LOW + 0.02, y1 = P.TOP + 0.016; for (let y = y0; y < y1; y += 0.0235) bulbs.push({ x: a, y }); for (let x = a; x < b; x += 0.0235) bulbs.push({ x, y: y1 }); for (let y = y1; y > y0; y -= 0.0235) bulbs.push({ x: b, y });
    } else if (style === 'wood') {
      // 粗木框、弧形木招牌、兩根柱子、鐵釘頭
      for (const [x0, x1] of [[X0 - 0.041, X0 - 0.008], [X1 + 0.008, X1 + 0.041]]) { extrude(round(x0, x1, -0.178, 0.56, 0.008), DEEP + 0.034, M.w2, -0.02, 0.002); for (const y of [-0.15, LOW - 0.01, 0.2, 0.47]) add(new T.SphereGeometry(0.005, 12, 8), M.iron, (x0 + x1) / 2, y, DEEP + 0.016); }
      for (const y of [-0.17, LOW - 0.008, P.TOP + 0.014]) box(X0 - 0.008, X1 + 0.008, y - 0.008, y + 0.008, 0, DEEP + 0.008, M.w2); lowBox(M.low);
      for (const x of [X0 + 0.04, X1 - 0.04]) box(x - 0.012, x + 0.012, P.TOP + 0.02, 0.58, -0.02, 0.01, M.w2);
      const s = new T.Shape(); s.moveTo(X0 - 0.034, 0.535); s.lineTo(X1 + 0.034, 0.535); s.lineTo(X1 + 0.034, 0.672); s.quadraticCurveTo(CX, 0.744, X0 - 0.034, 0.672); s.closePath(); extrude(s, 0.03, M.frame, 0.004, 0.003); panelY = 0.611;
      for (const [x, y] of [[X0 - 0.026, 0.546], [X1 + 0.026, 0.546], [X0 - 0.026, 0.668], [X1 + 0.026, 0.668]]) add(new T.SphereGeometry(0.005, 12, 8), M.iron, x, y, DEEP + 0.004);
    } else if (style === 'retro') {
      extrude(round(X0 - 0.041, X1 + 0.041, -0.178, 0.698, 0.045), DEEP - 0.006, M.w, -0.03, 0.003).position.z = -0.032;
      const band = (o, t, z, d) => { const s = outline(o + t, new T.Shape(), LOW - o - t); s.holes.push(outline(o, new T.Path(), LOW - o)); extrude(s, d, M.chrome, z, 0.0012); }; band(0.001, 0.007, DEEP - 0.002, 0.006);
      const sign = round(X0 - 0.03, X1 + 0.03, 0.532, 0.69, 0.036); extrude(sign, 0.03, M.chrome, 0.004, 0.002); panelY = 0.611; for (const e of [X0 - 0.03, X1 + 0.03]) add(new T.CylinderGeometry(0.005, 0.005, 0.6, 14), M.chrome, e, 0.215, DEEP + 0.008);
      extrude(round(X0 - 0.03, X1 + 0.03, -0.168, LOW - 0.006, 0.02), DEEP - 0.016, M.low, 0, 0.001); bar(X0 - 0.03, X1 + 0.03, LOW - 0.002, 0.004, M.chrome, DEEP + 0.004);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bulbs.push({ x: s < 0 ? X0 - 0.0155 : X1 + 0.0155, y: -0.05 + i * 0.065 });
    } else {
      const shape = [[-0.245, -0.15], [-0.22, -0.178], [0.25, -0.178], [0.275, -0.15], [0.275, 0.5], [0.252, 0.532], [0.252, 0.66], [0.215, 0.696], [-0.185, 0.696], [-0.222, 0.66], [-0.222, 0.532], [-0.245, 0.5]], back = poly(shape); extrude(back, 0.028, M.frame, -0.03, 0.002);
      extrude(poly([[-0.222, 0.534], [0.252, 0.534], [0.252, 0.655], [0.212, 0.69], [-0.182, 0.69], [-0.222, 0.655]]), DEEP, M.frame, 0); panelY = 0.611; lowBox(M.low);
      for (const s of [-1, 1]) extrude(poly([[CX + s * 0.241, -0.14], [CX + s * 0.26, -0.13], [CX + s * 0.26, 0.47], [CX + s * 0.241, 0.5]]), DEEP + 0.006, M.frame);
      along([...shape, shape[0]].map(([x, y]) => [CX + (x - CX) * 0.985, 0.259 + (y - 0.259) * 0.992]), 0.02); const inner = outline(0.008, new T.Path(), LOW + 0.004).getPoints(14).map(p => [p.x, p.y]); along(inner.slice(0, -1), 0.02);
    }
    // 發射道的隔板、活門
    box(P.RIGHT, P.RIGHT + 0.004, LOW, P.GATE, 0, 0.024, M.part); { const L = Math.hypot(P.OUT - P.RIGHT, 0.05), o = add(new T.BoxGeometry(L, 0.002, 0.02), M.pin, (P.OUT + P.RIGHT) / 2, P.GATE + 0.025, 0.012); o.rotation.z = Math.atan2(0.05, P.OUT - P.RIGHT); }
    // 12 道：隔片、洞、燈
    box(X0, P.RIGHT, LOW, 0, 0, 0.026, mat(M.strip, 0.45)); add(new T.PlaneGeometry(0.4, 0.06), (style === 'neon' ? flat : mat)('#ffffff', style === 'neon' ? { map: canvasTex(1024, 154, strip) } : 0.5, { map: canvasTex(1024, 154, strip) }), 0, -0.038, 0.0265, false);
    function strip(g, w, h) { g.fillStyle = M.strip; g.fillRect(0, 0, w, h); g.fillStyle = M.dot; for (let i = 0; i < 24; i++) { g.save(); g.translate(22 + i * 44, 138); if (style === 'retro') { g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); } else if (style === 'neon') g.fillRect(-16, -3, 32, 6); else { g.rotate(style === 'wood' ? Math.PI / 4 : i); g.fillRect(-6, -6, 12, 12); } g.restore(); } }
    const lamps = [], halos = [], marks = [], lampOff = new T.Color(c[0]), lampOn = new T.Color(c[1]), glow = canvasTex(64, 64, g => { const k = g.createRadialGradient(32, 32, 4, 32, 32, 32); k.addColorStop(0, `${c[2]}80`); k.addColorStop(0.4, `${c[2]}70`); k.addColorStop(1, `${c[2]}00`); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
    for (let i = 0; i <= P.LANES; i++) box(P.LEFT + P.PITCH * i - 0.0015, P.LEFT + P.PITCH * i + 0.0015, 0, P.DIV, 0, 0.024, M.div);
    const petalOn = new T.Color('#f0301c'), petal = new T.Shape(); petal.moveTo(0, 0); petal.bezierCurveTo(0.008, 0.002, 0.011, 0.014, 0.007, 0.024); petal.bezierCurveTo(0.004, 0.018, 0.001, 0.016, 0, 0.012); petal.closePath();
    for (let i = 0; i < P.LANES; i++) {
      const x = P.laneX(i), y = style === 'wood' ? 0.029 : 0.0625, lampM = flat(lampOff);
      if (style === 'wood') {   // 紅漆數字的木牌，中獎的道翻起小紅旗
        lampM.map = canvasTex(128, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#8a1a10'; g.font = '900 82px "Noto Sans TC", "PingFang TC", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 64, 70); });
        lamps.push(add(new T.PlaneGeometry(0.027, 0.03), lampM, x, y, 0.0012, false));
        const f = new T.Group(); f.position.set(x, 0.05, 0.002); root.add(f); add(new T.BoxGeometry(0.0016, 0.03, 0.0016), M.w2, -0.0085, 0.015, 0, true, f); add(new T.ShapeGeometry(poly([[-0.008, 0.029], [0.0115, 0.0205], [-0.008, 0.012]])), flat('#f01c10', { side: T.DoubleSide }), 0, 0, 0.001, true, f); marks.push({ o: f, at: 0, set: (o, t) => { o.scale.y = Math.max(0.001, t); o.visible = t > 0.02; } });
      } else {
        box(x - 0.0095, x + 0.0095, 0.001, 0.046, -0.02, 0.001, M.slot, false); box(x - 0.005, x + 0.005, 0.001, 0.04, 0.001, 0.0016, style === 'neon' ? flat('#1a3a6a') : steel, false);
        const seg = style === 'neon' ? 6 : 28, rim = add(new T.CylinderGeometry(0.0125, 0.0125, 0.002, seg), style === 'retro' ? M.chrome : M.slot, x, y, 0.0012, false), l = add(new T.CylinderGeometry(0.0108, 0.0108, 0.0024, seg), lampM, x, y, 0.0016, false); rim.rotation.x = l.rotation.x = Math.PI / 2; lamps.push(l);
        if (style === 'retro') for (const s of [-1, 1]) { const f = new T.Group(); f.position.set(x, 0.05, 0.0032); f.scale.x = s; root.add(f); const a = new T.Group(); f.add(a); add(new T.ShapeGeometry(petal), flat('#a89a80', { side: T.DoubleSide }), 0, 0, 0, false, a); marks.push({ o: a, lane: i, at: 0, set: (o, t) => { o.rotation.z = -t * 0.85; o.children[0].material.color.set('#a89a80').lerp(petalOn, t); } }); }   // 鬱金香：亮的時候花瓣打開
      }
      const q = new T.Mesh(new T.PlaneGeometry(0.056, 0.056), flat('#ffffff', { map: glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); q.position.set(x, y, 0.0045); root.add(q); halos.push(q);
    }
    // 昭和：兩邊的小風車，會轉
    const wheels = []; if (style === 'retro') { const t = canvasTex(256, 256, g => { g.translate(128, 128); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = i % 2 ? '#f7c232' : '#e0452a'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(50, -74, 0, -118); g.quadraticCurveTo(-16, -60, 0, 0); g.fill(); } g.fillStyle = '#fff8e8'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); }); for (const x of [-0.148, 0.148]) { const o = add(new T.PlaneGeometry(0.062, 0.062), mat('#ffffff', 0.6, { map: t, transparent: true }), x, 0.395, 0.001, false); wheels.push(o); } }
    // 釘子：每關重排
    let pins = null; const rod = (r, h) => { const g = new T.CylinderGeometry(r, r, h, 12); g.rotateX(Math.PI / 2); return g; };
    function layout(n) {
      faceM.map = art(n); faceM.needsUpdate = true;
      if (pins) { root.remove(pins); pins.traverse(o => o.geometry && o.geometry.dispose()); }
      pins = new T.Group(); root.add(pins);
      const all = P.createTable(n).pins, hard = all.filter(p => !p.soft), soft = all.filter(p => p.soft), put = (geo, mt, list, z) => { const o = new T.InstancedMesh(geo, mt, list.length); list.forEach((p, i) => o.setMatrixAt(i, m4.makeTranslation(p.x, p.y, z))); o.castShadow = style !== 'neon'; o.frustumCulled = false; pins.add(o); };
      put(rod(P.PIN * 1.05, 0.022), M.pin, hard, 0.011); put(style === 'wood' ? rod(P.PIN * 2, 0.0016) : new T.SphereGeometry(P.PIN * 1.9, 14, 12), M.pin, hard, 0.0225); put(rod(P.RUBBER * 1.1, 0.022), M.rubber, soft, 0.011); put(new T.SphereGeometry(P.RUBBER * 1.1, 16, 12), M.rubber, soft, 0.022);
      if (style === 'neon') put(new T.PlaneGeometry(0.018, 0.018), flat('#19c8ff', { map: dotTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), all, 0.0008);
    }
    const dotTex = style === 'neon' && canvasTex(64, 64, g => { const k = g.createRadialGradient(32, 32, 2, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(0.3, '#ffffff66'); k.addColorStop(1, '#ffffff00'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
    // 彈簧和拉桿
    const cx = P.START.x, spring = new T.Group(), rodG = new T.Group(), sm = style === 'wood' ? M.iron : style === 'neon' ? flat('#19e3ff') : steel; root.add(spring, rodG); for (let i = 0; i < 9; i++) add(new T.TorusGeometry(0.0078, 0.0013, 8, 20), sm, 0, 0, 0, true, spring).rotation.x = Math.PI / 2 - 0.25; spring.position.set(cx, 0, P.R + 0.001);
    add(new T.CylinderGeometry(0.0095, 0.0095, 0.006, 20), sm, 0, -0.003, 0, true, rodG); add(new T.CylinderGeometry(0.003, 0.003, 0.12, 12), style === 'wood' ? M.w2 : sm, 0, -0.064, 0, true, rodG); add(new T.SphereGeometry(0.0155, 24, 18), M.knob, 0, -0.116, 0.034, true, rodG).scale.y = 0.85; rodG.position.set(cx, P.FLOOR, P.R + 0.001);
    box(P.RIGHT + 0.004, X1, LOW - 0.02, LOW, 0, 0.02, M.slot);
    // 上面的燈箱、下面的盒子
    add(new T.PlaneGeometry(0.446, 0.446 * 340 / 1024), panelM, CX, panelY, DEEP + (style === 'retro' || style === 'wood' ? 0.005 : 0.001), false);
    box(BOX.l, BOX.r, BOX.y, BOX.y + BOX.h, DEEP - 0.016, DEEP - 0.0145, M.trayIn, false);
    for (const [a, b, e, d] of [[BOX.l - 0.005, BOX.r + 0.005, BOX.y - 0.005, BOX.y], [BOX.l - 0.005, BOX.l, BOX.y, BOX.y + BOX.h], [BOX.r, BOX.r + 0.005, BOX.y, BOX.y + BOX.h]]) box(a, b, e, d, DEEP - 0.016, DEEP + 0.008, M.tray);
    const glassy = style === 'wood' ? mat('#ffffff', 0.05, { envMapIntensity: 2.2 }) : M.ball, heap = new T.InstancedMesh(new T.SphereGeometry(0.0078, 18, 14), style === 'neon' ? flat('#a8f6ff') : glassy, MAX); heap.castShadow = true; heap.frustumCulled = false; root.add(heap);
    const tint = ['#4fd0c0', '#f06a5a', '#6a9cf0', '#f2c14a', '#8fd86a', '#c88af0']; for (let i = 0; i < MAX; i++) { heap.setMatrixAt(i, m4.makeTranslation(0, -9, 0)); if (style === 'wood') heap.setColorAt(i, col.set(tint[(i * 5) % 6])); }
    // 會跑的燈
    let bulb = null; if (bulbs.length) { bulb = new T.InstancedMesh(style === 'neon' ? new T.CylinderGeometry(0.0028, 0.0028, 1, 8) : new T.SphereGeometry(style === 'retro' ? 0.0062 : 0.0042, 12, 10), flat('#ffffff'), bulbs.length); bulbs.forEach((b, i) => { q4.setFromAxisAngle(v.set(0, 0, 1), (b.a || 0) - Math.PI / 2); bulb.setMatrixAt(i, m4.compose(new T.Vector3(b.x, b.y, DEEP + (style === 'cat' ? 0.002 : 0.006)), style === 'neon' ? q4 : new T.Quaternion(), style === 'neon' ? new T.Vector3(1, b.l, 1) : one)); bulb.setColorAt(i, white); }); bulb.frustumCulled = false; root.add(bulb); }
    let veil = null; if (style === 'neon') { veil = new T.Mesh(new T.PlaneGeometry(0.56, 0.9), flat('#ff2bd6', { transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); veil.position.set(CX, 0.26, DEEP + 0.02); root.add(veil); }   // 中了整台閃
    const ball = add(new T.SphereGeometry(P.R, 32, 24), M.ball, 0, 0, 0, style !== 'neon'); ball.visible = false;
    if (style === 'wood') M.ball.map = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#9fe8dc'; g.fillRect(0, 0, w, h); ['#f05a4a', '#fff8e8', '#2f6fd0'].forEach((k, i) => { g.strokeStyle = k; g.lineWidth = 20; g.beginPath(); g.moveTo(i * 85, 0); g.bezierCurveTo(i * 85 + 90, 40, i * 85 - 20, 90, i * 85 + 70, h); g.stroke(); }); });   // 玻璃彈珠裡的彩色花紋
    const tail = style === 'neon' ? Array.from({ length: 14 }, (_, i) => { const o = new T.Mesh(new T.PlaneGeometry(0.03, 0.03), flat(i % 2 ? '#ff2bd6' : '#19e3ff', { map: dotTex, transparent: true, opacity: 0.8 * (1 - i / 14), blending: T.AdditiveBlending, depthWrite: false })); o.visible = false; o.scale.setScalar(1.25 - i * 0.06); root.add(o); return o; }) : [], path = [];
    layout(arrange);
    return { root, layout, lamps, halos, marks, lampOff, lampOn, wheels, spring, rodG, heap, bulb, bulbs, veil, ball, tail, path, art: arts,
      dispose() { const ts = new Set(arts.filter(Boolean)); root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.dispose) o.dispose(); if (o.material && o.material !== panelM) { if (o.material.map) ts.add(o.material.map); o.material.dispose(); } }); ts.forEach(t => t.dispose()); } };
  }
  // 換造型。dir：從哪一邊滑進來（-1、0、1）
  function style(next, dir = 0) {
    if (!STYLES[next]) next = 'cat';
    if (next === id) return id;
    if (S) { scene.remove(S.root); S.dispose(); }
    id = next; S = build(id); scene.add(S.root); slide = calm ? 0 : dir;
    const [c, a, b, e] = STYLES[id].light; sun.color.set(c); sun.intensity = a; hemi.intensity = b; renderer.toneMappingExposure = e;
    if (sky.material.map) sky.material.map.dispose(); sky.material.map = canvasTex(1024, 640, (g, w, h) => drawSky(id, g, w, h)); sky.material.needsUpdate = true;
    plunger(pulled); if (lastPanel) panel(lastPanel); resize();
    return id;
  }
  function panel(s) { lastPanel = s; drawPanel(id, pc.getContext('2d'), 1024, 340, s); pt.needsUpdate = true; }
  function plunger(pull) { pulled = pull; const y = P.FLOOR - pull * 0.032; S.rodG.position.y = y; const n = S.spring.children.length, lo = LOW + 0.002, hi = y - 0.007; S.spring.children.forEach((o, i) => { o.position.y = lo + (hi - lo) * i / (n - 1); }); }

  let level = 0, slow = 0, seen = 0, before = 0;
  function quality() { const now = performance.now(), ms = now - before; before = now; if (ms > 200 || level === 2) return; seen++; if (ms > 27) slow++; if (seen >= 120) { if (slow > 60) { level++; if (level === 2) { renderer.shadowMap.enabled = false; sun.castShadow = false; } resize(); } seen = slow = 0; } }   // 跑不順就降畫質
  function resize() {
    const w = innerWidth, h = innerHeight, tall = w < h, top = tall ? 68 : 6, bottom = tall ? 10 : 6, side = tall ? 4 : 120;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [2.5, 1.6, 1][level])); renderer.setSize(w, h, false); camera.aspect = w / h;
    const y0 = -0.182 * K, y1 = (tall ? STYLES[id].top : P.TOP + 0.036) * K, wide = (X1 - X0 + 0.088) * K, px = Math.min((h - top - bottom) / (y1 - y0), (w - side * 2) / wide);   // 一單位有幾個像素
    const d = h / px / 2 / Math.tan(camera.fov * Math.PI / 360), free = h - top - bottom - (y1 - y0) * px, mid = (y0 + y1) / 2 + (top - bottom - free * 0.7) / 2 / px, x = CX * K;
    camera.position.set(x, mid, d + DEEP * K); camera.lookAt(x, mid, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  return {
    resize, style, panel, plunger,
    get id() { return id; },
    layout(n) { arrange = n; S.layout(n); },
    lamps(on) { lit = new Set(on); },
    ball(p, sink = 0) { S.ball.visible = !!p; if (!p) { S.path.length = 0; return; } const b = S.ball, old = b.position; if (id === 'wood') { b.rotation.x -= (p.y - old.y) / P.R; b.rotation.y += (p.x - old.x) / P.R; } b.position.set(p.x, p.y, P.R + 0.0015 - sink * 0.03); if (S.tail.length) { S.path.unshift([p.x, p.y]); if (S.path.length > 15) S.path.pop(); } },
    // 盒子裡有幾顆；多出來的從上面掉下來
    heap(n) { n = Math.min(MAX, n); for (let i = shown; i < n; i++) { drops[i].h = 0.05; drops[i].v = 0; drops[i].wait = (i - shown) * Math.min(0.07, 1.1 / (n - shown)); } shown = n; },
    hit(lane) { winLane = lane; blink = 1.2; flash = calm ? 0.3 : 1; },
    frame(dt) {
      clock += dt * (calm ? 0.3 : 1); flash *= Math.exp(-dt * 3); blink = Math.max(0, blink - dt); if (!blink) winLane = -1;
      slide *= Math.exp(-dt * 11); if (Math.abs(slide) < 0.002) slide = 0; S.root.position.x = slide * 3.2;
      const isOn = i => lit.has(i) && !(i === winLane && Math.sin(blink * 32) > 0);
      S.lamps.forEach((l, i) => { const on = isOn(i); l.material.color.copy(on ? S.lampOn : S.lampOff); S.halos[i].visible = on; });
      S.marks.forEach((m, i) => { const on = lit.has(m.lane ?? i); m.at += ((on ? 1 : 0) - m.at) * Math.min(1, dt * 22); m.set(m.o, m.at); });
      S.wheels.forEach((o, i) => { o.rotation.z += dt * (i ? -1.6 : 1.6) * (1 + flash * 8) * (calm ? 0 : 1); });
      if (S.bulb) { S.bulbs.forEach((b, i) => { if (id === 'neon') { const w = 0.5 + 0.5 * Math.sin(i * 0.22 - clock * 4); col.setHSL(0.52 + w * 0.36, 1, 0.56).lerp(white, Math.max(0, Math.sin(i * 0.11 - clock * 3)) ** 14 * 0.8); } else if (id === 'retro') { const t = (Math.floor(i / 2) + Math.floor(clock * 4)) % 2; col.set(t ? '#ffb03a' : '#8a3a10'); } else { const t = ((i - clock * 9) % 4 + 4) % 4; col.setHSL((i * 0.02 + clock * 0.05) % 1, 1, t < 1.4 ? 0.65 : 0.32); } S.bulb.setColorAt(i, col.lerp(white, flash * 0.7)); }); S.bulb.instanceColor.needsUpdate = true; }
      if (S.veil) S.veil.material.opacity = flash * 0.28;
      S.tail.forEach((o, i) => { const p = S.path[i + 1]; o.visible = !!p; if (p) o.position.set(p[0], p[1], P.R); });
      for (let i = 0; i < MAX; i++) { const d = drops[i], show = i < shown && d.wait <= 0; if (i < shown) { if (d.wait > 0) d.wait -= dt; else if (d.h > 0) { d.v += 1.6 * dt; d.h -= d.v * dt; if (d.h < 0) { d.h = 0; if (d.v > 0.15) { d.v *= -0.3; d.h = 0.0001; } } } } S.heap.setMatrixAt(i, show ? m4.makeTranslation(d.x, d.y + Math.max(0, d.h), d.z) : m4.makeTranslation(0, -9, 0)); } S.heap.instanceMatrix.needsUpdate = true;
      party.frame(dt); quality();
    },
    render() { renderer.render(scene, camera); },
    toScreen(x, y, z = DEEP) { v.set(x * K, y * K, z * K).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
    confetti() { party.confetti(new T.Vector3(0, 1.6, 0.6), 0.8); },
  };
}
