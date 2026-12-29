// 攤位的 3D 畫面
import * as T from '../vendor/three.js';
import { CAN, BAG, SHELF, HOME, BACK } from './physics.js';
import { ball, makePlush } from './plush.js';

const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const mat = (color, roughness = 0.8, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more });

function star(g, x, y, r, color) {
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  g.fill();
}
const LABELS = [['#d8432f', '#fff1d6', '#ffd257'], ['#1f7fa8', '#fff1d6', '#ffd257'], ['#f0a92e', '#fff1d6', '#d8432f'], ['#2b2f38', '#8d96a3', '#ffd257']];   // 最後一種是鐵罐
function canLook() {
  const side = LABELS.map(([a, b, c]) => mat(0xffffff, 0.38, { metalness: 0.25, map: paint(512, 256, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.fillStyle = b; g.fillRect(0, h * 0.24, w, h * 0.52);
    g.fillStyle = c; g.fillRect(0, h * 0.2, w, 8); g.fillRect(0, h * 0.77, w, 8);
    for (let i = 0; i < 4; i++) star(g, w * (i + 0.5) / 4, h * 0.5, 44, a);
  }) }));
  const metal = mat(0xd9dde2, 0.28, { metalness: 0.95 }), iron = mat('#4a505c', 0.4, { metalness: 0.9 });
  const { r, h } = CAN, k = 0.007;
  const body = new T.CylinderGeometry(r - 0.003, r - 0.003, h - k * 2, 28, 1, true);
  const ring = [[0, h / 2 - 0.009], [r - 0.012, h / 2 - 0.009], [r - 0.009, h / 2], [r - 0.002, h / 2], [r, h / 2 - 0.004], [r - 0.002, h / 2 - k - 0.003], [r - 0.006, h / 2 - k - 0.003]].map(p => new T.Vector2(...p));
  const top = new T.LatheGeometry(ring.reverse(), 28);
  return (i, heavy) => {
    const lid = heavy ? iron : metal, g = new T.Group(), a = new T.Mesh(body, side[heavy ? 3 : i % 3]), t = new T.Mesh(top, lid), b = new T.Mesh(top, lid);
    b.rotation.x = Math.PI;
    a.rotation.y = i * 1.3;
    a.castShadow = a.receiveShadow = true;
    t.castShadow = true;
    g.add(a, t, b);
    return g;
  };
}

function makeBag() {
  const geo = new T.SphereGeometry(1, 28, 20), p = geo.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {   // 把球壓成鼓鼓的方枕頭
    v.fromBufferAttribute(p, i);
    const k = 1 / Math.pow(Math.abs(v.x) ** 3.2 + Math.abs(v.y) ** 3.2 + Math.abs(v.z * 0.95) ** 2.2, 1 / 3);
    const seam = 1 - 0.05 * Math.exp(-((v.z * 9) ** 2));
    p.setXYZ(i, v.x * k * seam * 0.96, v.y * k * seam * 0.96, v.z * k * 0.8);
  }
  geo.computeVertexNormals();
  const map = paint(512, 256, (g, w, h) => {
    g.fillStyle = '#d8432f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4e3c1';
    for (let i = 0; i < 4; i++) if (i % 2) g.fillRect(w * i / 4, 0, w / 4, h);
    g.globalAlpha = 0.07; g.fillStyle = '#000';
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);
    for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1.5, h);
    g.globalAlpha = 1; g.strokeStyle = '#fff8'; g.lineWidth = 3; g.setLineDash([9, 7]);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * i / 4 + 7, 0); g.lineTo(w * i / 4 + 7, h); g.stroke(); }
  });
  const m = new T.Mesh(geo, mat(0xffffff, 0.95, { map })), g = new T.Group();
  m.castShadow = true;
  m.scale.setScalar(BAG.r);
  g.add(m);
  g.soft = m;
  return g;
}

