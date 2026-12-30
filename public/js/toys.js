// 滾球攤位的十種玩具獎品，大小和娃娃差不多，正面朝 +z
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
};
export const TOYS = { lollipop: '棒棒糖', ball: '彩色大球', windmill: '風車', duck: '小鴨', train: '小火車', robot: '機器人', rocket: '火箭', crown: '皇冠', castle: '城堡', trophy: '冠軍獎盃' };

export function makePrize(kind) {
  if (!build[kind]) return makePlush(kind);
  const g = new T.Group();
  build[kind]((geo, m, x, y, z, sx, sy = sx, sz = sx) => { const o = new T.Mesh(geo, Array.isArray(m) ? mat(...m) : mat(m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; }, g);
  return g;
}
export const nameOf = kind => TOYS[kind] || PLUSH[kind].name;
