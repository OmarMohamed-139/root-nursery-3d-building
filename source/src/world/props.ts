// Furniture and small things. Every function draws around the current origin and faces +z.
import * as THREE from 'three';
import { ART } from './art';
import { BRAND, Kit, V, pick, rr, rnd, sheet, small } from './kit';

export const DARK = '#23272e', OAK = '#ffffff', STEEL = '#c3c8ce', BLUEGREY = '#5b7f9b', WHITE = '#f4f2ec';
const P = Math.PI;

export function childChair(k: Kit, c: string, h = .32) {
  k.blob(.34, .34, 0, 0, .45);
  for (const [x, z] of [[-.14, .13], [.14, .13]]) k.cyl('metal', STEEL, V(x * 1.15, 0, z * 1.15), V(x, h, z), .011, .011, 6);
  for (const x of [-.14, .14]) k.tube('metal', STEEL, [[x * 1.15, 0, -.18], [x, h * .7, -.14], [x, h, -.14], [x, h + .2, -.17], [x, h + .29, -.19]], .011, 8, 5);
  k.add('satin', sheet((u, v) => { const a = u * 2 - 1, b = v * 2 - 1; return V(a * .17 * (1 - .06 * b * b), h + .022 + .018 * a * a - .012 * Math.max(0, b) ** 2, b * .165); }, 6, 4), c);
  k.box('satin', c, .33, .026, .32, 0, h - .008, 0, .012);
  k.tilt(0, h + .2, -.172, -.12, 0, 0, () => k.box('satin', c, .34, .17, .022, 0, -.06, 0, .011));
}
export function table(k: Kit, w: number, d: number, h: number, edge: string, o: { top?: string; legs?: string; mat?: 'oak' | 'satin' } = {}) {
  k.blob(w, d, 0, 0, .42);
  k.box(o.mat ?? 'satin', o.top ?? '#f7f5ee', w - .02, .012, d - .02, 0, h, 0, .005);
  k.box('satin', edge, w, .03, d, 0, h - .03, 0, .014);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.post('satin', o.legs ?? edge, x * (w / 2 - .06), .02, z * (d / 2 - .06), h - .05, .02, .024, 8); k.post('matte', DARK, x * (w / 2 - .06), 0, z * (d / 2 - .06), .03, .026, .026, 8); }
}
export function book(k: Kit, w = .16, d = .21, c = pick(BRAND), x = 0, y = 0, z = 0) { k.bit('satin', '#fbf9f2', w * .96, .014, d * .96, x, y + .003, z); k.bit('satin', c, w, .004, d, x, y + .017, z); k.bit('satin', c, w, .003, d, x, y, z); }
export function pencils(k: Kit, x = 0, y = 0, z = 0) {
  k.lathe('satin', DARK, [[0, 0], [.034, 0], [.036, .09], [.033, .09], [.031, .006]], x, y, z, 12);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; k.cyl('satin', BRAND[i], V(x + Math.cos(a) * .012, y + .01, z + Math.sin(a) * .012), V(x + Math.cos(a) * .034, y + .17 + rr(0, .02), z + Math.sin(a) * .034), .0042, .0035, 5); }
}
export function monitor(k: Kit, w = .5) {
  const h = w * .6;
  k.box('satin', '#17191d', w * .42, .014, .17, 0, 0, 0, .006); k.post('satin', '#17191d', 0, .01, -.03, .12, .018, .016, 8);
  k.box('satin', '#17191d', w, h, .03, 0, .1, 0, .01);
  k.box('satin', '#17191d', w * .6, h * .55, .03, 0, .1 + h * .2, -.02, .014);
  return { y: .1 + h / 2, z: .0165, w: w - .03, h: h - .03 };
}
export function keyboard(k: Kit, w = .36, x = 0, y = 0, z = 0) { k.box('satin', '#2b3037', w, .014, w * .37, x, y, z, .005); k.tilt(x, y + .0155, z, -P / 2, 0, 0, () => k.art(ART.keys, w * .97, w * .35)); }
export function mouse(k: Kit, x: number, y: number, z: number) { k.add('matte', new THREE.PlaneGeometry(.17, .19).rotateX(-P / 2).translate(x, y + .002, z), '#35567c'); k.add('gloss', new THREE.SphereGeometry(.032, 10, 6).scale(1, .5, 1.6).translate(x, y + .012, z), '#20242a'); }

