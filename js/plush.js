// 十種娃娃，全部用圓球和圓錐組成。大約 1.3 高，中心在肚子
import * as T from '../vendor/three.js';

export const ball = new T.SphereGeometry(1, 20, 14);
const cone = new T.CylinderGeometry(0, 1, 1, 14);
const cache = new Map();
const mat = (color, rough = 0.95) => { const k = color + rough; if (!cache.has(k)) cache.set(k, new T.MeshStandardMaterial({ color, roughness: rough })); return cache.get(k); };

export const PLUSH = {
  bear: { name: '熊熊', fur: '#a8693a', belly: '#f0d2a4' },
  rabbit: { name: '兔兔', fur: '#f7eef0', belly: '#ffc9d6', bow: '#5b8fc9' },
  pig: { name: '小豬', fur: '#f5a3b5', belly: '#ffd3dc', bow: '#5b8fc9' },
  frog: { name: '青蛙', fur: '#5fae4e', belly: '#e3f2b8' },
  cat: { name: '貓咪', fur: '#f0a04b', belly: '#fff0da', bow: '#2f8f83' },
  penguin: { name: '企鵝', fur: '#2f4668', belly: '#ffffff' },
  panda: { name: '熊貓', fur: '#fbfaf5', belly: '#ffffff', limb: '#26242b' },
  lion: { name: '獅子', fur: '#f2bc4e', belly: '#fff0c9', bow: '#2f8f83' },
  unicorn: { name: '獨角獸', fur: '#fbf7ff', belly: '#eadcff', bow: '#e88fa6' },
  dino: { name: '恐龍', fur: '#4fa79a', belly: '#f6e6a8', bow: '#f0853c' },
};

