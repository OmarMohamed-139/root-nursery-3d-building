// The shell: walls that can sink away, slabs, facade, entrance, roof and the sign.
// Proportions of the facade (2.4 m bays, slanted fins, panels, leaning piers, letters) follow the nursery's existing 3D exterior.
import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import letters from '../vendor/letters.js';
import { blindTexture } from './art';
import { BRAND, FH, Kit, V, X, Z, own, rr, small, type MatName } from './kit';
import { DARK, STEEL, doorFrame, doorLeaf } from './props';

export type F = 0 | 1;
export interface Hole { a: number; b: number; y0: number; y1: number }
export interface CutWall { f: F; axis: 'x' | 'z'; at: number; a: number; b: number; h: number; out: number; outer: THREE.Group; inner: THREE.Group; kit: Kit; cur: number; want: number }
export interface Toggle { on: boolean; cur: number; speed: number; shadow: boolean; apply: (v: number) => void }
export interface Hot { obj: THREE.Object3D; room: string; ctl: string }

export class Stage {
  readonly scene = new THREE.Scene();
  readonly floors = [new THREE.Group(), new THREE.Group()] as const;
  readonly roof = new THREE.Group();
  readonly site = new THREE.Group();
  readonly core = [new Kit(this.floors[0]), new Kit(this.floors[1])] as const;
  readonly roofKit = new Kit(this.roof);
  readonly siteKit = new Kit(this.site);
  /** Ceiling lights of each floor. They rise away when the camera looks in from above. */
  readonly lamps = [new Kit(), new Kit()] as const;
  readonly walls: CutWall[] = [];
  readonly toggles = new Map<string, Toggle>();
  readonly hot: Hot[] = [];
  /** idle motion; returns true while shadows have to follow */
  readonly idle: ((t: number, dt: number) => boolean | void)[] = [];
  shadowDirty = true;
  constructor() { this.scene.add(this.floors[0], this.floors[1], this.roof, this.site); this.lamps.forEach((k, i) => this.floors[i].add(k.group)); }

  toggle(id: string, on: boolean, apply: (v: number) => void, speed = 4, shadow = false) { this.toggles.set(id, { on, cur: on ? 1 : 0, speed, shadow, apply }); apply(on ? 1 : 0); }
  set(id: string, on: boolean) { const t = this.toggles.get(id); if (t) t.on = on; }

