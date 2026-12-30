// 投籃機的 3D 畫面，座標和 hoop-physics.js 一樣
import * as T from '../vendor/three.js';
import { BALL, RIM, BOARD, CAGE, RAMP, HAND } from './hoop-physics.js';
import { createParty } from './party.js';

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.g = g; return t; };
const mat = (color, roughness = 0.6, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more });
const glow = color => new T.MeshBasicMaterial({ color, toneMapped: false });

export function createHoopScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(48, 1, 0.05, 40);
  scene.background = new T.Color('#141029');
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose();
  scene.add(new T.HemisphereLight('#ffe9d0', '#3a2a5c', 0.75));
  const sun = new T.DirectionalLight('#fff2da', 2.2); sun.position.set(0.6, 4.6, 2.6); sun.target.position.set(0, 1, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.9, bottom: -1.7, near: 0.5, far: 7 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.01; scene.add(sun, sun.target);
  const add = (geo, m, x, y, z, parent = scene, shadow = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);

  // 夜市：遠處的燈和攤位
  const sky = new T.Mesh(new T.PlaneGeometry(26, 14), new T.MeshBasicMaterial({ toneMapped: false, map: canvasTex(1024, 560, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#141029'); k.addColorStop(0.7, '#3a2152'); k.addColorStop(1, '#6e3550'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = i * 122 - 20, y = h * 0.62 + (i % 3) * 12; g.fillStyle = ['#7a2b38', '#2b5a72', '#7a5a22'][i % 3]; g.fillRect(x, y, 104, 34); g.fillStyle = '#ffd98a55'; g.fillRect(x + 6, y + 34, 92, 80); }
    for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(${['255,196,90', '255,120,96', '120,210,255', '255,240,205'][i % 4]},${0.1 + (i % 5) * 0.06})`; g.beginPath(); g.arc((i * 197) % w, h * 0.3 + (i * 83) % (h * 0.6), 4 + (i % 6) * 2.4, 0, 7); g.fill(); }
  }) })); sky.position.set(0, 2.4, -5.5); scene.add(sky);
  const lamp = new T.SphereGeometry(0.17, 18, 12), lampM = glow('#ff6a4d'), cap = mat('#e8b84a', 0.5), capG = new T.CylinderGeometry(0.08, 0.08, 0.04, 14);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.95, y = 3.35 - Math.cos((i - 3) * 0.5) * 0.25, o = new T.Mesh(lamp, lampM); o.scale.y = 0.82; o.position.set(x, y, -1.7); scene.add(o); add(capG, cap, x, y + 0.14, -1.7, scene, false); add(capG, cap, x, y - 0.14, -1.7, scene, false); }
  add(new T.PlaneGeometry(18, 12), mat('#3b3348', 0.95), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;

  // 機台
  const W = CAGE.half, red = mat('#d6382c', 0.4), dark = mat('#231d3d', 0.7), len = CAGE.front - CAGE.back, mid = (CAGE.front + CAGE.back) / 2, slope = Math.atan((RAMP.back - RAMP.front) / len);
  const felt = canvasTex(512, 1024, (g, w, h) => { g.fillStyle = '#2351a8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff55'; g.lineWidth = 8; g.strokeRect(26, 26, w - 52, h - 52); g.beginPath(); g.arc(w / 2, h * 0.3, 120, 0, 7); g.stroke(); g.strokeRect(w / 2 - 120, 26, 240, h * 0.3 - 26); });
  const ramp = add(box(W * 2, 0.04, len / Math.cos(slope)), [red, red, mat(0xffffff, 0.9, { map: felt }), red, red, red], 0, (RAMP.back + RAMP.front) / 2 - 0.02, mid); ramp.rotation.x = slope;
  add(box(W * 2 + 0.16, 0.5, 0.06), red, 0, 0.55, CAGE.front + 0.03);
  const plate = canvasTex(1024, 300, (g, w, h) => { g.fillStyle = '#d6382c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd257'; g.font = '900 170px system-ui, "Noto Sans TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('夜市投籃機', w / 2, h / 2 + 8); });
  add(new T.PlaneGeometry(0.58, 0.17), new T.MeshStandardMaterial({ map: plate, roughness: 0.5 }), 0, 0.7, CAGE.front + 0.062, scene, false);
  add(box(W * 2, 2.3, 0.05), mat(0xffffff, 0.7, { map: canvasTex(512, 900, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#5a2a86'); k.addColorStop(1, '#2a1a5c'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff12'; for (let i = 0; i < 12; i++) { g.save(); g.translate(w / 2, h * 0.36); g.rotate(i * Math.PI / 6); g.fillRect(-14, 0, 28, 900); g.restore(); } }) }), 0, 2.05, CAGE.back - 0.03);
  const netTex = (nx, ny) => { const t = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); for (const [a, b, c, d] of [[0, 0, w, h], [w, 0, 0, h]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(nx, ny); return t; };
  const sideM = new T.MeshBasicMaterial({ map: netTex(26, 20), transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false });
  const neon = [glow('#ff4d6d'), glow('#4dd2ff')];
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const n = new T.Mesh(new T.PlaneGeometry(len, 2.2), sideM); n.position.set(s * W, 1.95, mid); n.rotation.y = Math.PI / 2; scene.add(n);
    for (const z of [CAGE.back, 0.55]) { add(box(0.05, 2.5, 0.05), dark, s * (W + 0.025), 1.75, z); add(box(0.016, 2.3, 0.016), neon[i], s * (W + 0.02), 1.85, z + 0.033, scene, false); }
    add(box(0.05, 0.05, len * 0.52), dark, s * (W + 0.025), 3, 0.02); add(box(0.05, 0.3, len), red, s * (W + 0.025), 0.78, mid).rotation.x = slope;
  }
  // 計分板：時間、分數
  const led = canvasTex(1024, 330, () => {}), ledM = new T.MeshBasicMaterial({ map: led, toneMapped: false });
  add(box(1.3, 0.46, 0.1), red, 0, 2.86, -0.3); const panel = new T.Mesh(new T.PlaneGeometry(1.2, 0.387), ledM); panel.position.set(0, 2.86, -0.246); scene.add(panel);
  let ledKey = '';
  function setLed(time, score, goal, hot, on) {
    const k = [time, score, goal, hot, on].join(); if (k === ledKey) return; ledKey = k;
    const g = led.g; g.fillStyle = '#0c0816'; g.fillRect(0, 0, 1024, 330); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [x, name, val, c] of [[175, '時間', time, hot ? '#ff4d4d' : '#ffb52e'], [525, '分數', score, '#5dff9b'], [860, '過關', goal, '#4dd2ff']]) { g.fillStyle = '#fff6e3'; g.font = '700 62px system-ui, "Noto Sans TC", sans-serif'; g.fillText(name, x, 58); g.fillStyle = on ? c : '#4a3f63'; g.font = `900 ${String(val).length > 2 ? 155 : 190}px ui-monospace, "Roboto Mono", monospace`; g.fillText(val, x, 208); }
    led.needsUpdate = true;
  }

  // 會移動的籃框、籃板、籃網
  const hoop = new T.Group(); scene.add(hoop);
  add(box(W * 2, 0.04, 0.04), mat('#aeb6c4', 0.3, { metalness: 0.8 }), 0, 2.1, -0.42);
  add(box(0.12, 0.3, 0.14), dark, 0, 2.1, -0.36, hoop);
  const bh = BOARD.high - BOARD.low, face = canvasTex(720, 520, (g, w, h) => { g.fillStyle = '#fdfaf2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d6382c'; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22); g.lineWidth = 16; g.strokeRect(w / 2 - 125, h * 0.38, 250, h * 0.5); });
  add(box(BOARD.half * 2, bh, BOARD.thick), [dark, dark, dark, dark, mat(0xffffff, 0.35, { map: face }), dark], 0, (BOARD.high + BOARD.low) / 2, BOARD.z - BOARD.thick / 2, hoop);
  const rimM = mat('#f0642a', 0.35, { emissive: '#7a2000', metalness: 0.3 }), ring = add(new T.TorusGeometry(RIM.r, RIM.tube, 12, 44), rimM, 0, RIM.y, 0, hoop); ring.rotation.x = Math.PI / 2;
  add(box(0.1, 0.02, 0.09), rimM, 0, RIM.y, -0.23, hoop);
  const net = new T.Mesh(new T.CylinderGeometry(RIM.r, 0.115, 0.27, 28, 6, true), new T.MeshBasicMaterial({ map: netTex(11, 4), transparent: true, side: T.DoubleSide, depthWrite: false, alphaTest: 0.05 })); net.position.set(0, RIM.y - 0.135, 0); hoop.add(net);

  // 籃球
  const skin = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#e8742c'; g.fillRect(0, 0, w, h); g.fillStyle = '#00000012'; for (let i = 0; i < 1500; i++) g.fillRect((i * 97) % w, (i * 61) % h, 2, 2); g.strokeStyle = '#2a1712'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); for (const x of [0, w / 2, w]) { g.moveTo(x, 0); g.lineTo(x, h); } g.stroke(); for (const x of [w / 4, w * 3 / 4]) { g.beginPath(); g.ellipse(x, h / 2, 62, 92, 0, 0, 7); g.stroke(); } });
  const geo = new T.SphereGeometry(BALL.r, 28, 20), bm = mat(0xffffff, 0.62, { map: skin });
  const balls = Array.from({ length: BALL.count }, (_, i) => { const b = add(geo, bm, 0, -5, 0); b.rotation.set(i, i * 2, 0); return b; });
  const party = createParty(scene), v = new T.Vector3(), q = new T.Quaternion(), look = new T.Vector3();
  let sway = 0, shake = 0, push = 0, eyeZ = 4;

  function resize() {
    const w = innerWidth, h = innerHeight, tall = w < h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = tall ? 46 : 40; camera.updateProjectionMatrix();
    const pts = [[-W, 3.1, -0.25], [W, 3.1, -0.25], [-W, 1.5, 0], [W, 1.5, 0], [0, HAND.y - 0.2, HAND.z]], hi = tall ? 0.8 : 0.97, lo = tall ? -0.86 : -0.95;
    look.set(0, 1.8, 0);
    for (let z = 3; z < 12; z += 0.05) {
      let a, b, x;
      for (let k = 0; k < 4; k++) { eyeZ = z; camera.position.set(0, look.y + 0.1, z); camera.lookAt(look); camera.updateMatrixWorld(); a = 9; b = -9; x = 0; for (const p of pts) { v.set(...p).project(camera); x = Math.max(x, Math.abs(v.x)); a = Math.min(a, v.y); b = Math.max(b, v.y); } look.y += ((a + b) / 2 - (hi + lo) / 2) * z * Math.tan(camera.fov * Math.PI / 360); }
      if (x < 0.94 && b - a < hi - lo) break;
    }
    renderer.render(scene, camera);
  }
  return {
    renderer, resize, setLed,
    // spin：手上的球不轉，飛的時候往後轉，滾的時候照速度轉
    ball(i, p, vel, fly, dt) {
      const b = balls[i]; b.position.set(p.x, p.y, p.z);
      if (!vel) return;
      const wx = fly ? 9 : vel.z / BALL.r, wz = fly ? 0 : -vel.x / BALL.r, s = Math.hypot(wx, wz);
      if (s > 0.05) b.quaternion.premultiply(q.setFromAxisAngle(v.set(wx / s, 0, wz / s), s * dt));
    },
    hoop(x) { hoop.position.x = x; },
    swish() { sway = 1; }, clank(f) { shake = Math.min(1, f / 5); },
    frame(dt, zoom) {
      sway *= Math.exp(-dt * 5); shake *= Math.exp(-dt * 9); const t = performance.now();
      net.scale.set(1 - sway * 0.12 * Math.cos(t / 40), 1 + sway * 0.22 * Math.sin(t / 45), 1 - sway * 0.12 * Math.cos(t / 40));
      hoop.rotation.x = Math.sin(t / 22) * shake * 0.012;
      push += (zoom - push) * Math.min(1, dt * 4); camera.position.set(0, look.y + 0.1, eyeZ - push * 0.2); camera.lookAt(look);
      party.frame(dt);
    },
    render() { renderer.render(scene, camera); },
    toScreen(x, y, z) { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
    confetti() { party.confetti(new T.Vector3(0, 1.9, 0.6), 1); },
    hidePrize() { party.hide(); },
  };
}