export function meshChair(k: Kit) { // black visitor chair on a chrome cantilever frame, as in the office photo
  k.blob(.52, .52, 0, 0, .5);
  for (const s of [-1, 1]) k.tube('metal', STEEL, [[s * .22, .43, .2], [s * .24, .3, .23], [s * .25, .04, .26], [s * .25, .014, .2], [s * .25, .014, -.2], [s * .22, .014, -.25], [0, .014, -.26]], .013, 26, 6);
  k.box('matte', '#15171a', .5, .075, .48, 0, .42, 0, .035);
  const back = (u: number, v: number, o = 0) => V((u * 2 - 1) * (.225 - .02 * v), .53 + v * .5, -.24 - .05 * Math.sin(v * P * .8) - v * .06 + .05 * (u * 2 - 1) ** 2 + o);
  const g = sheet((u, v) => back(u, v), 8, 8), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .42, uv.getY(i) * .5); k.add('mesh', g, '#24272c');
  const rim = Array.from({ length: 24 }, (_, i) => { const t = i / 24 * 4, u = t < 1 ? t : t < 2 ? 1 : t < 3 ? 3 - t : 0, v = t < 1 ? 0 : t < 2 ? t - 1 : t < 3 ? 1 : 4 - t, p = back(u, v); return [p.x, p.y, p.z]; }); k.tube('satin', '#111316', rim, .014, 48, 6, true);
  k.tube('satin', '#111316', [[-.11, .52, -.26], [-.12, .62, -.285], [-.06, .7, -.3], [.06, .7, -.3], [.12, .62, -.285], [.11, .52, -.26]], .012, 18, 6);
  k.cyl('satin', '#111316', V(0, .44, -.2), V(0, .56, -.255), .028, .022, 8);
  for (const s of [-1, 1]) k.tube('satin', '#111316', [[s * .245, .44, -.06], [s * .29, .54, -.12], [s * .295, .64, -.1], [s * .295, .665, .04], [s * .29, .64, .16]], .018, 16, 6);
}
export function execChair(k: Kit) {
  k.blob(.6, .6, 0, 0, .5); const c = '#1b1d21';
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3; k.cyl('satin', '#101215', V(0, .1, 0), V(Math.cos(a) * .28, .06, Math.sin(a) * .28), .024, .016, 7); k.ball('satin', '#0b0c0e', Math.cos(a) * .28, .03, Math.sin(a) * .28, .03, 1, 8); }
  k.post('metal', STEEL, 0, .1, 0, .3, .026); k.box('satin', c, .54, .13, .52, 0, .4, 0, .055);
  k.tilt(0, .52, -.24, -.14, 0, 0, () => { k.box('satin', c, .52, .62, .1, 0, 0, 0, .05); k.box('satin', '#23262b', .4, .22, .06, 0, .06, .045, .03); k.box('satin', '#23262b', .4, .2, .06, 0, .31, .045, .03); k.box('satin', '#23262b', .36, .13, .08, 0, .53, .035, .04); });
  for (const s of [-1, 1]) { k.box('satin', c, .07, .05, .34, s * .3, .66, .0, .022); k.tube('satin', '#101215', [[s * .26, .46, .12], [s * .32, .54, .13], [s * .3, .67, .1]], .018, 10, 6); }
}
export function teacherDesk(k: Kit) { // oak top on black steel legs, with the clutter of a real morning
  k.blob(1.4, .65, 0, 0, .5); const h = .73;
  k.box('oak', OAK, 1.4, .035, .66, 0, h, 0, .008);
  for (const x of [-.64, .64]) { for (const z of [-.27, .27]) k.box('satin', DARK, .04, h, .04, x, 0, z, .006); k.box('satin', DARK, .035, .035, .5, x, h - .05, 0, .006); }
  k.box('satin', DARK, 1.24, .035, .035, 0, h - .05, -.27, .006); k.box('satin', '#d9dde2', .4, .5, .5, .4, .2, 0, .012); for (let i = 0; i < 3; i++) k.box('metal', STEEL, .12, .012, .014, .4, .3 + i * .16, .256, .004);
  const y = h + .035;
  k.at(-.1, y, .02, P + .2, () => { k.box('satin', '#2a2d33', .34, .016, .24, 0, 0, 0, .005); k.tilt(0, .0175, .03, -P / 2, 0, 0, () => k.art(ART.keys, .29, .11)); k.tilt(0, .012, -.12, -.28, 0, 0, () => { k.box('satin', '#17191d', .34, .23, .01, 0, 0, 0, .004); k.art(ART.laptop, .33, .22, 0, .115, .0065); k.at(0, .115, -.0065, P, () => k.art(ART.laptop, .32, .21)); }); });
  book(k, .22, .29, '#2f8f5b', -.5, y, .06); book(k, .2, .27, '#c93240', -.5, y + .021, .07); pencils(k, .28, y, -.16); k.lathe('gloss', '#f4f1e8', [[0, 0], [.034, 0], [.04, .09], [.036, .09], [.03, .01]], .16, y, .2, 12);
  k.box('matte', '#c98a5a', .15, .06, .07, .42, y, .18, .02); k.box('satin', '#e6e2d6', .2, .06, .11, .5, y, -.18, .008);
}
export function bag(k: Kit, c: string, c2: string, s = 1) { // school bag, back against z=0
  k.at(0, 0, .1, 0, () => {
    k.box('matte', c, .29, .37, .15, 0, 0, 0, .055); k.box('matte', c2, .23, .17, .06, 0, .04, .09, .025); k.box('matte', c2, .24, .03, .155, 0, .27, 0, .012);
    k.box('satin', DARK, .2, .008, .01, 0, .185, .118, .003); k.box('satin', DARK, .245, .01, .012, 0, .305, .078, .003); k.box('metal', '#d9a441', .012, .03, .01, .08, .158, .122, .003);
    for (const x of [-.165, .165]) k.box('matte', c2, .035, .15, .09, x, .05, 0, .015); k.post('gloss', pick(BRAND), .167, .08, 0, .17, .026, .024, 8);
    k.add('matte', new THREE.TorusGeometry(.04, .009, 5, 10, P).translate(0, .37, -.02), c2); for (const x of [-.08, .08]) k.box('matte', c2, .045, .3, .02, x, .03, -.082, .008);
  }, s);
}
export function hookRail(k: Kit, n: number, gap = .3, bags = true) {
  k.box('oak', OAK, n * gap + .1, .09, .02, 0, .92, .01, .006); const cs = ['#e0569a', '#2f6fd0', '#7d62b8', '#c93240', '#1f8a6d', '#f08a24', '#3b4a63', '#e77aa0'], c2 = ['#f5a9cb', '#8fb8f0', '#c8b6ee', '#1d3557', '#a9dfca', '#ffd49b', '#7ad0c2', '#fff1a8'];
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap; k.tube('metal', STEEL, [[x, .97, .02], [x, .95, .055], [x, .97, .075], [x, .99, .078]], .007, 8, 5); k.ball('satin', BRAND[i % 6], x, .995, .078, .013, 1, 7); if (bags && (i * 7) % 5 !== 3) k.at(x, .53, .01, 0, () => bag(k, cs[(i * 3 + n) % 8], c2[(i * 3 + n) % 8], .92)); }
}
export function shelf(k: Kit, w: number, h: number, rows: number, o: { fill?: 'books' | 'mix' | 'files' | 'bins'; d?: number; color?: string; cols?: number } = {}) {
  const d = o.d ?? .32, c = o.color ?? '#ffffff', m = 'oak' as const, cols = o.cols ?? Math.max(1, Math.round(w / .8)), t = .02;
  k.blob(w, d, 0, d / 2, .5); k.at(0, 0, d / 2, 0, () => {
    k.box(m, c, w, h, .012, 0, 0, -d / 2 + .008, .004); for (let i = 0; i <= cols; i++) k.box(m, c, t, h, d, (i / cols - .5) * (w - t), 0, 0, .004); for (let j = 0; j <= rows; j++) k.box(m, c, w, t, d, 0, j ? j / rows * (h - t) : .04, 0, .004);
    const ch = (h - t) / rows, cw = (w - t) / cols;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x0 = -w / 2 + t + i * cw + .015, x1 = x0 + cw - .05, y = (j ? j * ch : .04) + t, H = ch - (j ? 0 : .04) - t, kind = o.fill === 'mix' ? pick(['books', 'bins', 'toys', 'books']) : o.fill ?? 'books';
      if (kind === 'books' || kind === 'files') { let x = x0; const end = x1 - (rnd() < .5 ? rr(.05, cw * .35) : 0); while (x < end - .03) { const bw = kind === 'files' ? .055 : rr(.014, .036), bh = Math.min(H - .03, kind === 'files' ? .29 : rr(.17, .27)); k.bit('satin', kind === 'files' ? pick(['#24406e', '#7c1f2b', '#2b6b57', '#3b3f47']) : pick(BRAND), bw - .002, bh, d * .68, x + bw / 2, y, .02); if (kind === 'files') k.bit('matte', '#fff', bw * .6, .07, .002, x + bw / 2, y + bh * .55, .02 + d * .34 + .001); x += bw; } }
      else if (kind === 'bins') { k.box('satin', pick(BRAND), Math.min(.34, cw - .08), Math.min(.19, H * .62), d * .8, (x0 + x1) / 2, y, .01, .02); for (let q = 0; q < 7; q++) k.ball('satin', pick(BRAND), (x0 + x1) / 2 + rr(-.11, .11), y + Math.min(.19, H * .62), rr(-.07, .07), .033, 1, 7); }
      else { let x = x0 + .06; while (x < x1 - .04) { const q = rnd(), s = rr(.05, .075); if (q < .35) k.box('satin', pick(BRAND), s * 1.3, s * 1.3, s * 1.3, x, y, .03, .008); else if (q < .7) { for (let r = 0; r < 4; r++) k.lathe('satin', BRAND[(r + j) % 6], [[0, 0], [.062 - r * .012, 0], [.062 - r * .012, .028], [0, .028]], x, y + r * .029, .03, 12); k.ball('satin', '#c93240', x, y + .13, .03, .02, 1, 8); } else teddy(k, x, y, .02, .5); x += .19; } }
    }
  });
}
export function teddy(k: Kit, x: number, y: number, z: number, s = 1, c = pick(['#b98352', '#d9b382', '#8a6246'])) {
  k.at(x, y, z, rr(-.3, .3), () => { k.ball('matte', c, 0, .13, 0, .11, 1.15, 10); k.ball('matte', c, 0, .31, .01, .085, .95, 10); for (const q of [-1, 1]) { k.ball('matte', c, q * .065, .38, 0, .032, 1, 7); k.ball('matte', c, q * .11, .17, .05, .04, 1.3, 7); k.ball('matte', c, q * .07, .045, .09, .045, .9, 7); } k.ball('matte', '#f1dfc4', 0, .295, .078, .035, .8, 8); k.ball('gloss', '#1c1512', 0, .308, .11, .011, 1, 6); for (const q of [-1, 1]) k.ball('gloss', '#1c1512', q * .034, .335, .079, .009, 1, 6); }, s);
}
export function ac(k: Kit) { // split unit on the wall, z=0 is the wall, y=0 its lower edge
  k.box('satin', '#f7f8f8', .92, .29, .2, 0, 0, .1, .035); k.box('satin', '#d5dadd', .84, .05, .02, 0, .015, .196, .008); for (let i = 0; i < 3; i++) k.bit('satin', '#333940', .8, .005, .004, 0, .024 + i * .013, .207);
  k.bit('satin', '#c3cacf', .86, .004, .002, 0, .23, .201); k.bit('gloss', '#2f9e63', .018, .006, .002, .36, .1, .201); k.box('satin', '#f1f2f2', .06, .5, .04, .43, .25, .02, .01);
}
export function socket(k: Kit, n = 1) { for (let i = 0; i < n; i++) { k.box('satin', '#fbfbf9', .085, .085, .012, i * .095, 0, .006, .008); for (const x of [-.014, .014]) k.bit('matte', '#30343a', .009, .012, .002, i * .095 + x, .036, .0125); } }
export function lightSwitch(k: Kit) { k.box('satin', '#fbfbf9', .085, .085, .012, 0, 0, .006, .008); k.box('satin', '#ffffff', .05, .056, .008, 0, .014, .014, .004); }
/** Ceiling light: slim bars hung on a rail that crosses the room, because the ceiling itself is cut away. */
export function luminaire(k: Kit, span: number, bars: number[]) { k.box('metal', '#d7dade', span, .028, .03, 0, 2.9, 0, .006); for (const x of bars) { k.box('satin', '#f3f4f3', 1.15, .035, .13, x, 2.8, 0, .01); k.box('lamp', '#ffffff', 1.1, .012, .105, x, 2.789, 0, .004); for (const s of [-.4, .4]) k.post('metal', STEEL, x + s, 2.83, 0, .075, .004, .004, 5); } }
export function plant(k: Kit, h: number, o: { pot?: string; r?: number; n?: number; trunk?: boolean; tint?: string } = {}) {
  const r = o.r ?? h * .26, pot = o.trunk ? .15 : Math.min(.16, h * .2), n = Math.round((o.n ?? 26) * (small ? .7 : 1)); k.blob(pot * 2.2, pot * 2.2, 0, 0, .55);
  k.lathe('satin', o.pot ?? '#e9e4d8', [[0, 0], [pot * .75, 0], [pot, pot * 1.7], [pot * .92, pot * 1.7], [pot * .86, pot * 1.5], [0, pot * 1.5]]); k.lathe('matte', '#3a2a1e', [[0, pot * 1.52], [pot * .9, pot * 1.5]]);
  const y0 = o.trunk ? h * .52 : pot * 1.5; if (o.trunk) { k.cyl('matte', '#7a5c40', V(0, pot * 1.4, 0), V(.02, h * .6, .01), .018, .013, 7); for (let i = 0; i < 5; i++) { const a = i * 1.3; k.cyl('matte', '#7a5c40', V(.02, h * (.5 + i * .02), 0), V(Math.cos(a) * r * .5, h * (.66 + i * .05), Math.sin(a) * r * .5), .009, .004, 5); } }
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / n), t = o.trunk ? rnd() : q, s = o.trunk ? rr(.24, .4) * h * .36 : rr(.5, .8) * h * .62; const y = o.trunk ? y0 + t * (h - y0 - .05) : y0, R = o.trunk ? r * Math.sin(P * (.15 + .8 * t)) * rr(.35, .9) : pot * .5 * q;
    k.tilt(Math.cos(a) * R, y, Math.sin(a) * R, o.trunk ? rr(.2, .9) : .25 + q * .75, P / 2 - a, rr(-.2, .2), () => k.add('leaf', new THREE.PlaneGeometry(s * .8, s, 1, 1).translate(0, s * .5, 0), o.tint ?? '#cfe0b0')); }
}
export function sofa(k: Kit, w: number, c: string) {
  k.blob(w, .8, 0, 0, .55); k.box('matte', c, w, .2, .74, 0, .12, 0, .04); const n = Math.round(w / .72); for (let i = 0; i < n; i++) k.box('matte', c, (w - .3) / n - .012, .15, .6, (i - (n - 1) / 2) * (w - .3) / n, .3, .05, .05);
  k.tilt(0, .3, -.29, -.12, 0, 0, () => { for (let i = 0; i < n; i++) k.box('matte', c, (w - .3) / n - .012, .42, .16, (i - (n - 1) / 2) * (w - .3) / n, .06, 0, .06); }); for (const s of [-1, 1]) k.box('matte', c, .15, .42, .74, s * (w / 2 - .075), .14, 0, .05); for (const x of [-1, 1]) for (const z of [-.28, .28]) k.post('oak', OAK, x * (w / 2 - .1), 0, z, .13, .02, .026, 8);
}
export function rug(k: Kit, w: number, d: number, cs: string[], round = false) { if (round) cs.forEach((c, i) => k.add('cloth', new THREE.CylinderGeometry(w / 2 * (1 - i / cs.length), w / 2 * (1 - i / cs.length), .012 + i * .0025, 44).translate(0, .006 + i * .0013, 0), c)); else cs.forEach((c, i) => k.box('cloth', c, w - i * .24, .012 + i * .003, d - i * .24, 0, 0, 0, .004)); }
/** Door leaf hinged at x=0, opening towards +x, 0.9 m wide. */
export function doorLeaf(k: Kit, c: string, sign?: number[], w = .9, h = 2.08) {
  k.box('satin', c, w, h, .042, w / 2, .01, 0, .006); for (const s of [-1, 1]) { k.box('satin', c, w - .24, .7, .008, w / 2, .2, s * .023, .003); k.box('metal', STEEL, .035, .16, .01, w - .075, .96, s * .025, .004); k.tube('metal', STEEL, [[w - .075, 1.06, s * .025], [w - .075, 1.06, s * .06], [w - .1, 1.06, s * .068], [w - .2, 1.06, s * .068]], .009, 10, 6); k.box('metal', STEEL, w - .06, .16, .004, w / 2, .03, s * .023, .002); k.box('glass', '#ffffff', .16, .6, .006, w - .26, 1.28, s * .022, .002); }
  k.box('satin', '#2c3138', .18, .62, .043, w - .26, 1.27, 0, .004); if (sign) for (const s of [0, 1]) k.at(w * .36, 1.62, 0, s * P, () => k.art(sign as [number, number, number, number], .36, .14, 0, 0, .024));
}
export function doorFrame(k: Kit, w = .9, h = 2.08, c = '#30363e', t = .24) { for (const x of [-.03, w + .03]) k.box('satin', c, .06, h + .05, t, x, 0, 0, .006); k.box('satin', c, w + .12, .06, t, w / 2, h + .01, 0, .006); }