  wall(f: F, axis: 'x' | 'z', at: number, a: number, b: number, o: { holes?: Hole[]; out?: number; t?: number; paint?: string; skirt?: boolean } = {}): CutWall {
    const y0 = f * FH, outer = new THREE.Group(), inner = new THREE.Group(); outer.position.y = y0; inner.position.y = -y0; outer.add(inner); this.floors[f].add(outer);
    const kit = new Kit(inner), t = o.t ?? .16, h = 3, out = o.out ?? 0, w: CutWall = { f, axis, at, a, b, h, out, outer, inner, kit, cur: 1, want: 1 }; this.walls.push(w);
    const holes = o.holes ?? [], cuts = [...new Set([a, b, ...holes.flatMap(q => [q.a, q.b])])].sort((p, q) => p - q);
    const slab = (mat: MatName, c: string, p: number, q: number, lo: number, hi: number, off: number, th: number) => { if (hi - lo < .002 || q - p < .002) return; const L = q - p, m = (p + q) / 2; if (axis === 'x') kit.slab(mat, c, L, hi - lo, th, m, y0 + lo, at + off); else kit.slab(mat, c, th, hi - lo, L, at + off, y0 + lo, m); };
    for (let i = 0; i < cuts.length - 1; i++) {
      const p = cuts[i], q = cuts[i + 1], here = holes.filter(k => k.a < q - .001 && k.b > p + .001).sort((m, n) => m.y0 - n.y0); let y = 0;
      for (const k of [...here, { y0: h, y1: h }]) {
        if (out) { slab('matte', o.paint ?? '#f8f8f6', p, q, y, k.y0, -out * t / 4, t / 2); slab('plaster', '#ffffff', p, q, y, k.y0, out * t / 4, t / 2); } else slab('matte', o.paint ?? '#f8f8f6', p, q, y, k.y0, 0, t);
        y = k.y1;
      }
      const top = here.some(k => k.y1 >= h - .001); if (!top) slab('matte', '#cdc3b2', p, q, h, h + .008, 0, t + .002);
      if (o.skirt !== false && !here.some(k => k.y0 < .05)) for (const s of out ? [-out] : [-1, 1]) slab('satin', '#b9b6af', p, q, 0, .09, s * (t / 2 + .006), .012);
    }
    return w;
  }
  /** Draw on a wall: origin on its surface at `along`, +z pointing into the room on that side. */
  face(w: CutWall, side: 1 | -1, along: number, y: number, fn: (k: Kit) => void, off = 0) {
    const d = (w.out ? .1 : .08) + off, yy = w.f * FH + y, ry = w.axis === 'x' ? (side > 0 ? 0 : Math.PI) : side * Math.PI / 2;
    const [x, z] = w.axis === 'x' ? [along, w.at + side * d] : [w.at + side * d, along];
    w.kit.at(x, yy, z, ry, () => fn(w.kit)); return { x, y: yy, z, ry };
  }
  /** A lit screen that can be switched on. */
  screen(parent: THREE.Object3D, tex: THREE.Texture, w: number, h: number, at: { x: number; y: number; z: number; ry: number }, off: number, room: string, ctl: string) {
    const m = own({ color: '#0b0d11', roughness: .16, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0 }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -40;
    o.position.set(at.x + Math.sin(at.ry) * off, at.y, at.z + Math.cos(at.ry) * off); o.rotation.y = at.ry; parent.add(o); this.hot.push({ obj: o, room, ctl }); return m;
  }
  door(id: string, w: CutWall, x: number, room: string, colour: string, sign?: number[], swing = -1, on = false) { // door in a wall that runs along x
    w.kit.at(x, w.f * FH, w.at, 0, () => doorFrame(w.kit)); const g = new THREE.Group(); g.position.set(x, w.f * FH, w.at); w.inner.add(g); const k = new Kit(g); doorLeaf(k, colour, sign); k.flush(); this.hot.push({ obj: g, room, ctl: id });
    this.toggle(`${room}.${id}`, on, v => { g.rotation.y = swing * v * 1.65; }, 3.2, true);
  }
  blinds(room: string, sets: { wall: CutWall; side: 1 | -1; at: number[]; w: number }[]) {
    const tex = blindTexture(), mat = own({ map: tex, transparent: true, forceSinglePass: true, roughness: .9, side: THREE.DoubleSide, emissive: '#fff1da', emissiveMap: tex, emissiveIntensity: .05 }), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5, side: THREE.DoubleSide });
    const parts: { sheet: THREE.Mesh; bar: THREE.Object3D; top: number }[] = [];
    for (const s of sets) {
      const top = s.wall.f * FH + 2.93, kSheet = new Kit(), kBar = new Kit(new THREE.Group());
      for (const a of s.at) this.face(s.wall, s.side, a, 0, k => {
        k.box('satin', '#8b9494', s.w + .06, .08, .085, 0, 2.91, .045, .02); k.post('matte', '#dfe3e4', s.w / 2 + .01, 1.3, .06, 1.62, .0022, .0022, 4);
      });
      const each = (k: Kit, fn: () => void) => { for (const a of s.at) { const d = .16, ry = s.wall.axis === 'x' ? (s.side > 0 ? 0 : Math.PI) : s.side * Math.PI / 2; k.at(s.wall.axis === 'x' ? a : s.wall.at + s.side * d, 0, s.wall.axis === 'x' ? s.wall.at + s.side * d : a, ry, fn); } };
      const pl = new THREE.PlaneGeometry(s.w, 1).translate(0, -.5, 0), uv = pl.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * s.w / .5);
      each(kSheet, () => kSheet.add('cloth', pl)); each(kBar, () => kBar.box('satin', '#8b9494', s.w + .01, .03, .022, 0, -.015, 0, .008));
      const sheet = kSheet.flush().children[0] as THREE.Mesh; sheet.material = mat; sheet.customDepthMaterial = depth; sheet.position.y = top; sheet.geometry.deleteAttribute('color'); s.wall.inner.add(sheet);
      const bar = kBar.flush(); s.wall.inner.add(bar); parts.push({ sheet, bar, top }); this.hot.push({ obj: sheet, room, ctl: 'blinds' });
    }
    this.toggle(`${room}.blinds`, false, v => { const len = .52 + v * 1.62; tex.repeat.y = len / .21; for (const p of parts) { p.sheet.scale.y = len; p.bar.position.y = p.top - len; } }, 1.9, true);
  }
}

