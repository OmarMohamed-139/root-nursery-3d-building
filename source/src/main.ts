import './style.css';
import * as THREE from 'three';
import { BOOK_URL, ROOMS, T, type Lang, type View } from './content';
import { Rig, type Shot } from './rig';
import { UI, roomById, type State } from './ui';
import { atlas, drawArt } from './world/art';
import { Stage, buildShell, type CutWall } from './world/building';
import { FH, U, V, X, Z, ZONES, calm, makeMaterials, small } from './world/kit';
import { furnish } from './world/rooms';
import { buildSite, buildSky, heroTree, loadPlants } from './world/site';

const $ = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector<E>(s)!;
const canvas = $<HTMLCanvasElement>('#view'), load = $('#load');
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
let lang: Lang = new URLSearchParams(location.search).get('lang') === 'en' || (store.get('roots-lang') === 'en' && !location.search.includes('lang=ar')) ? 'en' : 'ar';
document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
$('#load p').textContent = T.loading[lang];
const bar = (v: number) => {  $('#load .bar i').style.transform = `scaleX(${v})`; };
const frameGap = () => new Promise<void>(r => setTimeout(r, 0));

function sorry() {
  const show = () => {
    document.querySelector('.sorry')?.remove(); const d = document.createElement('main'); d.className = 'sorry'; document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = T.title[lang];
    d.innerHTML = `<img src="${import.meta.env.BASE_URL}logo.png" width="240" height="90" alt="Roots"><h1>${T.noglTitle[lang]}</h1><p>${T.nogl[lang]}</p><a class="book" href="${BOOK_URL}">${T.book[lang]}</a><button type="button" lang="${lang === 'ar' ? 'en' : 'ar'}">${T.lang[lang]}</button>`;
    d.querySelector('button')!.onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; store.set('roots-lang', lang); show(); }; document.body.append(d);
  };
  load.remove(); canvas.remove(); $('.skip').remove(); show();
}
const hasGL = () => { try { return !!window.WebGL2RenderingContext && !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

/* ---------- where the camera goes ---------- */
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => [x0, x1].flatMap(x => [y0, y1].flatMap(y => [z0, z1].map(z => V(x, y, z))));
const D = Math.PI / 180, rel = (th: number, a: number, b: number): [number, number] => [th - a * D, th + b * D];
interface Place { zone?: string; box: THREE.Box3; shot: (portrait: boolean) => Shot; pin: THREE.Vector3 }
const room = (zone: string, f: 0 | 1, x0: number, x1: number, z0: number, z1: number, s: { t: [number, number, number]; th: number; ph: number; fov?: number; w: number; h?: number; tall?: Partial<{ t: [number, number, number]; th: number; ph: number; w: number }>; lim?: [number, number] }): Place => ({
  zone, box: new THREE.Box3(V(x0, f * FH, z0), V(x1, f * FH + 3, z1)), pin: V((x0 + x1) / 2, f * FH + 1.3, (z0 + z1) / 2 + .8),
  shot: tall => { const q = tall ? { ...s, ...s.tall } : s, t = V(...q.t); t.y += f * FH; const th = q.th * D, c = Math.cos(th), n = Math.sin(th), h = (s.h ?? 2.4) / 2, w = q.w / 2 * (tall ? .74 : 1); return { t, th, ph: q.ph * D, fov: s.fov ?? 54, fit: [-1, 1].flatMap(a => [-1, 1].map(b => V(t.x + a * w * c, t.y + b * h, t.z - a * w * n))), th0: rel(th, ...(s.lim ?? [42, 42])), ph0: [38 * D, 86 * D], zoom: [.6, 1.7] }; },
});
const PLACES: Record<string, Place> = {
  reception: room('lobby', 0, X.l2, X.r0, Z.corr, -7.5, { t: [-1.3, 1.25, -12.4], th: 12, ph: 79, w: 7.4, h: 2.6, tall: { t: [-1.8, 1.0, -12.2], ph: 66, th: 10 } }),
  office: room('office', 0, X.r1, X.r2, Z.corr, Z.front, { t: [15.45, 1.1, -12.6], th: -25, ph: 76, w: 4.4, h: 2.2, tall: { ph: 63, th: -22 }, lim: [28, 45] }),
  class1: room('class1', 0, X.l0, X.l1, Z.corr, Z.front, { t: [-13.95, 1.25, -13.4], th: 9, ph: 79, w: 6.7, h: 2.6, tall: { t: [-13.7, 1.15, -13], ph: 63 } }),
  bath0: room('bath0', 0, X.l1, X.l2, Z.corr, Z.front, { t: [-7.75, 1, -12.9], th: 6, ph: 74, w: 4.6, h: 2.4, tall: { t: [-7.5, 1, -12.4], ph: 62, th: 2, w: 6 } }),
  foyer: room('foyer', 0, X.r0, X.r1, Z.corr, Z.front, { t: [9.25, 1.25, -9.6], th: 180, ph: 84, fov: 56, w: 6, h: 2.6, lim: [34, 34], tall: { ph: 72 } }),
  yard: { box: new THREE.Box3(V(6.6, -.2, -6.2), V(19.2, 2.4, 9.3)), pin: V(12.8, 1.6, 2), shot: tall => ({ t: tall ? V(15.1, .6, 2.1) : V(13.6, .7, .8), th: -47 * D, ph: (tall ? 60 : 68) * D, fov: 40, fit: (tall ? box(10.6, 18.2, 0, 1.8, -3.4, 5) : box(8.6, 18.6, 0, 2.4, -4.6, 6.2)), th0: rel(-47 * D, 45, 48), ph0: [35 * D, 85 * D], zoom: [.5, 1.6] }) },
  class2: room('class2', 1, X.l0, X.l1, Z.corr, Z.front, { t: [-13.95, 1.15, -13], th: 8, ph: 77, w: 6.7, h: 2.7, tall: { t: [-13.6, 1.1, -12.7], ph: 62 } }),
  lab: room('lab', 1, X.r0, X.r1, Z.corr, Z.front, { t: [9.2, 1.05, -13], th: 10, ph: 75, w: 6.7, h: 2.6, tall: { ph: 58, th: 12 } }),
  staff: room('staff', 1, X.r1, X.r2, Z.corr, Z.front, { t: [15.15, 1.1, -12.6], th: -7, ph: 75, w: 4.5, h: 2.4, tall: { ph: 66 }, lim: [36, 40] }),
  bath1: room('bath1', 1, X.l1, X.l2, Z.corr, Z.front, { t: [-7.75, 1, -12.9], th: 9, ph: 74, w: 4.6, h: 2.4, tall: { t: [-7.5, 1, -12.4], ph: 62, th: 2, w: 6 } }),
};
const VIEWS: Record<View, (tall: boolean) => Shot> = {
  exterior: tall => ({ t: tall ? V(-1, 4.6, -5) : V(-.6, 4.4, -6), th: (tall ? -14 : -20) * D, ph: 76 * D, fov: 36, fit: tall ? box(-12, 10.5, 0, 12.6, -8, -6) : [...box(-16.8, 17.2, 0, 12.6, -8, -7)], th0: rel(-10 * D, 62, 78), ph0: [28 * D, 87 * D], zoom: [.42, 1.35] }),
  ground: tall => floorShot(0, tall), upper: tall => floorShot(FH, tall),
};
const floorShot = (y: number, tall: boolean): Shot => ({ t: V(0, y, tall ? -12.6 : -12.2), th: (tall ? 64 : -7) * D, ph: (tall ? 32 : 43) * D, fov: 34, fit: tall ? box(-14.5, 14.5, y, y + 1, -16.5, -9) : box(-17.8, 17.8, y, y + 2.4, -18, -8), th0: tall ? rel(64 * D, 100, 26) : rel(-7 * D, 58, 66), ph0: [12 * D, 66 * D], zoom: [.35, 1.25] });

async function start() {
  const logo = new Image(); logo.src = import.meta.env.BASE_URL + 'logo.png';
  const [plants] = await Promise.all([loadPlants(), logo.decode(), document.fonts.load('800 40px Cairo', 'حضانة Roots 1').catch(() => [])]); bar(.2); await frameGap();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  drawArt(logo); bar(.28); await frameGap();
  let done = 0; await makeMaterials(plants, atlas, async () => { bar(.28 + ++done * .025); await frameGap(); });

  const st = new Stage(), walls = buildShell(st); bar(.6); await frameGap();
  furnish(st, walls, logo); bar(.74); await frameGap();
  const town = await buildSite(st, plants, logo, async () => { bar(.8); await frameGap(); });
  for (const k of [...st.core, ...st.lamps, st.roofKit, st.siteKit, ...st.walls.map(w => w.kit)]) k.flush();
  bar(.88); await frameGap();
  const light = buildSky(st, renderer, town), rig = new Rig(canvas);

  /* ---------- state ---------- */
  let view: View = 'exterior', current: string | null = null, evening = false, eveCur = 0, dirty = true;
  const lampsOn = new Map<string, boolean>(); // rooms whose lights were switched by hand
  const tall = () => innerWidth / innerHeight < .8;
  const isOn = (r: string, c: string) => c === 'lights' ? lampsOn.get(r) ?? evening : c === 'evening' ? evening : st.toggles.get(`${r}.${c}`)?.on ?? false;
  const state: State = { get view() { return view; }, get room() { return current; }, get evening() { return evening; }, get lang() { return lang; }, on: isOn };
  const up = [0, 0]; // ceiling lights, 1 is out of sight
  const lift = [0, 0]; // 0: upper floor, 1: roof
  const aimLight = () => { if (!current) light.aim(V(0, 1, -5), 27); else if (current === 'yard') light.aim(V(13, 0, 0), 15); else light.aim(PLACES[current].box.getCenter(V()), 13); };
  const fly = (ms?: number) => rig.go((current ? PLACES[current].shot : VIEWS[view])(tall()), ms);
  function setView(v: View) { view = v; current = null; lift.fill(Math.min(lift[0], 1), 0, 1); after(1700); }
  function setRoom(id: string) { const r = roomById(id); if (!r) return; if (id === 'reception') st.set('reception.entry', true); current = id; view = r.view; after(id === 'foyer' || rig.target.distanceTo(PLACES[id].box.getCenter(V())) > 14 ? 2100 : 1700); }
  function after(ms: number) { ui.sync(true); ui.endHint(); layout(); aimLight(); fly(ms); dirty = true; const h = current ? '#' + current : view === 'exterior' ? '' : '#' + view; if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); }
  function layout() { rig.insets(ui.insets()); dirty = true; }
  const setEvening = (v: boolean) => { evening = v; lampsOn.clear(); ui.sync(); dirty = true; };
  const flip = (r: string, c: string) => { if (c === 'evening') return setEvening(!evening); if (c === 'lights') lampsOn.set(r, !isOn(r, c)); else st.set(`${r}.${c}`, !isOn(r, c)); ui.sync(); dirty = true; };
  const zoom = (d: 1 | -1) => { rig.zoom(d > 0 ? .8 : 1.25); ui.zoomLimits(rig.atLimit); };
  const step = (d: 1 | -1) => { const i = ROOMS.findIndex(r => r.id === current); setRoom(ROOMS[i < 0 ? (d > 0 ? 0 : ROOMS.length - 1) : (i + d + ROOMS.length) % ROOMS.length].id); };

  let ready = false;
  const ui: UI = new UI({ view: setView, room: setRoom, step, close: () => setView(view), toggle: flip, zoom, home: () => setView('exterior'), evening: () => setEvening(!evening), lang: l => { lang = l; store.set('roots-lang', l); ui.render(); layout(); }, layout: () => { if (ready) layout(); } }, state);
  ready = true;

  /* ---------- pointing at rooms and things ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = V();
  const cast = (x: number, y: number) => { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, rig.cam); };
  function under(x: number, y: number): { room?: string; ctl?: string } {
    cast(x, y);
    if (current) { const list = st.hot.filter(h => h.room === current), q = ray.intersectObjects(list.map(h => h.obj), true)[0]; if (q) { let o: THREE.Object3D | null = q.object; while (o) { const h = list.find(k => k.obj === o); if (h) return { ctl: h.ctl === 'inner' ? 'door' : h.ctl }; o = o.parent; } } }
    let best: string | undefined, d = Infinity;
    for (const r of ROOMS) { if (view === 'ground' && r.view === 'upper') continue; if (view === 'upper' && r.view === 'ground') continue; const b = PLACES[r.id].box, e = b.containsPoint(ray.ray.origin) ? 0 : ray.ray.intersectBox(b, hit)?.distanceTo(ray.ray.origin) ?? Infinity; if (e < d) { d = e; best = r.id; } }
    return best && best !== current ? { room: best } : {};
  }
  rig.onTap = (x, y) => { const u = under(x, y); if (u.ctl) flip(current!, u.ctl); else if (u.room) setRoom(u.room); };
  let hx = -1, hy = -1; rig.onHover = (x, y) => { hx = x; hy = y; }; rig.onGrab = () => ui.endHint();
  canvas.addEventListener('pointerleave', () => { hx = -1; });

  /* ---------- keyboard ---------- */
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
    if (k === 'Escape') { if (current) setView(view); else if (view !== 'exterior') setView('exterior'); return; }
    if (k === '+' || k === '=') zoom(1); else if (k === '-' || k === '_') zoom(-1); else if (k === 'PageDown') step(1); else if (k === 'PageUp') step(-1);
    else if (document.activeElement === canvas || document.activeElement === document.body) { if (k === 'ArrowLeft') rig.orbit(-.14, 0); else if (k === 'ArrowRight') rig.orbit(.14, 0); else if (k === 'ArrowUp') rig.orbit(0, -.09); else if (k === 'ArrowDown') rig.orbit(0, .09); else return; ui.endHint(); } else return;
    e.preventDefault();
  });

  /* ---------- walls between the camera and the room sink into the floor ---------- */
  const samples = (b: THREE.Box3) => { const out: THREE.Vector3[] = []; for (const x of [.14, .5, .86]) for (const z of [.1, .5, .8]) for (const y of [.06, .55]) out.push(V(b.min.x + (b.max.x - b.min.x) * x, b.min.y + 3 * y, b.min.z + (b.max.z - b.min.z) * z)); return out; };
  const SAMPLES = Object.fromEntries(Object.entries(PLACES).map(([k, p]) => [k, samples(p.box)]));
  function wants(w: CutWall): number {
    if (view === 'exterior' || (view === 'upper') !== (w.f === 1)) return 1; const c = rig.cam.position, cu = w.axis === 'x' ? c.z : c.x, cv = w.axis === 'x' ? c.x : c.z;
    if (!current) return w.out && (cu - w.at) * w.out > 0 ? 0 : 1;
    for (const s of SAMPLES[current]) { const su = w.axis === 'x' ? s.z : s.x, sv = w.axis === 'x' ? s.x : s.z; if ((cu - w.at) * (su - w.at) >= 0) continue; const t = (w.at - cu) / (su - cu), v = cv + (sv - cv) * t, y = c.y + (s.y - c.y) * t; if (v > w.a - .4 && v < w.b + .4 && y < w.f * FH + 3.4) return 0; }
    return Math.abs(cu - w.at) < .5 && cv > w.a - .4 && cv < w.b + .4 ? 0 : 1;
  }

  /* ---------- size ---------- */
  let pr = Math.min(devicePixelRatio, small ? 1.6 : 2);
  function resize(refly = true) { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); light.setHeight(innerHeight * pr); rig.size(innerWidth, innerHeight); layout(); if (refly) { rig.go((current ? PLACES[current].shot : VIEWS[view])(tall()), 500); } dirty = true; }
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = window.setTimeout(() => resize(), 80); });

  /* ---------- every frame ---------- */
  const targetLift = () => view === 'exterior' ? [0, 0] : view === 'upper' ? [0, 1] : [1, 1], ease = (t: number) => t * t * (3 - 2 * t), pin = V();
  let last = performance.now(), acc = 0, count = 0, warm = 0, time = 0, sun = -1;
  function frame(ts: number) {
    const raw = ts - last, dt = Math.min(.05, raw / 1000); last = ts; let moving = rig.busy || dirty; if (!calm) time += dt; U.uT.value = time;
    /* floors */
    const goal = targetLift(); for (const i of [0, 1]) { const g = goal[i]; if (lift[i] !== g) { const wait = g > lift[i] && i === 0 && lift[1] < .22; if (!wait) lift[i] = calm ? g : g > lift[i] ? Math.min(g, lift[i] + dt / 1.25) : Math.max(g, lift[i] - dt / 1.25); moving = true; st.shadowDirty = true; const o = i ? st.roof : st.floors[1]; o.position.y = 34 * ease(lift[i]) * (.35 + .65 * lift[i]); o.visible = lift[i] < 1; if (i) U.uCover.value.y = 1 - lift[1]; else U.uCover.value.x = 1 - lift[0]; } }
    /* walls */
    for (const w of st.walls) { w.want = wants(w); if (w.cur !== w.want) { w.cur = calm ? w.want : w.want > w.cur ? Math.min(1, w.cur + dt / .5) : Math.max(0, w.cur - dt / .5); w.outer.scale.y = Math.max(.001, ease(w.cur)); w.outer.visible = w.cur > .004; st.shadowDirty = moving = true; } }
    /* ceiling lights rise away when seen from above */
    for (const i of [0, 1]) { const g = view !== 'exterior' && rig.cam.position.y > i * FH + 2.95 ? 1 : 0; if (up[i] !== g) { up[i] = calm ? g : g ? Math.min(1, up[i] + dt / .6) : Math.max(0, up[i] - dt / .6); const o = st.lamps[i].group; o.position.y = 5 * ease(up[i]); o.visible = up[i] < 1; st.shadowDirty = moving = true; } }
    /* controls */
    for (const t of st.toggles.values()) { const g = t.on ? 1 : 0; if (t.cur !== g) { t.cur = calm || Math.abs(g - t.cur) < .003 ? g : t.cur + (g - t.cur) * (1 - Math.exp(-dt * t.speed)); t.apply(t.cur); if (t.shadow) st.shadowDirty = true; moving = true; } }
    if (eveCur !== +evening || sun < 0) { eveCur = calm || sun < 0 ? +evening : evening ? Math.min(1, eveCur + dt / 1.7) : Math.max(0, eveCur - dt / 1.7); sun = ease(eveCur); light.setTime(sun); moving = true; }
    const base = light.roomBase.value; for (const [zone, i] of Object.entries(ZONES)) { const r = Object.keys(PLACES).find(k => PLACES[k].zone === zone), hand = r ? lampsOn.get(r) : undefined, g = hand === undefined ? base : hand ? Math.max(base, .95) : Math.min(base, .05), c = U.uRI.value[i]; if (Math.abs(c - g) > .002) { U.uRI.value[i] = calm ? g : c + (g - c) * (1 - Math.exp(-dt * 7)); moving = true; } }
    if (!calm) for (const f of st.idle) if (f(time, dt) && !small) st.shadowDirty = true;
    if (calm) for (const f of st.idle) f(0, 0);
    if (rig.moved) { moving = true; rig.moved = false; }
    rig.update(dt); heroTree.visible = !(current && view !== 'exterior' && rig.cam.position.z > -3 && rig.cam.position.x < -5);

    if (!calm || moving) {
      const open = !current && view !== 'exterior' && !rig.busy;
      for (const r of ROOMS) { const e = ui.tags.get(r.id)!, on = open && (r.view === view); e.classList.toggle('on', on); if (on) { pin.copy(PLACES[r.id].pin).project(rig.cam); e.style.transform = `translate(${((pin.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - pin.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; } }
      if (hx >= 0 && !rig.busy) { const u = under(hx, hy); canvas.classList.toggle('point', !!(u.ctl || u.room)); hx = -1; }
      ui.zoomLimits(rig.atLimit); if (st.shadowDirty) { renderer.shadowMap.needsUpdate = true; st.shadowDirty = false; }
      renderer.render(st.scene, rig.cam); dirty = false;
    }
    /* keep it smooth: lower the resolution on slow devices */
    if (!calm && raw < 400 && ++warm > 40) { acc += raw; if (++count === 40) { const a = acc / count; acc = count = 0; if (a > 26 && pr > .8) { pr = Math.max(.8, pr * .84); resize(false); } } }
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); acc = count = 0; });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); renderer.setAnimationLoop(null); load.classList.remove('done'); $('#load p').textContent = T.lost[lang]; });
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  /* ---------- first picture ---------- */
  light.warm(); light.setTime(0); const h = location.hash.slice(1); if (PLACES[h]) { current = h; view = roomById(h)!.view; } else if (h === 'ground' || h === 'upper') view = h;
  if (current) ui.sync(true); else ui.sync(); resize(false); fly(); aimLight(); $('#load .bar i').style.transitionDuration = '6s'; bar(.97); await frameGap();
  await renderer.compileAsync(st.scene, rig.cam); frame(performance.now()); bar(1); await frameGap();
  renderer.setAnimationLoop(frame); load.classList.add('done'); ui.startHint();
}

if (!hasGL()) sorry(); else start().catch(e => { console.warn('3D view could not start', e); sorry(); });
