// 得獎時的娃娃和彩帶
import * as T from '../vendor/three.js';
import { makePlush } from './plush.js';

// place()：娃娃要放哪裡、多大、面向哪裡 { pos, size, face }
export function createParty(scene) {
  const N = 130, bits = new T.InstancedMesh(new T.PlaneGeometry(0.022, 0.036), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), N), dummy = new T.Object3D(), fly = [];
  bits.frustumCulled = false; bits.visible = false;
  for (let i = 0; i < N; i++) bits.setColorAt(i, new T.Color(['#ffd257', '#ff7a6b', '#7fd6ff', '#fff6e3', '#b79bff'][i % 5]));
  scene.add(bits);
  let prize = null, t = 0;
  return {
    show(kind, { pos, size, face }) {
      this.hide();
      prize = new T.Group(); prize.toy = makePlush(kind); prize.add(prize.toy); prize.full = size; prize.position.copy(pos); prize.quaternion.copy(face); t = 0;
      scene.add(prize);
    },
    hide() { if (prize) scene.remove(prize); prize = null; },
    confetti(at, spread = 1) {
      fly.length = 0;
      for (let i = 0; i < N; i++) fly.push({ x: at.x + (Math.random() - 0.5) * 0.4 * spread, y: at.y, z: at.z + (Math.random() - 0.5) * 0.4 * spread, vx: (Math.random() - 0.5) * 2.4 * spread, vy: (1.2 + Math.random() * 2) * spread, vz: (Math.random() - 0.5) * spread, a: Math.random() * 6, s: 3 + Math.random() * 8 });
      bits.visible = true; bits.size = 0.5 + spread / 2;
    },
    frame(dt) {
      if (bits.visible) {
        let alive = false;
        fly.forEach((p, i) => {
          p.vy -= 2.2 * dt; p.vx *= 1 - dt; p.vy *= 1 - 1.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.s * dt;
          if (p.y > -0.5) alive = true;
          dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.a, p.a * 0.7, p.a * 0.3); dummy.scale.setScalar(bits.size); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix);
        });
        bits.instanceMatrix.needsUpdate = true; bits.visible = alive;
      }
      if (prize) { t += dt; const k = Math.min(1, t / 0.7), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; prize.scale.setScalar(Math.max(0.001, prize.full * e)); prize.toy.rotation.y = Math.sin(t * 0.9) * 0.5; }
    },
  };
}