/* ---------- windows ---------- */
export const BAYS = { class: [-16.4, -14, -11.6], bath: [-9.2, -6.8], r1: [6.8, 9.2, 11.6], r2: [14, 16.4] };
const WY0 = .86, WY1 = 2.94;
export function windowUnit(k: Kit, w: number, frost = false) { // centred on x, standing on local y 0 of the wall, +z outside
  const h = WY1 - WY0, y = WY0, c = DARK;
  for (const s of [-1, 1]) k.box('satin', c, .08, h, .15, s * (w / 2 - .04), y, 0, .008); for (const q of [0, h - .08]) k.box('satin', c, w - .16, .08, .15, 0, y + q, 0, .008);
  k.box('satin', c, .06, h - .16, .08, 0, y + .08, .02, .006); for (const s of [-1, 1]) { k.box('satin', c, .035, h - .16, .05, s * (w / 2 - .1), y + .08, s * .012, .005); k.box('satin', c, w / 2 - .1, .035, .05, s * (w / 4 - .02), y + .08, s * .012, .005); k.box('satin', c, w / 2 - .1, .035, .05, s * (w / 4 - .02), y + h - .115, s * .012, .005); }
  k.box('metal', STEEL, .012, .13, .02, .036, y + .9, -.045, .003); k.box(frost ? 'frost' : 'glass', '#ffffff', w - .16, h - .16, .012, 0, y + .08, 0, .002);
  k.box('satin', '#d6d2c8', w + .06, .03, .15, 0, y - .03, -.125, .008);
}
const finDepth = (y: number) => .42 + .83 * y / 6.7;
function fin(k: Kit, x: number, y0: number, y1: number) { const s = new THREE.Shape([[0, y0], [finDepth(y0), y0], [finDepth(y1), y1], [0, y1]].map(p => new THREE.Vector2(p[0], p[1]))); k.add('plaster', new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 }).rotateY(-Math.PI / 2).translate(x + .15, 0, Z.front - .01), '#ffffff', 'world'); }
function pier(k: Kit, s: number, y0: number, y1: number) { const e = (y: number) => 4.7 - y / 10.4; const sh = new THREE.Shape([[5.7 * s, y0], [e(y0) * s, y0], [e(y1) * s, y1], [5.7 * s, y1]].map(p => new THREE.Vector2(p[0], p[1]))); k.add('plaster', new THREE.ExtrudeGeometry(sh, { depth: 2.62, bevelEnabled: false }).translate(0, 0, -8.22), '#ffffff', 'world'); }

export interface Walls { class: CutWall[]; bath: CutWall[]; centre: CutWall[]; r1: CutWall[]; r2: CutWall[]; endL: CutWall[]; endR: CutWall[]; back: CutWall[]; corr: Record<'class' | 'bath' | 'r1' | 'r2', CutWall[]>; pL1: CutWall[]; pL2: CutWall[]; pR0: CutWall[]; pR1: CutWall[] }
export const DOORS = { class: -17.28, bath: -7.0, r1: 6.1, r2: 13.1 };
export const END_WINDOWS = [-10.1, -12.7];

