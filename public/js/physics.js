// 物理：罐子、架子、沙包。單位是公尺、公斤、秒。畫面和測試共用這一份
export const G = 9.81;
export const STEP = 1 / 120;
export const CAN = { r: 0.085, h: 0.21, mass: 0.13 };
export const BAG = { r: 0.078, mass: 0.44 };
export const SHELF = { top: 1.0, w: 1.3, d: 0.32, thick: 0.06 };
export const HOME = { x: 0, y: 1.0, z: 2.6 };   // 沙包拿在手上的位置
export const BACK = -1.05;                       // 後面布幕

// 丟的力道 0～1。滑得快：飛得快、打得高；太慢會掉在架子前面，太快會從上面飛過去
export const POWER = { min: 4.6, max: 11.5, angle: 23 * Math.PI / 180 };
export function aimHeight(power) {
  const v = POWER.min + (POWER.max - POWER.min) * power, a = POWER.angle, d = HOME.z;
  return { v, y: HOME.y + d * Math.tan(a) - G * d * d / (2 * v * v * Math.cos(a) ** 2) };
}
// 從 from 丟出去，經過架子平面上的 (x, 高度由力道決定)
export function throwVelocity(from, x, power) {
  const { v, y } = aimHeight(power), t = HOME.z / (v * Math.cos(POWER.angle));
  return { x: (x - from.x) / t, y: (y - from.y) / t + G * t / 2, z: -from.z / t };
}

export function pyramid(rows) {
  const list = [], gap = CAN.r * 2 + 0.006;
  for (let row = 0; row < rows; row++) {
    const n = rows - row;
    for (let i = 0; i < n; i++) list.push({ x: (i - (n - 1) / 2) * gap, y: SHELF.top + CAN.h * (row + 0.5) + 0.0005 * row, z: 0 });
  }
  return list;
}

export function createWorld(R, cans) {
  const world = new R.World({ x: 0, y: -G, z: 0 });
  world.timestep = STEP;
  world.lengthUnit = 0.15;
  world.numSolverIterations = 8;
  const fixed = (hx, hy, hz, x, y, z, friction, bounce = 0) =>
    world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(friction).setRestitution(bounce));
  fixed(6, 0.5, 6, 0, -0.5, 0, 0.8, 0.2);                                                              // 地板
  fixed(SHELF.w / 2, SHELF.thick / 2, SHELF.d / 2, 0, SHELF.top - SHELF.thick / 2, 0, 0.5);            // 架子
  fixed(SHELF.w / 2 - 0.03, (SHELF.top - SHELF.thick) / 2, SHELF.d / 2 - 0.04, 0, (SHELF.top - SHELF.thick) / 2, 0, 0.5);   // 架子下面的布
  fixed(4, 3, 0.1, 0, 3, BACK - 0.1, 0.5);                                                             // 後面布幕

  const bodies = cans.map(p => {
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setAngularDamping(0.25).setCcdEnabled(true));
    world.createCollider(R.ColliderDesc.cylinder(CAN.h / 2, CAN.r).setMass(CAN.mass).setFriction(0.42).setRestitution(0.22), b);
    return b;
  });
  let bag = null, hit = false;
  const last = bodies.map(() => 0);
  return {
    world, bodies,
    get bag() { return bag; },
    throwBag(from, vel) {
      this.removeBag();
      bag = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(from.x, from.y, from.z).setLinvel(vel.x, vel.y, vel.z).setAngvel({ x: -5, y: 1.5, z: 0 }).setCcdEnabled(true));
      // 沙包不會彈：碰撞的彈性取兩邊比較小的
      world.createCollider(R.ColliderDesc.ball(BAG.r).setMass(BAG.mass).setFriction(0.9).setRestitution(0).setRestitutionCombineRule(R.CoefficientCombineRule.Min), bag);
      hit = false;
    },
    removeBag() { if (bag) { world.removeRigidBody(bag); bag = null; } },
    // 走一步。回傳這一步的撞擊：罐子（速度突然改變多少）和沙包第一次碰到東西
    step() {
      const pre = bag && !hit ? bag.linvel() : null, vs = bodies.map(b => b.linvel());
      world.step();
      const out = { cans: [], bag: 0 };
      bodies.forEach((b, i) => {
        const v = b.linvel(), d = Math.hypot(v.x - vs[i].x, v.y - vs[i].y + (b.isSleeping() ? 0 : G * STEP), v.z - vs[i].z);
        if (d > 0.35 && last[i] <= 0) { out.cans.push({ i, force: d }); last[i] = 6; } else last[i]--;
      });
      if (pre) {
        const v = bag.linvel(), d = Math.hypot(v.x - pre.x, v.y - pre.y + G * STEP, v.z - pre.z);
        if (d > 0.5) { hit = true; bag.setLinearDamping(0.6); bag.setAngularDamping(6); out.bag = d; }
      }
      return out;
    },
    fallen: i => bodies[i].translation().y < SHELF.top - 0.05,
    count() { return bodies.filter((_, i) => this.fallen(i)).length; },
    // 都停下來了沒（掉到地上還在滾的不用等）
    calm() {
      const still = b => { const v = b.linvel(), w = b.angvel(); return b.isSleeping() || (Math.hypot(v.x, v.y, v.z) < 0.03 && Math.hypot(w.x, w.y, w.z) < 0.15); };
      return bodies.every((b, i) => this.fallen(i) || still(b)) && (!bag || (hit && (bag.translation().y < SHELF.top - 0.05 || still(bag))) || bag.translation().y < 0.2);
    },
    free() { world.free(); },
  };
}
