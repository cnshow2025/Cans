// 全園共用的獎品櫃：看收集到哪些，點一個拿出來轉著看
import * as T from '../vendor/three.js';
import { allPrizes } from './prizes.js';
import { makePrize, nameOf } from './toys.js';
import { $, tag, button } from './ui.js';
import { autoUpdate, goTo, onBack } from './pwa.js';

const view = $('view'), data = allPrizes();
let turn = 0, toy = null, drag = null, running = false, last = 0;

function boot() {
  const renderer = new T.WebGLRenderer({ canvas: view, antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.setClearColor(0, 0);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 0.1, 30), pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6; pm.dispose();
  const sun = new T.DirectionalLight('#fff0d0', 2.4); sun.position.set(1.5, 3, 4); scene.add(sun, new T.HemisphereLight('#ffffff', '#6a4a5c', 0.8));
  const holder = new T.Group(); scene.add(holder);
  const put = (kind, size = 1) => { holder.clear(); toy = makePrize(kind); holder.add(toy); holder.scale.setScalar(size); holder.rotation.set(0, 0, 0); };
  // 小圖：同一個畫布輪流畫，再印到每一格
  const thumb = (kind, to) => { put(kind); renderer.render(scene, camera); to.getContext('2d').drawImage(view, 0, 0); };
  const aim = d => { camera.position.set(d * 0.13, 0.3 + d * 0.09, d); camera.lookAt(0, 0.24, 0); };
  renderer.setPixelRatio(1); renderer.setSize(200, 200, false); camera.aspect = 1; camera.updateProjectionMatrix(); aim(4);

  const got = data.flatMap(b => b.list).filter(p => p.has).length, all = data.flatMap(b => b.list).length;
  $('note').textContent = got === all ? '全部收集到了！' : `收集到 ${got} 個，還有 ${all - got} 個`;
  $('booths').replaceChildren(...data.map(b => {
    const s = document.createElement('section'), h = tag('h2', b.booth), g = document.createElement('div');
    h.append(tag('span', `${b.list.filter(p => p.has).length}／${b.list.length}`));
    g.className = 'prizes';
    g.append(...b.list.map(p => { const c = document.createElement('canvas'); c.width = c.height = 200; thumb(p.kind, c); const e = button([c, tag('span', p.has ? nameOf(p.kind) : '？'), tag('small', p.note)], () => open(p)); e.disabled = !p.has; return e; }));
    s.append(h, g);
    return s;
  }));

  function resize() {
    if (!running) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    const wide = camera.aspect > 1;
    aim(wide ? 6.2 : Math.max(4.6, 3.1 / camera.aspect)); camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (wide ? 0.2 : 0.1), innerWidth, innerHeight);
  }
  function open(p) {
    put(p.kind, p.size); turn = 0;
    $('name').textContent = nameOf(p.kind); $('from').textContent = p.from;
    $('shelf').hidden = true; $('result').hidden = false;
    running = true; resize(); last = performance.now(); requestAnimationFrame(tick);
  }
  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!drag) turn += dt * 0.8;
    holder.rotation.y = turn;
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  $('close').onclick = () => { running = false; $('result').hidden = true; $('shelf').hidden = false; };
  addEventListener('resize', resize);
}
view.addEventListener('pointerdown', e => { drag = { id: e.pointerId, x: e.clientX }; });
addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { turn += (e.clientX - drag.x) * 0.012; drag.x = e.clientX; } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { drag = null; });
const from = /\/(cans|roll|hoop|air)\.html/.exec(document.referrer), back = () => goTo(from && document.referrer.startsWith(location.origin) ? `${from[1]}.html` : './');   // 從哪個攤位來，就回哪個攤位
$('back').onclick = back; onBack(back);
try { boot(); $('loading').remove(); } catch (e) { console.error(e); $('loading').textContent = '這支手機的瀏覽器開不了 3D 畫面，請更新 Chrome 或 Safari 後再試一次。'; }
autoUpdate(() => !running);