export function buildShell(st: Stage): Walls {
  const W: Walls = { class: [], bath: [], centre: [], r1: [], r2: [], endL: [], endR: [], back: [], corr: { class: [], bath: [], r1: [], r2: [] }, pL1: [], pL2: [], pR0: [], pR1: [] };
  const GZ = Z.front + .4;
  for (const f of [0, 1] as F[]) {
    const y0 = f * FH, c = st.core[f];
    /* slabs and floor finishes */
    if (f === 0) { c.slab('matte', '#c9c2b5', 35.2, .1, 10, 0, -.12, -13); c.slab('tile', '#ffffff', 12, .02, 9.9, -11.6, -.02, -13); c.slab('tile', '#ffffff', 12, .02, 9.9, 11.6, -.02, -13); c.slab('floor', '#ffffff', 11.2, .02, 10.3, 0, -.02, -12.75); }
    else { for (const x of [-11.6, 11.6]) { c.slab('matte', '#ece8df', 12, .18, 10, x, 3, -13); c.slab('tile', '#ffffff', 12, .02, 9.9, x, 3.18, -13); } c.slab('matte', '#ece8df', 11.2, .18, 3.6, 0, 3, -16.2); c.slab('floor', '#ffffff', 11.2, .02, 3.6, 0, 3.18, -16.2); c.box('oak', OAKC, 11.2, .24, .05, 0, 2.98, -14.39, .01); }
    /* street side, one piece per room */
    const front = (key: 'class' | 'bath' | 'r1' | 'r2', a: number, b: number, frost = false) => {
      const doorBay = f === 0 && key === 'r1' ? 9.2 : null;
      const w = st.wall(f, 'x', -8.1, a, b, { out: 1, t: .2, holes: BAYS[key].map(x => ({ a: x - .98, b: x + .98, y0: x === doorBay ? 0 : WY0, y1: WY1 })) }); W[key].push(w);
      for (const x of BAYS[key]) if (x !== doorBay) w.kit.at(x, y0, -8.07, 0, () => windowUnit(w.kit, 1.96, frost));
      const fins = [...BAYS[key].map(x => x - 1.2), BAYS[key][BAYS[key].length - 1] + 1.2]; if (a > X.l0 + .1 && key !== 'r1') fins.shift(); if (key === 'r1' || key === 'r2') { /* keep first for r1 only */ }
      for (const x of fins) fin(w.kit, x, f ? 3 : 0, f ? 6.2 : 3);
      if (f) for (const x of BAYS[key]) w.kit.add('rose', new THREE.BoxGeometry(2.1, 1.02, .1).translate(x, 3.53, -7.95), '#ffffff', 'world');
    };
    front('class', X.l0, X.l1); front('bath', X.l1, X.l2, true); front('r1', X.r0, X.r1); front('r2', X.r1, X.r2);
    /* glass entrance */
    const e = st.wall(f, 'x', GZ, -4.7, 4.7, { t: .01, skirt: false, holes: [{ a: -4.7, b: 4.7, y0: 0, y1: 3 }] }); e.out = 1; W.centre.push(e); const k = e.kit;
    for (const s of [-1, 1]) pier(k, s, f ? 3 : 0, f ? 6.2 : 3);
    const lo = f ? 3 : 0, H = f ? 3.2 : 3; for (let i = 0; i <= 6; i++) if (f || i !== 3) k.box('satin', DARK, .08, H, .16, -4.5 + i * 1.5, lo, GZ, .01); for (const y of f ? [5] : [2.7]) k.box('satin', DARK, 9.4, .1, .14, 0, y, GZ, .01);
    if (f) k.box('glass', '#ffffff', 9.3, 3.2, .02, 0, 3, GZ, .002); else { for (const s of [-1, 1]) { k.box('glass', '#ffffff', 3.1, 2.7, .02, s * 3.05, 0, GZ, .002); k.box('satin', DARK, 3.1, .1, .14, s * 3.05, 0, GZ, .01); } k.box('glass', '#ffffff', 9.3, .22, .02, 0, 2.79, GZ, .002);
      k.box('plaster', '#ffffff', 6.4, .28, 2.6, 0, 2.7, GZ + 1.2, .02); k.box('metal', '#d9a441', 6.46, .06, 2.66, 0, 2.81, GZ + 1.2, .01); for (const x of [-2.9, 2.9]) k.box('satin', DARK, .09, 2.7, .09, x, 0, GZ + 2.35, .01);
      const leaves = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 1.46, 0, GZ); e.inner.add(g); const d = new Kit(g); d.at(-s * .72, 0, 0, 0, () => { for (const x of [-.68, .68]) d.box('satin', DARK, .07, 2.62, .07, x, .03, 0, .01); for (const y of [.03, 2.55]) d.box('satin', DARK, 1.3, .1, .07, 0, y, 0, .01); d.box('glass', '#ffffff', 1.3, 2.5, .014, 0, .1, 0, .002); for (const q of [-1, 1]) { d.post('metal', '#d9a441', -s * .55, .7, q * .09, 1.15, .02, .02, 10); for (const y of [.85, 1.7]) d.cyl('metal', '#d9a441', V(-s * .55, y, 0), V(-s * .55, y, q * .09), .011, .011, 6); } }); d.flush(); return { g, s }; });
      st.toggle('reception.entry', false, v => leaves.forEach(l => { l.g.rotation.y = -l.s * v * 1.35; }), 2.4, true);
      k.box('cloth', '#7a3d33', 2.6, .014, 1.1, 0, 0, GZ + .95, .004);
    }
    /* ends, back, corridor and partitions */
    const ends = END_WINDOWS.map(z => ({ a: z - .8, b: z + .8, y0: WY0, y1: WY1 })), cEnd = { a: -17.4, b: -16.2, y0: WY0, y1: WY1 };
    for (const [key, s] of [['endL', -1], ['endR', 1]] as const) { const w = st.wall(f, 'z', s * 17.5, Z.back, Z.front, { out: s, t: .2, holes: [...ends, cEnd] }); W[key].push(w); for (const z of END_WINDOWS) w.kit.at(s * 17.53, y0, z, s * Math.PI / 2, () => windowUnit(w.kit, 1.6)); w.kit.at(s * 17.53, y0, -16.8, s * Math.PI / 2, () => windowUnit(w.kit, 1.2)); }
    const bw = [-16.4, -14, -11.6, -9.2, -6.8, -3, 0, 3, 6.8, 9.2, 11.6, 14, 16.4]; const back = st.wall(f, 'x', -17.9, X.l0, X.r2, { out: -1, t: .2, holes: bw.map(x => ({ a: x - .8, b: x + .8, y0: WY0, y1: WY1 })) }); W.back.push(back); for (const x of bw) back.kit.at(x, y0, -17.93, Math.PI, () => windowUnit(back.kit, 1.6));
    for (const [key, a, b] of [['class', X.l0 + .2, X.l1], ['bath', X.l1, X.l2], ['r1', X.r0, X.r1], ['r2', X.r1, X.r2 - .2]] as const) W.corr[key].push(st.wall(f, 'x', Z.corr, a, b, { holes: [{ a: DOORS[key], b: DOORS[key] + .9, y0: 0, y1: 2.1 }] }));
    W.pL1.push(st.wall(f, 'z', X.l1, Z.corr + .08, -8.2)); W.pL2.push(st.wall(f, 'z', X.l2, Z.corr - .08, -8.2)); W.pR0.push(st.wall(f, 'z', X.r0, Z.corr - .08, -8.2)); W.pR1.push(st.wall(f, 'z', X.r1, Z.corr + .08, -8.2));
  }

  /* ---------- stairs, reused from the lobby of the exterior model and brought up to 3.2 m ---------- */
  { const k = st.core[0], n = 18, r = FH / n, g = .26, z0 = -9.78, x = 4.1, w = 1.7;
    for (let i = 0; i < n; i++) { const z = z0 - i * g; k.box('oak', '#f3dcbc', w, .05, g + .04, x, (i + 1) * r - .05, z, .01); k.box('matte', '#efece4', w - .06, r, .02, x, i * r, z + g / 2 - .02, .004); k.box('satin', '#c8963e', w - .1, .006, .02, x, (i + 1) * r, z + g / 2 - .02, .002); }
    const run = n * g; for (const s of [-1, 1]) { const len = Math.hypot(run, FH), a = Math.atan2(FH, run); k.tilt(x + s * (w / 2 - .02), FH / 2 - .1, z0 - run / 2 + g / 2, a, 0, 0, () => k.box('matte', '#f3f1eb', .06, .3, len, 0, -.15, 0, .01)); if (s < 0) { for (let i = 0; i < n; i++) k.post('metal', '#d9a441', x + s * (w / 2 - .02), (i + 1) * r, z0 - i * g, .9, .011, .011, 6); for (const h of [.92, .58]) k.cyl('oak', '#e9c08c', V(x + s * (w / 2 - .02), r + h, z0 + .06), V(x + s * (w / 2 - .02), FH + h, z0 - run + g), .027, .027, 10); } else k.cyl('oak', '#e9c08c', V(5.44, r + .75, z0 + .06), V(5.44, FH + .75, z0 - run + g), .024, .024, 10); }
    k.post('oak', '#e9c08c', x - w / 2 + .02, 0, z0 + .16, 1.14, .045, .045, 12); k.ball('metal', '#d9a441', x - w / 2 + .02, 1.17, z0 + .16, .055, 1, 12); }
  { const k = st.core[1], y = FH; for (let i = 0; i < 53; i++) { const x = -5.45 + i * .165; if (x > 3.2) break; k.post('metal', '#d9a441', x, y, -14.44, .98, .011, .011, 6); } k.box('oak', '#e9c08c', 8.75, .05, .075, -1.13, y + .98, -14.44, .02); k.box('oak', '#e9c08c', 8.75, .05, .05, -1.13, y + .04, -14.44, .01); for (const x of [-5.45, 3.22]) k.box('oak', '#e9c08c', .08, 1.06, .08, x, y, -14.44, .012); k.post('metal', '#d9a441', 4.98, y, -14.44, .95, .02, .02, 8); }

  roof(st, GZ); return W;
}
const OAKC = '#ffffff';

