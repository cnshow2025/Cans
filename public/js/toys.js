// 滾球和投籃機攤位的玩具獎品，大小和娃娃差不多，正面朝 +z
import * as T from '../vendor/three.js';
import { ball, makePlush, PLUSH } from './plush.js';

const cone = new T.CylinderGeometry(0, 1, 1, 24), tube = new T.CylinderGeometry(1, 1, 1, 28), box = new T.BoxGeometry(1, 1, 1);
const cache = new Map();
const mat = (color, rough = 0.45, metal = 0) => { const k = [color, rough, metal].join(); if (!cache.has(k)) cache.set(k, new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side: T.DoubleSide })); return cache.get(k); };
const RED = '#d8432f', GOLD = '#f5b92e', BLUE = '#3f86d0', CREAM = '#fff1d6', DARK = '#2a2438', GREEN = '#3fa36a', PINK = '#ec8fae', PURPLE = '#7d5bb5';

const build = {
  lollipop(p) {
    p(tube, CREAM, 0, -0.15, 0, 0.035, 0.75, 0.035);
    p(tube, PINK, 0, 0.45, 0, 0.38, 0.11, 0.38).rotation.x = Math.PI / 2;
    for (let i = 0; i < 26; i++) { const a = i * 0.55, r = 0.03 + i * 0.0128; for (const z of [0.055, -0.055]) p(ball, i % 2 ? '#fff8ea' : '#e2506f', Math.cos(a) * r, 0.45 + Math.sin(a) * r, z, 0.05, 0.05, 0.02); }
    for (const s of [-1, 1]) p(ball, BLUE, s * 0.1, 0.02, 0.03, 0.1, 0.06, 0.03).rotation.z = s * 0.3;
  },
  ball(p, g) {
    const cs = [RED, '#fff8ea', GOLD, '#fff8ea', BLUE, '#fff8ea'];
    cs.forEach((c, i) => { const m = new T.Mesh(new T.SphereGeometry(0.52, 10, 24, i * Math.PI / 3, Math.PI / 3), mat(c, 0.3)); m.position.y = 0.2; m.rotation.set(0.5, 0.3, 0.25); g.add(m); });
    const cap = p(ball, '#fff8ea', 0, 0, 0, 0.1, 0.02, 0.1); cap.position.set(0, 0.52, 0).applyEuler(new T.Euler(0.5, 0.3, 0.25)); cap.position.y += 0.2; cap.rotation.set(0.5, 0.3, 0.25);
  },
  windmill(p) {
    p(tube, CREAM, 0, -0.1, -0.05, 0.03, 0.9, 0.03);
    [[RED, '#f28b7b'], [GOLD, '#ffe08a'], [GREEN, '#8fd6a8'], [BLUE, '#9cc9f2']].forEach(([c, d], i) => {
      const a = i * Math.PI / 2 + 0.4, x = Math.cos(a), y = Math.sin(a);
      p(ball, c, x * 0.24, 0.45 + y * 0.24, 0.01, 0.24, 0.145, 0.03).rotation.z = a;
      p(ball, d, x * 0.21 - y * 0.05, 0.45 + y * 0.21 + x * 0.05, 0.035, 0.19, 0.07, 0.025).rotation.z = a;
    });
    p(ball, GOLD, 0, 0.45, 0.07, 0.07);
  },
  duck(p) {
    const y = '#ffd23e';
    p(ball, y, 0, -0.02, -0.04, 0.4, 0.34, 0.46); p(ball, y, 0, 0.44, 0.14, 0.28); p(cone, y, 0, 0.18, -0.46, 0.14, 0.26, 0.12).rotation.x = -0.6;
    p(ball, '#f07a2e', 0, 0.38, 0.42, 0.14, 0.045, 0.12); p(ball, '#e2641c', 0, 0.345, 0.4, 0.11, 0.03, 0.09);
    for (const s of [-1, 1]) { p(ball, DARK, s * 0.12, 0.51, 0.37, 0.036, 0.046, 0.026); p(ball, '#f7bd24', s * 0.36, 0.03, -0.04, 0.09, 0.2, 0.28).rotation.x = -0.3; }
    p(ball, y, 0.02, 0.72, 0.1, 0.04, 0.09, 0.05);
  },
  train(p, g) {
    const h = new T.Group(); h.rotation.y = 0.6; g.add(h);
    const q = (...a) => { const o = p(...a); h.add(o); return o; };
    q(box, DARK, 0, -0.17, 0, 0.42, 0.08, 1); q(tube, RED, 0, 0.1, 0.16, 0.22, 0.62, 0.22).rotation.x = Math.PI / 2; q(tube, GOLD, 0, 0.1, 0.48, 0.23, 0.05, 0.23).rotation.x = Math.PI / 2; q(ball, '#fff8ea', 0, 0.14, 0.51, 0.08, 0.08, 0.03);
    q(box, BLUE, 0, 0.17, -0.3, 0.46, 0.62, 0.36); q(box, GOLD, 0, 0.51, -0.3, 0.56, 0.06, 0.46);
    for (const s of [-1, 1]) q(box, '#fff8ea', s * 0.231, 0.3, -0.3, 0.012, 0.2, 0.2);
    q(tube, DARK, 0, 0.4, 0.32, 0.055, 0.24, 0.055); q(cone, DARK, 0, 0.55, 0.32, 0.12, -0.14, 0.12); q(ball, GOLD, 0, 0.34, 0.06, 0.08, 0.1, 0.08);
    for (const s of [-1, 1]) for (const z of [0.34, 0.02, -0.32]) { q(tube, GOLD, s * 0.23, -0.2, z, 0.14, 0.06, 0.14).rotation.z = Math.PI / 2; q(tube, RED, s * 0.262, -0.2, z, 0.06, 0.02, 0.06).rotation.z = Math.PI / 2; }
  },
  robot(p) {
    const m = ['#9fb4c9', 0.35, 0.5];
    p(box, m, 0, 0.02, 0, 0.56, 0.5, 0.36); p(box, m, 0, 0.53, 0, 0.46, 0.36, 0.36); p(tube, DARK, 0, 0.31, 0, 0.09, 0.1, 0.09); p(box, DARK, 0, 0.56, 0.181, 0.36, 0.16, 0.012);
    for (const s of [-1, 1]) { p(ball, '#7ef0e4', s * 0.09, 0.56, 0.19, 0.048, 0.048, 0.02); p(tube, RED, s * 0.25, 0.53, 0, 0.07, 0.06, 0.07).rotation.z = Math.PI / 2; p(tube, m, s * 0.36, 0.05, 0.02, 0.06, 0.36, 0.06); p(ball, RED, s * 0.36, -0.17, 0.02, 0.09); p(ball, RED, s * 0.33, 0.24, 0, 0.09); p(tube, DARK, s * 0.15, -0.3, 0, 0.07, 0.16, 0.07); p(box, RED, s * 0.15, -0.41, 0.04, 0.22, 0.1, 0.32); }
    p(box, CREAM, 0, 0.05, 0.182, 0.34, 0.26, 0.012); p(ball, RED, -0.09, 0.09, 0.19, 0.035); p(ball, GOLD, 0, 0.09, 0.19, 0.035); p(ball, GREEN, 0.09, 0.09, 0.19, 0.035); p(box, DARK, 0, -0.02, 0.19, 0.22, 0.03, 0.01); p(box, DARK, 0, 0.43, 0.182, 0.16, 0.025, 0.01);
    p(tube, DARK, 0, 0.77, 0, 0.018, 0.14, 0.018); p(ball, RED, 0, 0.86, 0, 0.055);
  },
  rocket(p) {
    p(ball, '#f5f2ea', 0, 0.22, 0, 0.27, 0.56, 0.27); p(cone, RED, 0, 0.74, 0, 0.158, 0.34, 0.158); p(tube, RED, 0, -0.2, 0, 0.2, 0.08, 0.2);
    p(tube, GOLD, 0, 0.36, 0.23, 0.13, 0.06, 0.13).rotation.x = Math.PI / 2 - 0.12; p(tube, '#7fc8e8', 0, 0.363, 0.25, 0.095, 0.06, 0.095).rotation.x = Math.PI / 2 - 0.12;
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2 + Math.PI / 3, o = p(ball, BLUE, Math.cos(a) * 0.27, -0.12, Math.sin(a) * 0.27, 0.2, 0.24, 0.035); o.rotation.y = -a; }
    p(cone, '#f07a2e', 0, -0.35, 0, 0.13, -0.26, 0.13); p(cone, '#ffd23e', 0, -0.32, 0, 0.08, -0.19, 0.08);
  },
  crown(p, g) {
    const au = [GOLD, 0.25, 0.75], band = new T.Mesh(new T.CylinderGeometry(0.46, 0.42, 0.24, 40, 1, true), mat(...au)); band.position.y = 0; g.add(band);
    p(ball, '#8f2742', 0, 0.12, 0, 0.4, 0.34, 0.4); for (const y of [-0.12, 0.12]) { const t = new T.Mesh(new T.TorusGeometry(y < 0 ? 0.425 : 0.46, 0.028, 10, 44), mat(...au)); t.position.y = y; t.rotation.x = Math.PI / 2; g.add(t); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 2, x = Math.cos(a), z = Math.sin(a), o = p(cone, au, x * 0.465, 0.31, z * 0.465, 0.13, 0.38, 0.045); o.rotation.y = -a + Math.PI / 2; p(ball, i % 2 ? '#fff8ea' : RED, x * 0.465, 0.52, z * 0.465, 0.05); p(ball, [RED, BLUE, GREEN, PURPLE][i % 4], x * 0.45, 0, z * 0.45, 0.055); }
  },
  castle(p) {
    const wall = '#f3d9ec', roof = PURPLE;
    p(box, wall, 0, -0.08, 0, 0.72, 0.5, 0.5);
    for (const [x, z, h, r] of [[-0.38, 0.22, 0.72, 0.15], [0.38, 0.22, 0.72, 0.15], [-0.38, -0.22, 0.86, 0.15], [0.38, -0.22, 0.86, 0.15], [0, -0.05, 1.02, 0.19]]) { p(tube, wall, x, -0.33 + h / 2, z, r, h, r); p(cone, roof, x, -0.33 + h + 0.16, z, r * 1.3, 0.34, r * 1.3); p(ball, GOLD, x, -0.33 + h + 0.35, z, 0.035); p(box, DARK, x, -0.33 + h - 0.16, z + r, 0.06, 0.12, 0.02); }
    for (let i = -2; i < 3; i++) p(box, wall, i * 0.12, 0.2, 0.23, 0.07, 0.08, 0.05);
    p(tube, '#8a4b2c', 0, -0.13, 0.245, 0.12, 0.03, 0.12).rotation.x = Math.PI / 2; p(box, '#8a4b2c', 0, -0.23, 0.245, 0.24, 0.2, 0.03); p(ball, GOLD, 0.06, -0.2, 0.265, 0.02);
    p(tube, GREEN, 0, -0.36, 0, 0.66, 0.06, 0.5);
  },
  trophy(p, g) {
    const au = [GOLD, 0.2, 0.85];
    const cup = new T.Mesh(new T.LatheGeometry([[0, 0.12], [0.1, 0.13], [0.24, 0.24], [0.33, 0.44], [0.36, 0.72], [0.39, 0.78], [0.36, 0.78], [0.3, 0.5], [0, 0.3]].map(a => new T.Vector2(...a)), 40), mat(...au)); g.add(cup);
    p(tube, au, 0, 0.03, 0, 0.05, 0.24, 0.05); p(ball, au, 0, 0.03, 0, 0.085, 0.05, 0.085); p(cone, au, 0, -0.11, 0, 0.22, 0.14, 0.22); p(tube, '#5a2a78', 0, -0.26, 0, 0.27, 0.2, 0.27); p(box, au, 0, -0.26, 0.262, 0.24, 0.1, 0.03);
    for (const s of [-1, 1]) { const t = new T.Mesh(new T.TorusGeometry(0.17, 0.035, 10, 26, Math.PI * 1.25), mat(...au)); t.position.set(s * 0.37, 0.52, 0); t.rotation.z = s > 0 ? -Math.PI * 0.62 : Math.PI * 0.37; g.add(t); }
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; p(ball, RED, Math.sin(a) * 0.065, 0.53 + Math.cos(a) * 0.065, 0.335, 0.055, 0.055, 0.03); } p(ball, '#fff8ea', 0, 0.53, 0.355, 0.05, 0.05, 0.025);
  },
  // ===== 投籃機：夜市主題 =====
  boba(p, g) {
    const cup = new T.Mesh(new T.CylinderGeometry(0.31, 0.23, 0.86, 32, 1, true), new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, roughness: 0.1, side: T.DoubleSide, depthWrite: false })); cup.position.y = 0.1; g.add(cup);
    const tea = new T.Mesh(new T.CylinderGeometry(0.29, 0.222, 0.72, 32), mat('#c98d5c', 0.35)); tea.position.y = 0.04; g.add(tea);
    for (let i = 0; i < 22; i++) { const a = i * 2.4, y = -0.27 + Math.floor(i / 8) * 0.085; p(ball, '#2b1712', Math.cos(a) * (0.225 + y * 0.04), y, Math.sin(a) * (0.225 + y * 0.04), 0.045); }
    p(tube, '#fff1d6', 0, 0.55, 0, 0.325, 0.05, 0.325); p(tube, PINK, 0.06, 0.72, 0, 0.045, 0.56, 0.045).rotation.z = -0.14;
    p(ball, '#fff8ea', 0, 0.1, 0.262, 0.15, 0.15, 0.02); for (const s of [-1, 1]) p(ball, DARK, s * 0.05, 0.13, 0.283, 0.016, 0.022, 0.01); p(ball, RED, 0, 0.07, 0.283, 0.03, 0.015, 0.01);
  },
  tanghulu(p) {
    p(tube, '#d9a86a', 0, 0.12, 0, 0.022, 1.25, 0.022);
    for (let i = 0; i < 5; i++) { const y = -0.12 + i * 0.215; p(ball, ['#d3202c', 0.08], 0, y, 0, 0.125); p(ball, '#ffd9d0', -0.045, y + 0.05, 0.105, 0.022, 0.03, 0.01); p(cone, GREEN, 0, y + 0.118, 0, 0.05, 0.03, 0.05); }
  },
  goldfish(p, g) {
    const bag = new T.Mesh(new T.SphereGeometry(0.44, 30, 22), new T.MeshStandardMaterial({ color: '#9fdcff', transparent: true, opacity: 0.26, roughness: 0.06, depthWrite: false })); bag.position.y = 0.05; bag.scale.set(1, 1.05, 0.8); g.add(bag);
    const f = '#ff6a1f'; p(ball, f, -0.02, 0.05, 0.05, 0.17, 0.11, 0.09); for (const s of [-1, 1]) { p(ball, '#ff9a4d', 0.2, 0.05 + s * 0.055, 0.05, 0.11, 0.05, 0.015).rotation.z = s * 0.6; p(ball, DARK, -0.11, 0.08, 0.05 + s * 0.075, 0.02); } p(ball, '#ff9a4d', 0, 0.15, 0.05, 0.08, 0.05, 0.012); p(ball, '#fff1d6', -0.03, 0, 0.06, 0.12, 0.05, 0.08);
    for (const [x, y, r] of [[-0.22, 0.2, 0.025], [-0.17, 0.28, 0.018], [-0.25, 0.32, 0.014]]) p(ball, '#ffffff', x, y, 0.1, r);
    p(cone, '#c9ecff', 0, 0.55, 0, 0.13, 0.16, 0.1); p(cone, '#c9ecff', 0, 0.7, 0, 0.13, -0.18, 0.1); p(tube, RED, 0, 0.62, 0, 0.05, 0.05, 0.05); for (const s of [-1, 1]) p(ball, RED, s * 0.08, 0.62, 0.03, 0.08, 0.045, 0.03).rotation.z = s * 0.4;
  },
  gacha(p, g) {
    p(box, RED, 0, -0.12, 0, 0.56, 0.56, 0.5); p(box, '#a8201a', 0, -0.42, 0, 0.62, 0.07, 0.56); p(box, GOLD, 0, 0.18, 0, 0.6, 0.05, 0.54);
    const c = [PINK, BLUE, GOLD, GREEN, PURPLE, '#ff8a2b']; for (let i = 0; i < 17; i++) { const a = i * 2.4, r = i % 6 ? 0.16 : 0.03, y = 0.3 + Math.floor(i / 6) * 0.15; p(ball, c[i % 6], Math.cos(a) * r, y, Math.sin(a) * r, 0.088); }
    const dome = new T.Mesh(box, new T.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false })); dome.position.set(0, 0.47, 0); dome.scale.set(0.54, 0.54, 0.48); g.add(dome); p(box, RED, 0, 0.77, 0, 0.58, 0.07, 0.52);
    p(tube, '#fff1d6', 0, 0, 0.255, 0.12, 0.03, 0.12).rotation.x = Math.PI / 2; p(box, '#8d96a3', 0, 0, 0.29, 0.19, 0.05, 0.04).rotation.z = 0.5; p(box, DARK, 0, -0.26, 0.252, 0.26, 0.14, 0.012);
  },
  boombox(p, g) {
    p(box, '#2a2f45', 0, 0.1, 0, 1.04, 0.56, 0.26); p(box, '#e0218a', 0, 0.4, 0, 1.06, 0.04, 0.28);
    for (const s of [-1, 1]) { p(tube, '#c3cbd8', s * 0.32, 0.05, 0.13, 0.19, 0.03, 0.19).rotation.x = Math.PI / 2; p(tube, DARK, s * 0.32, 0.05, 0.142, 0.155, 0.03, 0.155).rotation.x = Math.PI / 2; p(ball, '#18c7e8', s * 0.32, 0.05, 0.155, 0.07, 0.07, 0.03); p(tube, '#2a2f45', s * 0.42, 0.52, 0, 0.025, 0.24, 0.025); p(tube, GOLD, s * 0.4, 0.32, 0.135, 0.035, 0.03, 0.035).rotation.x = Math.PI / 2; }
    p(box, '#c3cbd8', 0, 0.64, 0, 0.9, 0.05, 0.06); p(box, '#fff1d6', 0, 0.06, 0.133, 0.24, 0.17, 0.02); for (const s of [-1, 1]) p(tube, DARK, s * 0.055, 0.06, 0.145, 0.035, 0.01, 0.035).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) p(box, [RED, GOLD, GREEN, BLUE, PINK][i], -0.12 + i * 0.06, 0.28, 0.135, 0.04, 0.05, 0.02);
  },
  lantern(p, g) {
    const m = new T.Mesh(ball, new T.MeshStandardMaterial({ color: '#e0261c', emissive: '#c8200f', emissiveIntensity: 0.55, roughness: 0.6 })); m.position.y = 0.25; m.scale.set(0.44, 0.38, 0.44); g.add(m);
    for (let i = 0; i < 10; i++) { const t = new T.Mesh(new T.TorusGeometry(1, 0.012, 6, 36), mat(GOLD)); t.position.y = 0.25; t.scale.set(0.445, 0.385, 1); t.rotation.y = i * Math.PI / 10; g.add(t); }
    for (const y of [0.6, -0.1]) p(tube, GOLD, 0, y, 0, 0.18, 0.08, 0.18); p(tube, GOLD, 0, 0.74, 0, 0.012, 0.22, 0.012); for (let i = 0; i < 9; i++) { const a = i * 0.7; p(tube, '#ffb52e', Math.cos(a) * 0.1, -0.3, Math.sin(a) * 0.1, 0.014, 0.34, 0.014); } p(ball, RED, 0, -0.15, 0, 0.08, 0.05, 0.08);
  },
  skateboard(p, g) {
    const h = new T.Group(); h.position.y = 0.2; h.rotation.set(0.95, 0, -0.55); g.add(h); const q = (...a) => { const o = p(...a); h.add(o); return o; };
    q(box, '#3a6cf0', 0, 0, 0, 0.34, 0.035, 0.86); for (const s of [-1, 1]) { q(tube, '#3a6cf0', 0, 0.022, s * 0.44, 0.17, 0.035, 0.2).rotation.x = -s * 0.25; q(box, '#c3cbd8', 0, -0.06, s * 0.28, 0.24, 0.06, 0.07); for (const k of [-1, 1]) q(tube, '#6dff9a', k * 0.16, -0.1, s * 0.28, 0.065, 0.07, 0.065).rotation.z = Math.PI / 2; }
    for (let i = 0; i < 5; i++) q(box, ['#e0218a', '#18c7e8', GOLD, '#ff7a1a', '#6dff9a'][i], (i - 2) * 0.05, 0.02, (i - 2) * 0.13, 0.3, 0.006, 0.05).rotation.y = 0.5;
  },
  guitar(p, g) {
    const h = new T.Group(); h.rotation.z = -0.5; h.position.set(-0.08, 0.12, 0); g.add(h); const q = (...a) => { const o = p(...a); h.add(o); return o; };
    q(ball, '#d6202c', 0, -0.2, 0, 0.3, 0.24, 0.07); q(ball, '#d6202c', 0, 0.06, 0, 0.23, 0.2, 0.07); for (const s of [-1, 1]) q(cone, '#d6202c', s * 0.17, 0.2, 0, 0.08, 0.28, 0.055).rotation.z = -s * 0.35; q(ball, '#fff8ea', 0.05, -0.1, 0.035, 0.16, 0.2, 0.05);
    q(box, '#8a4b2c', 0, 0.52, 0.045, 0.075, 0.86, 0.045); for (let i = 0; i < 9; i++) q(box, GOLD, 0, 0.2 + i * 0.08, 0.069, 0.075, 0.008, 0.006); q(box, '#d6202c', 0.02, 1, 0.03, 0.14, 0.2, 0.04).rotation.z = -0.15; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) q(ball, '#e8edf5', s * 0.095 + 0.02, 0.93 + i * 0.065, 0.03, 0.02);
    for (const y of [-0.02, -0.16]) q(box, DARK, 0, y, 0.082, 0.14, 0.045, 0.02); q(box, '#c3cbd8', 0, -0.27, 0.08, 0.16, 0.04, 0.025); for (let i = 0; i < 4; i++) q(box, '#f5f7fb', (i - 1.5) * 0.017, 0.33, 0.092, 0.003, 1.2, 0.003);
  },
  minihoop(p, g) {
    p(box, '#1b1530', 0, -0.36, 0, 0.7, 0.1, 0.62); p(box, '#e2b071', 0, -0.2, 0.06, 0.56, 0.04, 0.5).rotation.x = 0.25; p(box, '#d61f2c', 0, -0.27, 0.3, 0.7, 0.2, 0.05); p(box, '#1b0f6b', 0, 0.34, -0.22, 0.58, 0.98, 0.04); p(box, '#18c7e8', 0, 0.68, -0.195, 0.48, 0.16, 0.01);
    for (const s of [-1, 1]) { p(tube, ['#ff3bd0', 0.3], s * 0.34, 0.3, 0.03, 0.022, 1.22, 0.022).rotation.x = -0.42; p(tube, ['#22e0ff', 0.3], s * 0.39, 0.32, 0.05, 0.016, 1.3, 0.016).rotation.x = -0.42; } p(tube, ['#ff3bd0', 0.3], 0, 0.87, -0.23, 0.022, 0.7, 0.022).rotation.z = Math.PI / 2;
    p(box, '#fff8ea', 0, 0.36, -0.13, 0.36, 0.26, 0.02); p(box, RED, 0, 0.33, -0.118, 0.14, 0.1, 0.006); const t = new T.Mesh(new T.TorusGeometry(0.1, 0.012, 8, 26), mat('#ff5a1f')); t.position.set(0, 0.24, 0); t.rotation.x = Math.PI / 2; g.add(t); p(ball, '#f0702a', 0, 0.2, 0, 0.078); p(ball, '#f0702a', 0.14, -0.1, 0.16, 0.078); p(ball, '#1f3f8f', -0.13, -0.1, 0.16, 0.078);
  },
  goldball(p, g) {
    const au = [GOLD, 0.18, 0.9]; p(ball, au, 0, 0.42, 0, 0.36); for (const r of [[0, 0, 0], [0, Math.PI / 2, 0], [Math.PI / 2, 0, 0]]) { const t = new T.Mesh(new T.TorusGeometry(0.361, 0.012, 8, 48), mat('#7a4a08', 0.5)); t.position.y = 0.42; t.rotation.set(...r); g.add(t); }
    for (const s of [-1, 1]) { const t = new T.Mesh(new T.TorusGeometry(0.29, 0.012, 8, 44), mat('#7a4a08', 0.5)); t.position.set(s * 0.215, 0.42, 0); t.rotation.y = Math.PI / 2; g.add(t); }
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; p(ball, au, Math.cos(a) * 0.13, -0.02, Math.sin(a) * 0.13, 0.05, 0.16, 0.05); } p(cone, au, 0, -0.14, 0, 0.26, 0.16, 0.26); p(tube, '#5a2a78', 0, -0.3, 0, 0.32, 0.2, 0.32); p(box, au, 0, -0.3, 0.315, 0.3, 0.1, 0.03);
  },
};
export const TOYS = { boba: '珍珠奶茶', tanghulu: '糖葫蘆', goldfish: '小金魚', gacha: '扭蛋機', boombox: '手提音響', lantern: '紅燈籠', skateboard: '滑板', guitar: '電吉他', minihoop: '迷你投籃機', goldball: '黃金籃球獎座',
  lollipop: '棒棒糖', ball: '彩色大球', windmill: '風車', duck: '小鴨', train: '小火車', robot: '機器人', rocket: '火箭', crown: '皇冠', castle: '城堡', trophy: '冠軍獎盃' };

export function makePrize(kind) {
  if (!build[kind]) return makePlush(kind);
  const g = new T.Group();
  build[kind]((geo, m, x, y, z, sx, sy = sx, sz = sx) => { const o = new T.Mesh(geo, Array.isArray(m) ? mat(...m) : mat(m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; }, g);
  return g;
}
export const nameOf = kind => TOYS[kind] || PLUSH[kind].name;