// tent：整個攤位（會往後退）；shelf：放罐子的架子（會左右移動）
function booth(scene, tent, shelf) {
  let to = tent;
  const add = (geo, m, x, y, z, shadow = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = shadow; to.add(o); return o; };
  // 夜空和遠處的燈
  const sky = new T.Mesh(new T.PlaneGeometry(30, 14), new T.MeshBasicMaterial({ toneMapped: false, map: paint(1024, 512, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h);
    k.addColorStop(0, '#1b1633'); k.addColorStop(0.65, '#4a2a5c'); k.addColorStop(1, '#8c4a5e');
    g.fillStyle = k; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * w, y = h * (0.35 + Math.random() * 0.5), r = 4 + Math.random() * 11, c = ['255,210,87', '255,140,120', '130,210,255', '255,240,210'][i % 4];
      g.fillStyle = `rgba(${c},${0.12 + Math.random() * 0.3})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }) }));
  sky.position.set(0, 2.2, -5);
  scene.add(sky);
  to = scene;
  add(new T.PlaneGeometry(16, 10), mat('#5d4038', 0.95), 0, 0, 0, false).rotation.x = -Math.PI / 2;
  to = tent;
  // 後面的木板牆
  const wood = paint(1024, 512, (g, w, h) => {
    const n = 16;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? '#1d6a72' : '#237782'; g.fillRect(i * w / n, 0, w / n, h);
      g.fillStyle = '#0c3d44'; g.fillRect(i * w / n, 0, 3, h);
      g.strokeStyle = '#ffffff12'; g.lineWidth = 1.5;
      for (let j = 0; j < 4; j++) { const x = (i + 0.2 + j * 0.2) * w / n; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, h * 0.3, x - 6, h * 0.6, x + 3, h); g.stroke(); }
    }
  });
  add(new T.BoxGeometry(3.3, 3.2, 0.08), mat(0xffffff, 0.85, { map: wood }), 0, 1.6, BACK - 0.05, false);
  // 柱子
  const pole = mat('#fff1d6', 0.6);
  for (const s of [-1, 1]) add(new T.CylinderGeometry(0.05, 0.05, 3, 14), pole, s * 1.62, 1.5, 0.3);
  // 放罐子的架子和前面的布
  to = shelf;
  add(new T.BoxGeometry(SHELF.w, SHELF.thick, SHELF.d), mat('#c98a4b', 0.6), 0, SHELF.top - SHELF.thick / 2, 0);
  const cloth = paint(1024, 512, (g, w, h) => {
    const n = 12;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fff1d6' : '#d8432f'; g.fillRect(i * w / n, 0, w / n + 1, h); }
    g.fillStyle = '#ffd257'; g.fillRect(0, 0, w, 26);
  });
  add(new T.BoxGeometry(SHELF.w - 0.06, SHELF.top - SHELF.thick, SHELF.d - 0.08), mat(0xffffff, 0.95, { map: cloth }), 0, (SHELF.top - SHELF.thick) / 2, 0);
  to = tent;
  // 遮陽棚：一條一條，下緣是圓弧
  const n = 14, w = 3.6 / n, flap = new T.Shape();
  flap.moveTo(-w / 2, 0.42); flap.lineTo(w / 2, 0.42); flap.lineTo(w / 2, 0.08); flap.absarc(0, 0.08, w / 2, 0, Math.PI, true); flap.lineTo(-w / 2, 0.42);
  const fg = new T.ExtrudeGeometry(flap, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }), two = [mat('#d8432f', 0.85), mat('#fff1d6', 0.85)];
  for (let i = 0; i < n; i++) add(fg, two[i % 2], (i - (n - 1) / 2) * w, 2.42, 0.42, false);
  // 燈泡
  const bulb = new T.MeshBasicMaterial({ color: '#ffe9ae', toneMapped: false });
  for (let i = 0; i < 13; i++) { const o = new T.Mesh(ball, bulb); o.position.set((i - 6) * 0.26, 2.36 + 0.07 * Math.cos(i * Math.PI / 2), 0.5); o.scale.setScalar(0.03); tent.add(o); }
  // 牆上的獎品
  add(new T.BoxGeometry(3, 0.04, 0.24), mat('#c98a4b', 0.6), 0, 1.86, BACK + 0.12);
  ['rabbit', 'bear', 'panda', 'cat', 'dino'].forEach((kind, i) => { const o = makePlush(kind); o.scale.setScalar(0.27); o.position.set((i - 2) * 0.39, 2.0, BACK + 0.13); tent.add(o); });
}

export function createScene(canvas) {
  const view = canvas;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(56, 1, 0.05, 40);
  scene.background = new T.Color('#1b1633');
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  pm.dispose();
  scene.add(new T.HemisphereLight('#ffe9c9', '#4a2a4c', 0.7));
  const sun = new T.DirectionalLight('#fff0d0', 2.6);
  sun.position.set(1.3, 3.6, 2.6); sun.target.position.set(0, 0.9, -0.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 0.5, far: 7 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.01; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const tent = new T.Group(), shelf = new T.Group();
  tent.add(shelf);
  scene.add(tent);
  booth(scene, tent, shelf);

  const make = canLook(), bag = makeBag();
  scene.add(bag);
  let cans = [], eye = new T.Vector3(), look = new T.Vector3(), push = 0;

  // 彩帶
  const N = 130, bits = new T.InstancedMesh(new T.PlaneGeometry(0.022, 0.036), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), N), dummy = new T.Object3D(), fly = [];
  bits.frustumCulled = false; bits.visible = false;
  for (let i = 0; i < N; i++) bits.setColorAt(i, new T.Color(['#ffd257', '#ff7a6b', '#7fd6ff', '#fff6e3', '#b79bff'][i % 5]));
  scene.add(bits);
  let prize = null, prizeT = 0;

  const api = {
    T, scene, camera, renderer, bag,
    get cans() { return cans; },
    setLevel(level) {
      cans.forEach(c => scene.remove(c));
      cans = level.cans.map((c, i) => make(i, c.heavy));
      cans.forEach(c => scene.add(c));
      tent.position.z = -(level.far || 0);
      shelf.position.x = 0;
    },
    slide(x) { shelf.position.x = x; },
    resize() {
      const w = innerWidth, h = innerHeight, tall = w < h;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      eye.set(0, tall ? 1.72 : 1.5, 3.75); look.set(0, tall ? 1.12 : 1.17, 0);
      // 直拿時至少要看得到整個架子
      const need = 2 * Math.atan(0.8 / (3.75 * camera.aspect)) * 180 / Math.PI;
      camera.fov = Math.max(tall ? 56 : 45, Math.min(80, need));
      camera.updateProjectionMatrix();
      api.frame(0, 0);
    },
    // 沙包飛的時候，鏡頭跟著靠近一點
    frame(dt, want) {
      push += (want - push) * Math.min(1, dt * 3);
      camera.position.set(eye.x, eye.y - push * 0.12, eye.z - push * 0.75);
      camera.lookAt(look);
      if (bits.visible) {
        let alive = false;
        fly.forEach((p, i) => {
          p.vy -= 2.2 * dt; p.vx *= 1 - dt; p.vy *= 1 - 1.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.s * dt;
          if (p.y > -0.5) alive = true;
          dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.a, p.a * 0.7, p.a * 0.3); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix);
        });
        bits.instanceMatrix.needsUpdate = true;
        bits.visible = alive;
      }
      if (prize) {
        prizeT += dt;
        const k = Math.min(1, prizeT / 0.7), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
        prize.scale.setScalar(Math.max(0.001, prize.size * e));
        prize.position.y = prize.base + Math.sin(prizeT * 2.4) * 0.015;
        prize.rotation.y = Math.sin(prizeT * 0.9) * 0.55;
      }
    },
    showPrize(size, kind, up = 0) {   // up：放高一點，下面要留給名次表
      api.hidePrize();
      prize = makePlush(kind);
      prize.size = size * (camera.aspect < 1 ? 1 : 0.75); prize.base = (camera.aspect < 1 ? 1.42 : 1.36) + up; prizeT = 0;
      prize.position.set(up && camera.aspect > 1 ? 1.05 : 0, prize.base, 2);   // 橫拿時名次表在中間，娃娃站旁邊
      scene.add(prize);
    },
    // 把一隻娃娃畫成小圖（獎品櫃用），背景透明
    thumb(kind, target) {
      const n = target.width, sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 0.1, 20), l = new T.DirectionalLight('#fff0d0', 2.4);
      sc.environment = scene.environment; sc.environmentIntensity = 0.6;
      l.position.set(1.5, 3, 4); sc.add(l, new T.HemisphereLight('#ffffff', '#6a4a5c', 0.8), makePlush(kind));
      cam.position.set(0.5, 0.6, 4.1); cam.lookAt(0, 0.38, 0);
      renderer.setPixelRatio(1); renderer.setSize(n, n, false); renderer.setClearColor(0, 0);
      renderer.render(sc, cam);
      target.getContext('2d').drawImage(view, 0, 0);
    },
    hidePrize() { if (prize) scene.remove(prize); prize = null; },
    confetti() {
      fly.length = 0;
      for (let i = 0; i < N; i++) fly.push({ x: (Math.random() - 0.5) * 0.4, y: 1.25, z: 1.3 + Math.random() * 0.6, vx: (Math.random() - 0.5) * 2.4, vy: 1.4 + Math.random() * 2.2, vz: (Math.random() - 0.5) * 0.7, a: Math.random() * 6, s: 3 + Math.random() * 8 });
      bits.visible = true;
    },
    // 世界座標換成螢幕上的位置
    toScreen(x, y, z) { const v = new T.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
    render() { renderer.render(scene, camera); },
  };
  bag.position.set(HOME.x, HOME.y, HOME.z);
  return api;
}