function roof(st: Stage, GZ: number) {
  const k = st.roofKit;
  for (const s of [-1, 1]) {
    const cx = s * 11.6, w = 12; k.slab('plaster', '#ffffff', w, .5, 10, cx, 6.2, -13); k.slab('plaster', '#ffffff', w + .5, .35, 11.1, cx, 6.7, -12.65); k.slab('metal', '#d9a441', w + .56, .09, 11.16, cx, 6.83, -12.65); k.slab('matte', '#d8d2c6', w - .3, .05, 9.9, cx, 7.05, -13);
    for (const [ww, dd, x, z] of [[w + .2, .22, cx, -7.94], [w + .2, .22, cx, -18.0], [.22, 10, cx - 6, -13], [.22, 10, cx + 6, -13]]) k.slab('plaster', '#ffffff', ww, .7, dd, x, 7.05, z);
    for (let i = 0; i <= 5; i++) fin(k, s * (5.6 + i * 2.4), 6.2, 6.7); for (let i = 0; i < 5; i++) k.add('rose', new THREE.BoxGeometry(2.1, .48, .1).translate(s * (6.8 + i * 2.4), 6.45, -7.95), '#ffffff', 'world');
    k.slab('plaster', '#ffffff', .2, 3.4, 9.8, s * 5.6, 6.2, -13.1); pier(k, s, 6.2, 10.4);
  }
  /* tower over the lobby */
  k.slab('plaster', '#ffffff', 11.4, 3.4, .2, 0, 6.2, -17.9); k.slab('plaster', '#ffffff', 11.8, 1.1, 4.4, 0, 9.6, -7.55); k.slab('metal', '#d9a441', 11.9, .1, 4.5, 0, 9.55, -7.55); k.slab('plaster', '#ffffff', 11.4, .4, 8.4, 0, 9.6, -13.9);
  for (let i = 0; i <= 6; i++) k.box('satin', DARK, .08, 3.4, .16, -4.5 + i * 1.5, 6.2, GZ, .01); for (const y of [7.3, 9.45]) k.box('satin', DARK, 9.4, .1, .14, 0, y, GZ, .01); k.box('glass', '#ffffff', 9.3, 3.3, .02, 0, 6.2, GZ, .002);
  /* coloured pendants and wall discs, straight from the exterior model */
  const cs = ['#ffd08a', '#ffd08a', '#ffbf45', '#4fd6a8', '#ff6a5e']; for (let i = 0; i < 30; i++) { const x = rr(-4, 2.6), z = Z.front - rr(1.2, 4.4), y = rr(4.8, 8.4), r = rr(.11, .22); k.ball('gloss', cs[i % 5], x, y, z, r, 1, 14); k.post('matte', DARK, x, y + r, z, 9.6 - y - r, .007, .007, 4); }
  for (let i = 0; i < 13; i++) k.add('matte', new THREE.CylinderGeometry(1, 1, .06, 32).rotateX(Math.PI / 2).scale(rr(.25, .75), rr(.25, .75), 1).translate(rr(-4.4, 4.4), rr(6.9, 9), -17.76 + i * .012), BRAND[i % 6]);
  /* terrace pergola on the left, solar panels on the right, cooling units */
  for (let i = 0; i < 22; i++) k.box('wood', '#ffffff', .1, .2, 5, -16.8 + i * .5, 9.4, -11.2, .008); for (const x of [-16.6, -11.6, -6.6]) for (const z of [-9, -13.4]) k.box('wood', '#ffffff', .16, 2.3, .16, x, 7.1, z, .01); for (const z of [-9, -13.4]) k.box('wood', '#ffffff', 10.8, .18, .14, -11.6, 9.24, z, .01);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) k.tilt(7 + i * 1.8, 7.75, -10.8 - j * 3, -Math.PI / 2 + .42, 0, 0, () => { k.box('metal', '#b9c0c8', 1.66, 1.96, .04, 0, -.98, 0, .01); k.box('gloss', '#142c5c', 1.58, 1.88, .05, 0, -.94, .006, .006); for (let q = 1; q < 4; q++) k.bit('satin', '#8fa3c4', .012, 1.88, .002, -.79 + q * .395, -.94, .0325); for (let q = 1; q < 5; q++) k.bit('satin', '#8fa3c4', 1.58, .012, .002, 0, -.94 + q * .376, .0325); });
  for (const [x, z] of [[8, -16.6], [10, -16.6], [12, -16.6], [-14, -16.4], [-12, -16.4]]) { k.box('satin', '#f1f0ea', 1.3, .9, .9, x, 7.1, z, .05); k.post('satin', DARK, x, 8, z, .03, .33, .33, 20); for (let i = 0; i < 4; i++) k.bit('satin', '#9aa1a8', 1.1, .02, .01, x, 7.3 + i * .14, z + .455); }
  sign(st);
}