export function makePlush(kind) {
  const c = PLUSH[kind], g = new T.Group(), fur = mat(c.fur), light = mat(c.belly), limb = mat(c.limb || c.fur), dark = mat('#2a1a14', 0.35);
  const put = (geo, m, x, y, z, sx, sy = sx, sz = sx) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const add = (...a) => put(ball, ...a);
  const spike = (m, x, y, z, r, h, rz = 0, rx = 0) => { const o = put(cone, m, x, y, z, r, h, r); o.rotation.set(rx, 0, rz); return o; };
  // 身體、頭、手腳
  add(fur, 0, 0, 0, 0.36, 0.4, 0.31); add(light, 0, -0.02, 0.12, 0.25, 0.29, 0.22);
  add(fur, 0, 0.55, 0.02, 0.33, 0.3, 0.29);
  for (const s of [-1, 1]) {
    add(limb, s * 0.37, 0.12, 0.08, 0.12, 0.22, 0.12).rotation.z = s * 0.7;
    const foot = kind === 'penguin' ? mat('#f2a13c') : limb;
    add(foot, s * 0.23, -0.32, 0.2, 0.15, 0.14, 0.24);
    if (kind !== 'penguin') add(c.limb ? mat('#55525c') : light, s * 0.23, -0.31, 0.41, 0.1, 0.1, 0.04);
    if (kind !== 'frog') add(dark, s * 0.12, 0.6, kind === 'panda' ? 0.315 : 0.285, 0.034, 0.042, 0.025);
  }
  const snout = (m = light, w = 0.14) => { add(m, 0, 0.49, 0.25, w, 0.11, 0.1); add(dark, 0, 0.535, 0.345, 0.045, 0.032, 0.025); };
  const each = f => { f(-1); f(1); };
  if (kind === 'bear' || kind === 'panda' || kind === 'lion') each(s => { add(limb, s * 0.24, 0.79, 0, 0.115, 0.115, 0.07); if (kind !== 'panda') add(light, s * 0.24, 0.79, 0.045, 0.07, 0.07, 0.04); });
  if (kind === 'bear') snout();
  if (kind === 'panda') { each(s => { add(limb, s * 0.125, 0.585, 0.255, 0.078, 0.095, 0.05).rotation.z = s * -0.5; add(mat('#ffffff', 0.4), s * 0.112, 0.616, 0.338, 0.012); }); snout(); }
  if (kind === 'rabbit') { each(s => { add(fur, s * 0.13, 0.98, 0, 0.085, 0.27, 0.06).rotation.z = s * -0.16; add(light, s * 0.13, 0.98, 0.04, 0.05, 0.2, 0.035).rotation.z = s * -0.16; add(light, s * 0.2, 0.49, 0.22, 0.05, 0.04, 0.03); }); add(mat('#e88fa6', 0.5), 0, 0.53, 0.31, 0.036, 0.026, 0.02); add(fur, 0, 0.47, 0.26, 0.09, 0.05, 0.05); }
  if (kind === 'pig') { each(s => { spike(fur, s * 0.21, 0.83, 0.05, 0.1, 0.17, s * -0.5, 0.35); add(mat('#a8506a'), s * 0.045, 0.5, 0.385, 0.02, 0.03, 0.012); }); add(mat('#ee8aa0'), 0, 0.5, 0.31, 0.12, 0.09, 0.07); }
  if (kind === 'frog') { each(s => { add(fur, s * 0.17, 0.82, 0.1, 0.115); add(mat('#ffffff', 0.4), s * 0.17, 0.83, 0.17, 0.08, 0.08, 0.06); add(dark, s * 0.165, 0.83, 0.225, 0.04, 0.05, 0.02); add(mat('#f39aa8'), s * 0.22, 0.5, 0.215, 0.045, 0.03, 0.03); }); const m = new T.Mesh(new T.TorusGeometry(0.13, 0.013, 8, 20, Math.PI), dark); m.position.set(0, 0.52, 0.29); m.rotation.set(0.15, 0, Math.PI); g.add(m); }
  if (kind === 'cat') { each(s => { spike(fur, s * 0.19, 0.86, 0.02, 0.11, 0.22, s * -0.22); spike(mat('#f7b9a8'), s * 0.188, 0.85, 0.06, 0.06, 0.15, s * -0.22); add(light, s * 0.055, 0.49, 0.29, 0.07, 0.055, 0.05); for (const k of [-1, 1]) add(dark, s * 0.24, 0.5 + k * 0.022, 0.26, 0.085, 0.006, 0.006).rotation.set(0, s * 0.6, s * k * 0.12); }); add(mat('#e4607a', 0.5), 0, 0.525, 0.335, 0.03, 0.022, 0.02); for (const k of [-1, 0, 1]) add(mat('#c8742a'), k * 0.07, 0.81, 0.13, 0.018, 0.06, 0.05); }
  if (kind === 'penguin') { each(s => add(light, s * 0.1, 0.54, 0.13, 0.15, 0.2, 0.185)); spike(mat('#f2a13c', 0.6), 0, 0.5, 0.36, 0.055, 0.16, 0, Math.PI / 2); }
  if (kind === 'lion') { const mane = mat('#b8642a'); for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; add(mane, Math.cos(a) * 0.32, 0.55 + Math.sin(a) * 0.3, -0.03, 0.12, 0.12, 0.1); } snout(); }
  if (kind === 'unicorn') { const hues = ['#f28bb0', '#ffd257', '#7fc8e8', '#b79bff']; each(s => spike(fur, s * 0.2, 0.86, 0, 0.065, 0.2, s * -0.3)); spike(mat('#ffd257', 0.4), 0, 0.98, 0.12, 0.055, 0.32, 0, 0.18); hues.concat(hues).forEach((h, i) => add(mat(h), 0.02 + (i % 2) * 0.05, 0.9 - i * 0.09, -0.12 - Math.sin(i / 7 * 3) * 0.16, 0.1, 0.09, 0.1)); add(mat('#f28bb0'), -0.09, 0.82, 0.17, 0.09, 0.07, 0.07); add(mat('#ffd257'), 0.08, 0.83, 0.17, 0.08, 0.07, 0.07); add(light, 0, 0.48, 0.24, 0.17, 0.12, 0.11); each(s => add(mat('#b79bff'), s * 0.06, 0.5, 0.34, 0.016, 0.02, 0.012)); }
  if (kind === 'dino') { for (let i = 0; i < 6; i++) spike(mat('#f0853c'), 0, 0.93 - i * i * 0.022 - i * 0.07, 0.1 - i * 0.1, 0.075, 0.17, 0, -0.25 - i * 0.28); add(fur, 0, 0.48, 0.25, 0.2, 0.13, 0.14); each(s => { add(dark, s * 0.06, 0.54, 0.375, 0.014, 0.018, 0.012); add(mat('#f39aa8'), s * 0.2, 0.5, 0.25, 0.04, 0.028, 0.03); }); add(fur, 0, -0.25, -0.35, 0.13, 0.12, 0.25); }
  const bow = mat(c.bow || '#d8432f', 0.7);
  add(bow, -0.09, 0.27, 0.27, 0.09, 0.06, 0.04); add(bow, 0.09, 0.27, 0.27, 0.09, 0.06, 0.04); add(mat('#ffd257', 0.6), 0, 0.27, 0.3, 0.035);
  return g;
}
