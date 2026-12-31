// The page around the 3D view: slim panels, both languages, everything reachable by keyboard.
import { BOOK_URL, CREDIT, DAY, ROOMS, T, type Lang, type Room, type Text, type View } from './content';
import type { Insets } from './rig';

const ICON: Record<string, string> = {
  prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>', moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7"/>',
  screen: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M9 20.5h6"/>', blinds: '<path d="M4 4h16M5.5 4v12h13V4M5.5 8h13M5.5 12h13M16 16v4"/>', lamp: '<path d="M12 3v4M6 14a6 6 0 0 1 12 0zM10.5 17.5a1.6 1.6 0 0 0 3 0"/>', door: '<path d="M6 21V4h9v17M4 21h16M15 6l4 1.5V21M12 12.5v.5"/>', pc: '<rect x="4" y="4" width="16" height="11" rx="1.5"/><path d="M12 15v4M7.5 19.5h9M8 8h5"/>', swing: '<path d="M4 20L8 4h8l4 16M10.5 4v10M13.5 4v10M9.5 14h5"/>',
};
const svg = (n: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const $ = <E extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<E>(s)!;

export interface Actions { view(v: View): void; room(id: string): void; step(d: 1 | -1): void; close(): void; toggle(room: string, ctl: string): void; zoom(d: 1 | -1): void; home(): void; evening(): void; lang(l: Lang): void; layout(): void }
export interface State { view: View; room: string | null; evening: boolean; lang: Lang; on: (room: string, ctl: string) => boolean }

export class UI {
  private root = $('#ui'); private labels = $('#labels'); private dayOpen = innerWidth >= 1180; private hint = true; private timer = 0;
  readonly tags = new Map<string, HTMLButtonElement>();
  constructor(private act: Actions, private s: State) {
    this.root.innerHTML = `
      <header class="top">
        <div class="brand panel"><img src="${import.meta.env.BASE_URL}logo.png" width="98" height="37" alt=""><h1></h1></div>
        <div class="floors panel" role="group"></div>
        <div class="tools"><button class="ic panel eve" type="button">${svg('moon')}</button><button class="panel lang" type="button"></button><a class="book" href="${BOOK_URL}"></a></div>
      </header>
      <aside class="day panel" id="day"><div class="head"><h2></h2><span class="tag"></span><button class="ic" type="button" data-a="day">${svg('close')}</button></div><ol></ol></aside>
      <div class="side"><button class="ic panel dayb" type="button" data-a="day" aria-controls="day">${svg('clock')}</button><div class="panel zoom"><button class="ic" type="button" data-z="1">${svg('plus')}</button><button class="ic" type="button" data-z="-1">${svg('minus')}</button><button class="ic" type="button" data-a="home">${svg('home')}</button></div></div>
      <section class="card panel" aria-live="polite" hidden></section>
      <p class="hint"></p>
      <footer class="foot"><nav class="rooms panel" id="rooms" tabindex="-1"><button class="ic" type="button" data-s="-1">${svg('prev')}</button><div class="list"></div><button class="ic" type="button" data-s="1">${svg('next')}</button></nav><small class="credit" dir="ltr">${CREDIT}</small></footer>`;
    this.root.addEventListener('click', e => {
      const b = (e.target as Element).closest<HTMLElement>('button,a'); if (!b) return; const d = b.dataset;
      if (d.v) act.view(d.v as View); else if (d.r) { act.room(d.r); if (innerWidth < 760) this.setDay(false); } else if (d.s) act.step(+d.s as 1 | -1); else if (d.z) act.zoom(+d.z as 1 | -1); else if (d.c) act.toggle(this.s.room!, d.c); else if (d.a === 'home') act.home(); else if (d.a === 'close') act.close(); else if (d.a === 'day') { this.setDay(!this.dayOpen); $(this.dayOpen ? '.day .ic' : '.dayb', this.root).focus({ preventScroll: true }); }
      else if (b.classList.contains('eve')) act.evening(); else if (b.classList.contains('lang')) act.lang(this.s.lang === 'ar' ? 'en' : 'ar');
    });
    for (const r of ROOMS) { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = 'pin'; b.style.setProperty('--c', r.accent); b.onclick = () => act.room(r.id); this.labels.append(b); this.tags.set(r.id, b); }
    this.render(); this.setDay(this.dayOpen);
  }
  private t = (x: Text) => x[this.s.lang];
  setDay(open: boolean) { this.dayOpen = open; $('.day', this.root).hidden = !open; const b = $('.dayb', this.root); b.setAttribute('aria-expanded', String(open)); document.body.classList.toggle('day-open', open); this.act.layout(); }
  endHint() { if (!this.hint) return; this.hint = false; $('.hint', this.root).classList.add('gone'); }
  startHint() { this.timer = window.setTimeout(() => this.endHint(), 9000); void this.timer; }

  /** Rewrite all words, for a change of language. */
  render() {
    const { lang } = this.s, t = this.t, h = document.documentElement; h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = t(T.title);
    const name = (q: string, x: Text) => { const e = $(q, this.root); e.setAttribute('aria-label', t(x)); e.title = t(x); };
    $('.skip').textContent = t(T.skip); $('#view').setAttribute('aria-label', t(T.canvas)); $('.brand h1', this.root).innerHTML = lang === 'ar' ? 'حضانة <bdi lang="en">Roots</bdi>' : 'Roots Nursery';
    const fl = $('.floors', this.root); fl.setAttribute('aria-label', t(T.floors)); fl.innerHTML = (['exterior', 'ground', 'upper'] as const).map(v => `<button type="button" data-v="${v}">${t(T[v])}</button>`).join('');
    const l = $('.lang', this.root); l.innerHTML = `<span class="full">${t(T.lang)}</span><span class="short" aria-hidden="true">${lang === 'ar' ? 'EN' : 'ع'}</span>`; l.lang = lang === 'ar' ? 'en' : 'ar'; l.setAttribute('aria-label', t(T.langLabel)); $('.book', this.root).textContent = t(T.book);
    name('.dayb', T.dayOpen); name('.day .ic', T.close); name('[data-z="1"]', T.zoomIn); name('[data-z="-1"]', T.zoomOut); name('[data-a="home"]', T.home); name('[data-s="-1"]', T.prev); name('[data-s="1"]', T.next); name('.eve', T.toEvening);
    $('.day h2', this.root).textContent = t(T.day); $('.day .tag', this.root).textContent = t(T.sample); $('.day ol', this.root).innerHTML = DAY.map(d => `<li><button type="button" data-r="${d.room}"><time dir="ltr">${d.time}</time><span>${t(d.what)}</span></button></li>`).join('');
    const nav = $('.rooms', this.root); nav.setAttribute('aria-label', t(T.rooms)); $('.list', nav).innerHTML = ROOMS.map(r => `<button type="button" data-r="${r.id}" style="--c:${r.accent}">${t(r.name)}</button>`).join('');
    $('.hint', this.root).textContent = t(T.hint); for (const r of ROOMS) this.tags.get(r.id)!.textContent = t(r.name);
    this.card(); this.sync();
  }
  private card() {
    const c = $('.card', this.root), r = ROOMS.find(q => q.id === this.s.room), t = this.t; document.body.classList.toggle('in-room', !!r); if (!r) { c.hidden = true; return; }
    c.hidden = false; c.style.setProperty('--c', r.accent);
    c.innerHTML = `<div class="head"><h2>${t(r.name)}</h2><button class="ic" type="button" data-a="close" aria-label="${t(T.close)}" title="${t(T.close)}">${svg('close')}</button></div><p>${t(r.about)}</p><div class="ctl">${r.controls.map(q => `<button type="button" role="switch" data-c="${q.id}">${svg(q.icon)}<span>${t(q.label)}</span><i></i></button>`).join('')}</div>`;
  }
  /** Bring pressed states in line with the scene. */
  sync(newRoom = false) {
    if (newRoom) this.card(); const { view, room, evening } = this.s;
    this.root.querySelectorAll<HTMLElement>('.floors [data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === view)));
    this.root.querySelectorAll<HTMLElement>('.rooms [data-r]').forEach(b => { const on = b.dataset.r === room; if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); if (on && newRoom) { const l = b.parentElement!; const a = b.getBoundingClientRect(), p = l.getBoundingClientRect(); l.scrollBy({ left: a.left + a.width / 2 - p.left - p.width / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } });
    if (room) this.root.querySelectorAll<HTMLElement>('.card [data-c]').forEach(b => b.setAttribute('aria-checked', String(this.s.on(room, b.dataset.c!))));
    const e = $('.eve', this.root); e.setAttribute('aria-pressed', String(evening)); e.innerHTML = svg(evening ? 'sun' : 'moon');
  }
  zoomLimits(l: { in: boolean; out: boolean }) { $('[data-z="1"]', this.root).setAttribute('aria-disabled', String(l.in)); $('[data-z="-1"]', this.root).setAttribute('aria-disabled', String(l.out)); }
  /** Free part of the screen between the panels. */
  insets(): Insets {
    const W = innerWidth, H = innerHeight, box = (q: string) => { const e = $(q, this.root); return e.hidden || !e.offsetWidth ? null : e.getBoundingClientRect(); }, fl = box('.floors')!, ft = box('.foot')!, card = box('.card'), day = box('.day'), i: Insets = { l: 0, r: 0, t: Math.max(fl.bottom, 60) + 6, b: H - ft.top + 6 };
    if (W < 760) { if (card) i.b = H - card.top + 4; return i; }
    for (const q of [card, W >= 1100 ? day : null]) if (q) { if (q.left < W / 2) i.l = Math.max(i.l, q.right + 8); else i.r = Math.max(i.r, W - q.left + 8); } return i;
  }
}
export const roomById = (id: string): Room | undefined => ROOMS.find(r => r.id === id);