/* ---------- the sign: R O O T S, where T is a trunk holding a pencil ---------- */
export const signMats: { m: THREE.MeshStandardMaterial; k: number }[] = [];
export function rootsLetters(S: number, depth: number, put: (key: string, c: string, g: THREE.BufferGeometry) => void) {
  const font = new Font(letters), u = S / 2.05; let x = -4.35 * u;
  for (const [ch, c] of [['R', '#ffb52a'], ['O', '#12a37c'], ['O', '#e02a3c'], ['T', ''], ['S', '#ffb52a']]) {
    if (ch === 'T') {
      x += .85 * u; const y = 1.86 * u, z = depth / 2, tr = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, n: number) => new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), n, 1).translate(0, a.distanceTo(b) / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())).translate(a.x, a.y, a.z), q = (dx: number, dy: number) => V(x + dx * u, y + dy * u, z);
      put('trunk', '#b5713a', tr(V(x, 0, z), V(x, .55 * u, z), .42 * u, .2 * u, 14)); put('trunk', '#b5713a', tr(V(x, .55 * u, z), V(x, 1.75 * u, z), .2 * u, .17 * u, 14)); put('pink', '#ff7fa0', tr(q(-.85, -.1), q(-.62, -.07), .16 * u, .16 * u, 6)); put('R', '#ffb52a', tr(q(-.62, -.07), q(.6, .1), .16 * u, .16 * u, 6)); put('tip', '#e3b780', tr(q(.6, .1), q(1, .16), .16 * u, .03 * u, 6)); x += .95 * u; continue;
    }
    const g = new TextGeometry(ch, { font, size: S, depth, curveSegments: small ? 6 : 10, bevelEnabled: true, bevelThickness: .04 * u, bevelSize: .03 * u, bevelSegments: 2 }); g.computeBoundingBox(); const b = g.boundingBox!; g.translate(x - b.min.x, -b.min.y, 0); put(ch + c, c, g); x += b.max.x - b.min.x + .16 * u;
  }
}
function sign(st: Stage) {
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  rootsLetters(2.05, .34, (key, c, g) => {
    let m = mats.get(key); if (!m) { mats.set(key, m = new THREE.MeshStandardMaterial({ color: c, roughness: .35, emissive: c })); signMats.push({ m, k: key === 'trunk' || key === 'tip' ? .5 : 1 }); }
    const o = new THREE.Mesh(g, m); o.position.set(0, 10.72, -5.95); o.castShadow = o.receiveShadow = true; st.roof.add(o);
  });
}
