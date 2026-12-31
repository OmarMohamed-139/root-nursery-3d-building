// Camera: orbit within limits, smooth zoom, eased flights between places.
import * as THREE from 'three';
import { V, calm } from './world/kit';

export interface Shot {
  t: THREE.Vector3; th: number; ph: number; fov: number;
  /** points that must stay in view; the distance follows from them and from the free part of the screen */
  fit: THREE.Vector3[]; r?: number;
  th0: [number, number]; ph0: [number, number]; zoom: [number, number];
}
export interface Insets { l: number; r: number; t: number; b: number }
const ease = (t: number) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export class Rig {
  readonly cam = new THREE.PerspectiveCamera(40, 1, .12, 760);
  private now = { t: V(), th: 0, ph: 1.2, r: 30, fov: 40, ox: 0, oy: 0 };
  private goal = { ...this.now, t: V() };
  private from = { ...this.now, t: V() };
  private shot!: Shot; private base = 30; private k = 1; private dur = 1; private flying = false;
  private w = 1; private h = 1; private inset: Insets = { l: 0, r: 0, t: 0, b: 0 };
  moved = true;
  onTap?: (x: number, y: number) => void;
  onHover?: (x: number, y: number) => void;
  onGrab?: () => void;

  constructor(el: HTMLElement) {
    const live = new Map<number, { x: number; y: number }>(); let sum = 0, pinch = 0, t0 = 0;
    el.addEventListener('pointerdown', e => { live.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture(e.pointerId); if (live.size === 1) { sum = 0; t0 = performance.now(); } if (live.size === 2) { const [a, b] = [...live.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); sum = 99; } el.classList.add('grab'); });
    el.addEventListener('pointermove', e => {
      const p = live.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') this.onHover?.(e.clientX, e.clientY); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; sum += Math.abs(dx) + Math.abs(dy);
      if (live.size === 1) { if (sum > 5) { this.orbit(-dx * .0052 * (900 / Math.max(500, this.h)), -dy * .0042 * (900 / Math.max(500, this.h))); this.onGrab?.(); } }
      else { const [a, b] = [...live.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0 && d > 0) this.zoom(pinch / d); pinch = d; }
    });
    const up = (e: PointerEvent) => { if (!live.delete(e.pointerId)) return; el.classList.toggle('grab', live.size > 0); if (e.type === 'pointerup' && !live.size && sum < 7 && performance.now() - t0 < 600) this.onTap?.(e.clientX, e.clientY); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -140, 140) * .0011)); }, { passive: false });
  }
  orbit(dth: number, dph: number) { const s = this.shot; this.goal.th = clamp(this.goal.th + dth, ...s.th0); this.goal.ph = clamp(this.goal.ph + dph, ...s.ph0); this.moved = true; }
  zoom(f: number) { this.k = clamp(this.k * f, ...this.shot.zoom); this.goal.r = this.base * this.k; this.moved = true; }
  get atLimit() { return { in: this.k <= this.shot.zoom[0] + .001, out: this.k >= this.shot.zoom[1] - .001 }; }
  size(w: number, h: number) { this.w = w; this.h = h; this.cam.aspect = w / h; this.layout(); this.moved = true; }
  insets(i: Insets) { this.inset = i; if (this.shot) this.layout(); this.moved = true; }

  private layout() { // distance so that the subject fills the free area between the panels
    const s = this.shot; if (!s) return; const { l, r, t, b } = this.inset, fw = Math.max(.3, (this.w - l - r) / this.w), fh = Math.max(.3, (this.h - t - b) / this.h), ty = Math.tan(this.goal.fov * Math.PI / 360), tx = ty * this.cam.aspect;
    this.goal.ox = (l - r) / 2 / this.w; this.goal.oy = (t - b) / 2 / this.h;
    const z = V(Math.sin(s.ph) * Math.sin(s.th), Math.cos(s.ph), Math.sin(s.ph) * Math.cos(s.th)), x = V(Math.cos(s.th), 0, -Math.sin(s.th)), y = z.clone().cross(x), d = V(); let R = 0;
    for (const p of s.fit) { d.copy(p).sub(s.t); const q = d.dot(z); R = Math.max(R, Math.abs(d.dot(x)) / (tx * fw) + q, Math.abs(d.dot(y)) / (ty * fh) + q); }
    this.base = s.r ? Math.min(R, s.r) : R; this.goal.r = this.base * this.k;
  }
  go(s: Shot, ms = 1700) {
    const jump = calm || !this.shot; this.shot = s; this.k = 1; const n = this.now, g = this.goal;
    let d = (s.th - n.th) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; n.th = s.th - d; // shortest way round
    g.t.copy(s.t); g.th = s.th; g.ph = s.ph; g.fov = this.w < this.h ? Math.min(62, s.fov + 12) : s.fov; this.layout();
    this.from = { ...n, t: n.t.clone() }; this.dur = 0; this.flying = !jump; this.total = ms; if (jump) this.snap(); this.moved = true;
  }
  private total = 1700;
  private snap() { const { now: n, goal: g } = this; n.t.copy(g.t); n.th = g.th; n.ph = g.ph; n.r = g.r; n.fov = g.fov; n.ox = g.ox; n.oy = g.oy; }
  get busy() { return this.flying; }
  update(dt: number) {
    const { now: n, goal: g, from: f } = this;
    if (this.flying) {
      this.dur = Math.min(1, this.dur + dt * 1000 / this.total); const e = ease(this.dur), arc = Math.sin(Math.PI * e), far = f.t.distanceTo(g.t);
      n.t.lerpVectors(f.t, g.t, e); n.th = f.th + (g.th - f.th) * e; n.ph = f.ph + (g.ph - f.ph) * e - arc * Math.min(.22, far * .018); n.r = Math.exp(Math.log(f.r) + (Math.log(g.r) - Math.log(f.r)) * e) * (1 + arc * Math.min(.45, far * .03)); n.fov = f.fov + (g.fov - f.fov) * e; n.ox = f.ox + (g.ox - f.ox) * e; n.oy = f.oy + (g.oy - f.oy) * e; if (this.dur >= 1) this.flying = false; this.moved = true;
    } else if (calm) this.snap();
    else { const a = 1 - Math.exp(-dt * 9), b = 1 - Math.exp(-dt * 6); n.th += (g.th - n.th) * a; n.ph += (g.ph - n.ph) * a; n.r += (g.r - n.r) * a; n.fov += (g.fov - n.fov) * b; n.ox += (g.ox - n.ox) * b; n.oy += (g.oy - n.oy) * b; n.t.lerp(g.t, b); }
    const c = this.cam, s = Math.sin(n.ph); c.position.set(n.t.x + n.r * s * Math.sin(n.th), Math.max(.35, n.t.y + n.r * Math.cos(n.ph)), n.t.z + n.r * s * Math.cos(n.th)); c.lookAt(n.t); c.fov = n.fov;
    c.setViewOffset(this.w, this.h, -n.ox * this.w, -n.oy * this.h, this.w, this.h); c.updateMatrixWorld();
  }
  get target() { return this.now.t; }
}
