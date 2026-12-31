// Furnishing, room by room. Finishes follow the nursery's own photos (classroom, office); nobody is modelled.
import * as THREE from 'three';
import { ART, labScreen, lessonScreen, officeScreen, teacherScreen, welcomeScreen } from './art';
import { DOORS, END_WINDOWS, BAYS, rootsLetters, type CutWall, type F, type Stage, type Walls } from './building';
import { BRAND, FH, Kit, V, X, own, pick, rr } from './kit';
import * as p from './props';

const P = Math.PI, BACK = -15.52;

export function furnish(st: Stage, W: Walls, logo: HTMLImageElement) {
  classroom(st, W, 0); classroom(st, W, 1); bathroom(st, W, 0); bathroom(st, W, 1);
  lobby(st, W, logo); foyer(st, W); office(st, W); lab(st, W); staff(st, W); corridors(st, W); gallery(st, W);
}

/** Hang a ceiling light over floor f. */
const hanger = (st: Stage, f: F) => (x: number, _y: number, z: number, ry: number, span: number, bars: number[]) => st.lamps[f].at(x, f * FH, z, ry, () => p.luminaire(st.lamps[f], span, bars));

/** Blinds of a corner room: the windows of the end wall and of the street wall move together. */
const cornerBlinds = (st: Stage, room: string, end: CutWall, side: 1 | -1, front: CutWall, bays: number[]) => st.blinds(room, [{ wall: end, side, at: END_WINDOWS, w: 1.62 }, { wall: front, side: -1, at: bays, w: 1.98 }]);

function wallScreen(st: Stage, w: CutWall, side: 1 | -1, x: number, y: number, width: number, tex: THREE.Texture, room: string, ctl: string, on = false, wire = true) {
  const h = width * .5625, at = st.face(w, side, x, y, k => {
    k.box('satin', '#14161a', width + .05, h + .05, .05, 0, -h / 2 - .025, .055, .012); k.box('matte', DARKER, width * .4, h * .4, .05, 0, -h * .2, .025, .004); k.bit('metal', '#8d949c', .05, .006, .002, 0, -h / 2 - .018, .0815);
    if (wire) k.tube('satin', '#111316', [[-width * .2, -h / 2 - .02, .05], [-width * .08, -h / 2 - .1, .03], [width * .12, -h / 2 - .1, .03], [width * .3, -h / 2 - .02, .05]], .006, 16, 5);
  });
  const m = st.screen(w.inner, tex, width, h, at, .0815, room, ctl); st.toggle(`${room}.${ctl}`, on, v => { m.emissiveIntensity = v * 1.05; }, 5); return m;
}
const DARKER = '#0e1013';

function daysAndRules(k: Kit, x: number) { // paper balloons placed like the real wall, next to the class rules
  k.art(ART.rules, .52, .9, x, 1.42, .008);
  const at = [[-.35, .55], [-.02, .8], [.36, .57], [-.04, .1], [-.34, -.32], [.35, -.24], [.05, -.62]]; at.forEach(([dx, dy], i) => k.tilt(x + .86 + dx, 1.56 + dy, .009 + i * .0006, 0, 0, [.05, -.03, -.06, .04, .02, -.05, .06][i], () => k.art(ART.days[i], .34, .612, 0, -.08)));
}

function classroom(st: Stage, W: Walls, f: F) {
  const hang = hanger(st, f);
  const id = f ? 'class2' : 'class1', y = f * FH, k = st.core[f], back = W.corr.class[f], right = W.pL1[f], left = W.endL[f], n = f + 1 as 1 | 2;
  st.door('door', back, DOORS.class, id, f ? '#d8b98f' : '#d8b98f', ART.sign[id]);
  /* teaching wall: screen above a wide whiteboard, rules, balloons */
  st.face(back, 1, -14.45, 0, q => {
    q.box('metal', '#cfd4d9', 3.36, 1.3, .025, 0, .72, .0125, .006); q.box('gloss', '#fbfcfd', 3.3, 1.24, .012, 0, .75, .024, .004); q.box('oak', '#ffffff', 3.36, .035, .09, 0, .69, .05, .008);
    q.box('satin', '#c02c36', .14, .03, .045, -1.2, .726, .06, .008); ['#1f4fa3', '#1a1c20', '#2c8a4b'].forEach((c, i) => q.cyl('satin', c, V(-.8 + i * .16, .736, .06), V(-.68 + i * .16, .736, .062), .008, .008, 7)); q.art(ART.calendar, .3, .225, -1.44, 1.82, .032);
  });
  wallScreen(st, back, 1, -14.45, 2.38, 1.74, lessonScreen(n), id, 'screen');
  st.face(back, 1, 0, 0, q => { daysAndRules(q, -12.42); q.tilt(-16.83, 2.5, .012, 0, 0, 0, () => q.art(ART.clock, .32, .32)); q.at(-16.24, 1.15, 0, 0, () => p.lightSwitch(q)); q.at(-12.62, .28, 0, 0, () => p.socket(q, 2)); q.at(-11.2, .28, 0, 0, () => p.socket(q, 1)); });
  /* right wall: small posters by the corner, letters strip, bags on hooks, air conditioner */
  st.face(right, -1, 0, 0, q => {
    [[-14.95, 1.95], [-14.62, 1.98], [-14.98, 1.5], [-14.6, 1.52], [-14.94, 1.06], [-14.6, 1.05]].forEach(([z, yy], i) => q.tilt(z, yy, .007, 0, 0, [.04, -.03, 0, .02, -.03, .03][i], () => q.art(ART.posters[(i + f * 4) % 10], .27, .37)));
    q.at(-13.1, 2.42, 0, 0, () => p.ac(q)); q.art(ART.frieze, 3.7, .238, -10.5, 2.42, .008); q.at(-10.45, 0, 0, 0, () => p.hookRail(q, 11)); q.box('oak', '#ffffff', 3.4, .035, .26, -10.45, .3, .13, .008); for (const x of [-1.6, 0, 1.6]) q.box('oak', '#ffffff', .035, .3, .24, -10.45 + x, 0, .12, .006);
    for (let i = 0; i < 9; i++) for (const s of [-.045, .045]) q.box('satin', BRAND[(i * 5 + f) % 6], .065, .05, .17, -11.95 + i * .37 + s, .335, .13, .022);
    if (f) ART.paint.slice(0, 4).forEach((s, i) => q.art(s, .42, .315, -11.75 + i * .85, 1.75, .008)); else q.art(ART.numbers, 2.3, .37, -10.5, 1.92, .008);
  });
  st.face(left, 1, -11.4, 0, q => { q.at(0, 0, 0, 0, () => p.shelf(q, 2.6, .8, 2, { fill: 'mix' })); q.at(1.05, .8, .16, 0, () => p.plant(q, .42)); q.at(-1.02, .8, .16, 0, () => globe(q)); q.at(3.3, .28, 0, 0, () => p.socket(q, 1)); });
  cornerBlinds(st, id, left, 1, W.class[f], BAYS.class);
  k.at(0, y, 0, 0, () => {
    hang(-13.95, 0, -13.3, 0, 6.9, [-1.9, 1.9]); hang(-13.95, 0, -10.2, 0, 6.9, [-1.9, 1.9]);
    k.at(-11.75, 0, -14.05, f ? .1 : -.06, () => p.teacherDesk(k)); k.at(-11.8, 0, -14.8, .15, () => p.meshChair(k));
    if (!f) {
      const c = ['#c93240', '#1f8a6d', '#2f6fd0', '#f2b632'];
      [[-15.55, -12.55], [-13.05, -12.35], [-15.55, -10.05], [-13.05, -9.95]].forEach(([x, z], i) => k.at(x, 0, z, 0, () => {
        p.table(k, 1.25, .72, .53, c[i], { top: '#f8f6ef', legs: '#c3c8ce' }); for (const s of [-1, 1]) for (const q of [-.3, .3]) k.at(q + rr(-.02, .02), 0, s * (.56 + rr(0, .05)), (s > 0 ? P : 0) + rr(-.12, .12), () => p.childChair(k, c[(i + (q > 0 ? 1 : 0)) % 4]));
        tableTop(k, .542, i);
      }));
    } else {
      [[-15.6, -12.5, '#1f8a6d'], [-13.2, -11.8, '#f2b632'], [-15.75, -9.85, '#c93240']].forEach(([x, z, c], i) => k.at(+x, 0, +z, i * .5, () => {
        k.blob(1.15, 1.15, 0, 0, .45); k.lathe('satin', c as string, [[0, .5], [.6, .5], [.612, .515], [.6, .53], [0, .53]], 0, 0, 0, 40); k.lathe('satin', '#f8f6ef', [[0, .5315], [.572, .5315], [.575, .53]], 0, 0, 0, 40); for (let q = 0; q < 4; q++) { const a = q * P / 2 + .78; k.post('metal', p.STEEL, Math.cos(a) * .46, 0, Math.sin(a) * .46, .5, .018, .018, 8); }
        for (let q = 0; q < 5; q++) { const a = q / 5 * P * 2; k.at(Math.sin(a) * .82, 0, Math.cos(a) * .82, a + P, () => p.childChair(k, BRAND[(q + i) % 6])); } tableTop(k, .533, i + 4);
      }));
      k.at(-12.1, 0, -9.55, 0, () => { p.rug(k, 2.1, 2.1, ['#24406e', '#f4eedd', '#c93240', '#f2b632'], true); p.teddy(k, .5, .02, -.55, 1.15); for (const [x, z, c] of [[-.65, -.35, '#1f8a6d'], [.62, .35, '#e77aa0'], [-.4, .6, '#f2b632']]) cushion(k, +x, +z, c as string); p.book(k, .2, .26, '#c93240', 0, .022, .1); p.book(k, .2, .26, '#2f6fd0', .18, .022, .3); });
      k.at(-16.7, 0, -14.1, .7, () => easel(k));
    }
  });
}
function cushion(k: Kit, x: number, z: number, c: string) { k.blob(.5, .5, x, z, .4); k.ball('matte', c, x, .12, z, .27, .42, 16); }
function globe(k: Kit) { k.lathe('oak', '#e9c08c', [[0, 0], [.09, 0], [.085, .02], [.012, .03], [.012, .08], [0, .08]]); k.ball('gloss', '#3f8fc4', 0, .22, 0, .12, 1, 16); for (const [x, y, z] of [[.06, .26, .08], [-.06, .2, .085], [.02, .15, .09], [-.03, .3, .07]]) k.ball('satin', '#64b36a', x, y, z, .04, .8, 8); k.add('metal', new THREE.TorusGeometry(.135, .005, 5, 24, P * 1.1).rotateZ(-1.2).translate(0, .22, 0), '#d9a441'); }
function easel(k: Kit) { k.blob(.6, .5); for (const s of [-1, 1]) { k.cyl('oak', '#fff', V(s * .3, 0, .22), V(s * .24, 1.15, 0), .015, .015, 6); k.cyl('oak', '#fff', V(s * .3, 0, -.22), V(s * .24, 1.15, 0), .015, .015, 6); } k.tilt(0, .48, .12, -.19, 0, 0, () => { k.box('satin', '#fff', .56, .56, .015, 0, 0, 0, .005); k.art(ART.paint[4], .48, .36, 0, .29, .01); k.box('satin', '#2f6fd0', .56, .05, .07, 0, -.05, .03, .01); BRAND.slice(0, 4).forEach((c, i) => k.post('satin', c, -.18 + i * .12, -.02, .035, .07, .022, .022, 8)); }); }
function tableTop(k: Kit, y: number, i: number) { // what a morning leaves on a child-height table
  p.pencils(k, .02, y, .02); const w = .3;
  for (const [x, z, a] of [[-w, .2, .1], [w, .19, -.12], [-w, -.2, .05], [w, -.18, .16]]) { const what = (i + (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)) % 4; k.at(x, y, z, a, () => { if (what < 2) { k.tilt(0, .002, 0, -P / 2, 0, 0, () => k.art(ART.paint[(i + what) % 6], .24, .18)); k.cyl('satin', pick(BRAND), V(.1, .006, .06), V(.17, .006, -.03), .004, .004, 5); } else if (what === 2) { p.book(k, .17, .23, pick(BRAND)); } else for (let q = 0; q < 5; q++) k.box('satin', BRAND[(q + i) % 6], .045, .045, .045, q < 3 ? -.06 + q * .055 : -.03 + (q - 3) * .055, q < 3 ? 0 : .045, 0, .005); }); }
}

function bathroom(st: Stage, W: Walls, f: F) {
  const hang = hanger(st, f);
  const id = f ? 'bath1' : 'bath0', y = f * FH, k = st.core[f], back = W.corr.bath[f], left = W.pL1[f], right = W.pL2[f], tint = f ? '#9fd0c0' : '#9cc4dc', deep = f ? '#1f8a6d' : '#2f77b0';
  st.door('door', back, DOORS.bath, id, '#d8b98f', ART.sign.bath);
  /* wall tiles up to child height */
  const tiles = (w: CutWall, side: 1 | -1, a: number, b: number) => st.face(w, side, (a + b) / 2, 0, q => { q.slab('tile', '#f4fbff', Math.abs(b - a), 1.3, .012, 0, .09, .006); q.box('gloss', deep, Math.abs(b - a), .07, .018, 0, 1.39, .009, .004); q.box('gloss', tint, Math.abs(b - a), .04, .016, 0, 1.33, .008, .003); });
  tiles(left, 1, BACK, -8.2); tiles(right, -1, BACK, -8.2); tiles(back, 1, X.l1 + .08, DOORS.bath - .06); tiles(back, 1, DOORS.bath + .96, X.l2 - .08);
  st.face(back, 1, 0, 0, q => { q.art(ART.wash[0], .42, .42, -8.2, 1.9, .008); q.art(ART.wash[1], .42, .42, -7.62, 1.9, .008); q.at(-7.22, 1.6, 0, 0, () => p.lightSwitch(q)); });
  k.at(0, y, 0, 0, () => {
    /* closed cubicles with lids, so nothing inside is ever shown */
    for (let i = 0; i < 4; i++) { const z = -14.95 + i * 1.12; k.at(-10.3, 0, z, P / 2, () => { k.box('satin', '#f1f3f2', 1.1, 1.78, 1.3, 0, .1, .66, .01); k.box('matte', '#8d959b', 1.02, .1, 1.24, 0, 0, .64, .004); k.box('satin', BRAND[[1, 0, 4, 2][i]], .72, 1.6, .03, 0, .18, 1.325, .012); k.box('metal', p.STEEL, .05, .05, .02, .27, .92, 1.35, .008); k.ball('metal', p.STEEL, .27, .945, 1.37, .018, 1, 8); k.box('satin', '#2f9e63', .035, .02, .012, .27, 1.01, 1.345, .004); for (const q of [.4, 1.4]) k.box('metal', p.STEEL, .03, .1, .02, -.37, q, 1.34, .004); k.add('gloss', new THREE.CircleGeometry(.09, 20).translate(0, 1.45, 1.342), '#ffffff'); k.blob(1.1, .2, 0, 1.36, .5); }); }
    /* child-height wash counter */
    k.at(-5.68, 0, -11.65, -P / 2, () => {
      k.blob(4.2, .5, 0, .26, .5); k.box('satin', deep, 4.2, .42, .4, 0, .06, .22, .01); for (let i = 0; i < 6; i++) k.box('satin', i % 2 ? '#ffffff' : '#f3f7f8', .66, .34, .012, -1.75 + i * .7, .1, .425, .006); k.box('gloss', '#fbfbf9', 4.24, .05, .52, 0, .5, .26, .018);
      for (let i = 0; i < 5; i++) { const x = -1.64 + i * .82; k.add('gloss', new THREE.CylinderGeometry(.165, .165, .03, 28).scale(1, 1, .8).translate(x, .565, .29), '#ffffff'); k.add('satin', new THREE.CylinderGeometry(.14, .14, .004, 28).scale(1, 1, .78).translate(x, .5822, .29), '#cfd9dd'); k.add('metal', new THREE.CylinderGeometry(.018, .018, .004, 10).translate(x, .5855, .29), '#8d959b');
        k.tube('metal', '#d6dade', [[x, .55, .07], [x, .69, .07], [x, .73, .1], [x, .72, .19], [x, .69, .2]], .011, 14, 7); k.ball('metal', i % 2 ? '#d85a5a' : '#5a92d8', x + .05, .57, .08, .018, .8, 8);
        k.box('satin', BRAND[(i + 1) % 6], .56, .72, .014, x, .86, .008, .03); k.box('mirror', '#ffffff', .5, .66, .006, x, .89, .017, .003); if (i % 2 === 0) { k.box('satin', '#ffffff', .1, .19, .09, x + .41, .98, .05, .02); k.box('satin', '#67b7e0', .05, .06, .01, x + .41, 1.05, .1, .004); } }
      k.box('satin', '#ffffff', .28, .36, .13, 1.98, 1.42, .07, .02); k.bit('matte', '#f4f4f0', .2, .05, .01, 1.98, 1.4, .11);
      k.box('lamp', '#ffffff', 3.4, .035, .05, 0, 1.78, .06, .01); k.box('satin', '#eceeed', 3.44, .05, .06, 0, 1.81, .05, .01);
    });
    for (const [x, z, c] of [[-6.45, -12.5, '#f2b632'], [-6.45, -10.9, '#e77aa0']]) k.at(+x, 0, +z, P / 2 + .1, () => { k.blob(.4, .28, 0, 0, .5); k.box('satin', c as string, .4, .16, .28, 0, 0, 0, .03); k.box('matte', '#30363e', .32, .006, .2, 0, .16, 0, .002); });
    k.at(-6.1, 0, -8.7, 0, () => { k.blob(.3, .3); k.lathe('satin', '#dfe4e6', [[0, 0], [.13, 0], [.155, .42], [.16, .44], [.12, .47], [0, .48]], 0, 0, 0, 20); }); k.at(-9.6, 0, -8.8, .4, () => p.plant(k, .95, { pot: deep })); k.box('cloth', deep, 1.0, .014, .6, -7.0, 0, -14.6, .004); k.box('cloth', tint, .55, .014, 3.6, -6.75, 0, -11.65, .004);
    hang(-8, 0, -12.2, 0, 4.6, [-1, 1]);
    k.at(-10.29, 0, -9.2, P / 2, () => { k.box('oak', '#ffffff', 1.4, .08, .02, 0, 1.05, .01, .005); ['#f2b632', '#e77aa0', '#2f6fd0', '#1f8a6d'].forEach((c, i) => { k.ball('metal', p.STEEL, -.5 + i * .33, 1.08, .045, .016, 1, 7); k.box('cloth', c, .2, .42, .03, -.5 + i * .33, .64, .035, .012); }); });
  });
}

function lobby(st: Stage, W: Walls, logo: HTMLImageElement) {
  const k = st.core[0], left = W.pL2[0], right = W.pR0[0];
  /* navy backdrop with oak slats, the name in colour and a welcome screen */
  k.at(-1.55, 0, -14.1, 0, () => { k.blob(5, .3, 0, 0, .5); k.box('satin', '#0f2850', 5, 2.42, .12, 0, 0, 0, .012); k.box('oak', '#ffffff', 5.06, .05, .16, 0, 2.42, 0, .01); for (let i = 0; i < 15; i++) k.box('oak', '#f3dcbc', .045, 2.3, .03, -2.44 + i * .085, .06, .07, .006); k.box('metal', '#d9a441', 3.6, .012, .012, .68, .98, .066, .003);
    k.at(-.22, 1.42, .062, 0, () => rootsLetters(.4, .05, (key, c, g) => k.add(key === 'trunk' ? 'matte' : 'satin', g, c))); });
  const scr = wallScreenFree(st, k, 1.68, 1.62, -14.035, 1.2, welcomeScreen(logo)); void scr;
  /* reception desk: white top, oak slats, and a low step at a child's height */
  k.at(-1.7, 0, -12.55, 0, () => {
    k.blob(3.2, .9, 0, 0, .6); k.box('satin', '#fbfaf5', 2.3, .05, .5, -.4, 1.05, .2, .012); k.box('oak', '#ffffff', 2.24, 1.05, .06, -.4, 0, .38, .006); for (let i = 0; i < 27; i++) k.box('oak', i % 9 === 4 ? '#c98f52' : '#f6e3c8', .05, .92, .03, -1.48 + i * .083, .08, .42, .008); k.box('oak', '#ffffff', 2.3, .035, .75, -.4, .73, -.12, .008); for (const x of [-1.52, .72]) k.box('oak', '#ffffff', .05, 1.05, .8, x, 0, 0, .008);
    k.box('satin', '#0f2850', .95, .6, .62, 1.24, 0, .08, .02); k.box('satin', '#fbfaf5', 1.0, .05, .7, 1.24, .6, .08, .016); k.box('lamp', '#ffffff', 2.2, .012, .02, -.4, 1.035, .44, .003); k.box('metal', '#d9a441', .92, .014, .01, 1.24, .07, .395, .003);
    k.at(-.7, .765, -.1, P + .15, () => { p.monitor(k, .52); }); p.keyboard(k, .36, -.7, .765, -.36); p.mouse(k, -.42, .765, -.36); k.at(.32, 1.1, .2, -.2, () => { k.box('satin', '#23272e', .2, .05, .18, 0, 0, 0, .015); k.box('satin', '#17191d', .05, .04, .19, -.06, .055, 0, .015); k.bit('gloss', '#3c4a5c', .07, .004, .05, .045, .05, -.03); });
    k.at(-1.25, 1.1, .2, 0, () => p.plant(k, .42, { pot: '#c8963e', n: 14 })); k.lathe('metal', '#d9a441', [[0, 0], [.05, 0], [.052, .012], [.045, .03], [.02, .05], [0, .052]], .62, 1.1, .3, 16); p.pencils(k, -.1, 1.1, .26); k.at(1.2, .65, .1, .2, () => { p.teddy(k, -.2, 0, 0, .75, '#d9b382'); p.book(k, .2, .26, '#1f8a6d', .18, 0, .1); p.book(k, .2, .26, '#f2b632', .18, .021, .1); });
  }); k.at(-2.3, 0, -13.35, .1, () => p.execChair(k));
  /* waiting corner */
  k.at(-3.75, 0, -10.05, 0, () => { p.rug(k, 3.1, 3.1, ['#d8c7a4', '#f3ecdc', '#c8963e', '#f3ecdc'], true); });
  k.at(-5.05, 0, -10.1, P / 2, () => { p.sofa(k, 2.2, '#1f6b58'); k.box('matte', '#f2b632', .36, .36, .13, -.6, .47, -.05, .06); k.box('matte', '#f4eedd', .34, .34, .13, .62, .47, -.05, .06); }); k.at(-3.7, 0, -11.75, 0, () => p.sofa(k, 1.5, '#274a7d')); for (const [x, z, a, c] of [[-2.55, -9.2, -2.2, '#c93240'], [-3.6, -8.75, P, '#f2b632']]) k.at(+x, 0, +z, +a, () => { k.blob(.42, .42); k.box('matte', c as string, .44, .3, .44, 0, .02, 0, .08); });
  k.at(-3.7, 0, -10.1, 0, () => { k.blob(.8, .8); k.lathe('oak', '#ffffff', [[0, .36], [.44, .36], [.455, .38], [.44, .4], [0, .4]], 0, 0, 0, 36); for (let i = 0; i < 3; i++) { const a = i * 2.09; k.cyl('oak', '#ffffff', V(Math.cos(a) * .22, .37, Math.sin(a) * .22), V(Math.cos(a) * .34, 0, Math.sin(a) * .34), .02, .015, 8); } p.book(k, .2, .27, '#0f2850', -.15, .4, .05); p.book(k, .2, .27, '#c93240', -.12, .421, .06); beadMaze(k, .16, .4, -.05); });
  k.at(-5.15, 0, -8.55, 0, () => p.plant(k, 1.75, { trunk: true, pot: '#e9e4d8', n: 70 })); k.at(-5.2, 0, -11.75, 0, () => { k.blob(.3, .3); k.lathe('metal', '#d9a441', [[0, 0], [.14, 0], [.13, .02], [.012, .03], [.012, 1.45], [0, 1.45]], 0, 0, 0, 18); k.lathe('lamp', '#ffe9c8', [[.1, 1.72], [.19, 1.42]], 0, 0, 0, 24); k.lathe('cloth', '#f6ead2', [[.105, 1.73], [.196, 1.42]], 0, 0, 0, 24); });
  st.face(left, 1, 0, 0, q => { q.art(ART.notice, 1.7, 1.05, 10.1, 1.75, .012); q.at(13.3, 0, 0, 0, () => p.shelf(q, 1.9, 1.3, 3, { fill: 'mix' })); q.at(13.7, 1.3, .16, 0, () => p.plant(q, .42)); q.at(12.95, 1.3, .16, 0, () => globe(q)); q.tilt(13.3, 2.25, .014, 0, 0, 0, () => q.art(ART.clock, .42, .42)); q.at(12, .28, 0, 0, () => p.socket(q, 2)); });
  st.face(right, -1, 0, 0, q => { ART.paint.forEach((s, i) => { const x = -9.4 - (i % 3) * .72, yy = i < 3 ? 1.75 : 1.2; q.box('oak', '#ffffff', .6, .46, .022, x, yy - .23, .011, .006); q.art(s, .53, .39, x, yy, .024); }); });
  /* reading nook under the stairs */
  k.at(4.1, 0, -13.55, 0, () => { k.box('cloth', '#c93240', 1.45, .05, 1.5, 0, 0, 0, .02); cushion(k, -.4, .35, '#f2b632'); cushion(k, .35, -.2, '#2f6fd0'); p.teddy(k, .1, .05, .45, .9); p.book(k, .2, .26, '#1f8a6d', -.1, .05, .1); }); k.at(2.7, 0, -8.9, 0, () => p.plant(k, 1.1, { pot: '#0f2850', n: 30 }));
  k.at(2.45, 0, -13.6, -.0, () => { k.blob(.4, .4); k.lathe('metal', '#8d949c', [[.13, 0], [.14, .5], [.13, .5], [.12, .01]], 0, 0, 0, 20); [['#c93240', .1], ['#2f6fd0', -.12]].forEach(([c, a], i) => k.cyl('matte', c as string, V(i * .05 - .03, .05, 0), V(i * .05 - .03 + +a, .82, .03), .03, .012, 8)); });
}
function wallScreenFree(st: Stage, k: Kit, dx: number, y: number, z: number, w: number, tex: THREE.Texture) {
  const x = -1.55 + dx, h = w * .5625; k.box('satin', '#14161a', w + .05, h + .05, .04, x, y - h / 2 - .025, z + .02, .012);
  const m = st.screen(st.floors[0], tex, w, h, { x, y, z, ry: 0 }, .0415, 'reception', 'screen'); st.toggle('reception.screen', true, v => { m.emissiveIntensity = v; }, 5); return m;
}
function beadMaze(k: Kit, x: number, y: number, z: number) { k.box('oak', '#ffffff', .28, .025, .18, x, y, z, .006); ['#c93240', '#2f6fd0', '#1f8a6d'].forEach((c, i) => { const q = [[x - .11, y + .02, z - .05 + i * .05], [x - .07, y + .16 + i * .03, z], [x, y + .08 + i * .05, z + .03], [x + .06, y + .2 - i * .03, z - .02], [x + .11, y + .02, z - .05 + i * .05]]; k.tube('satin', c, q, .004, 20, 5); q.slice(1, 4).forEach((b, j) => k.ball('satin', BRAND[(i + j) % 6], b[0], b[1], b[2], .018, 1, 8)); }); }

function foyer(st: Stage, W: Walls) {
  const hang = hanger(st, 0);
  const k = st.core[0], left = W.pR0[0], right = W.pR1[0], back = W.corr.r1[0], front = W.r1[0];
  st.door('inner', back, DOORS.r1, 'foyer', '#d8b98f', ART.sign.foyer, -1, true);
  { // wide glass door to the yard
    const x = 9.2; front.kit.at(x, 0, -8.07, 0, () => { const q = front.kit; for (const s of [-1, 1]) q.box('satin', p.DARK, .08, 2.94, .15, s * .94, 0, 0, .008); q.box('satin', p.DARK, 1.8, .08, .15, 0, 2.86, 0, .008); q.box('satin', p.DARK, 1.8, .06, .1, 0, 2.2, 0, .008); q.box('glass', '#ffffff', 1.8, .6, .012, 0, 2.26, 0, .002); q.box('satin', '#9aa0a4', 1.8, .015, .2, 0, 0, 0, .004); });
    const leaves = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(x + s * .9, 0, -8.07); front.inner.add(g); const d = new Kit(g); d.at(-s * .45, 0, 0, 0, () => { for (const q of [-.405, .405]) d.box('satin', p.DARK, .08, 2.17, .05, q, .02, 0, .008); for (const [y, h] of [[.02, .3], [2.09, .1]]) d.box('satin', p.DARK, .74, h, .05, 0, y, 0, .008); d.box('glass', '#ffffff', .74, 1.78, .01, 0, .32, 0, .002); for (const q of [-1, 1]) d.box('metal', '#d9a441', .025, .34, .03, -s * .37, .9, q * .045, .008); }); d.flush(); st.hot.push({ obj: g, room: 'foyer', ctl: 'door' }); return { g, s }; });
    st.toggle('foyer.door', false, v => leaves.forEach(l => { l.g.rotation.y = l.s * v * 1.75; }), 2.6, true);
  }
  st.face(left, 1, 0, 0, q => { q.at(11.6, .1, 0, 0, () => p.hookRail(q, 12)); q.art(ART.map, 1.6, .99, 14.1, 1.85, .012); [2, 6, 1, 9].forEach((n, i) => q.art(ART.posters[n], .34, .465, 12.75 - i * .75, 1.75, .008)); });
  st.face(right, -1, 0, 0, q => { // welly and helmet cubbies with a bench
    q.at(-11.4, 0, 0, 0, () => { q.blob(3.6, .4, 0, .2, .5); for (let i = 0; i <= 8; i++) q.box('oak', '#ffffff', .025, 1.3, .36, -1.8 + i * .45, 0, .18, .004); for (const yy of [0, .3, .62, .96, 1.28]) q.box('oak', '#ffffff', 3.62, .025, .36, 0, yy, .18, .004); q.box('oak', '#f0dcc0', 3.62, 1.3, .012, 0, 0, .006, .003);
      for (let i = 0; i < 8; i++) { const x = -1.575 + i * .45; for (const s of [-.07, .07]) { q.box('satin', BRAND[i % 6], .085, .06, .2, x + s, .03, .2, .025); q.post('satin', BRAND[i % 6], x + s, .06, .14, .16, .04, .045, 10); } if (i % 3 !== 1) { q.add('gloss', new THREE.SphereGeometry(.13, 16, 8, 0, 7, 0, 1.6).scale(1, .95, 1.2).translate(x, .99, .2), BRAND[(i + 2) % 6]); } else q.box('matte', BRAND[(i + 3) % 6], .3, .12, .24, x, .99, .19, .05); if (i % 2) q.box('cloth', BRAND[(i + 4) % 6], .3, .2, .26, x, .65, .18, .04); else for (let j = 0; j < 3; j++) q.ball('satin', BRAND[(i + j) % 6], x - .1 + j * .1, .7, .2, .05, 1, 8); } }); });
  st.face(back, 1, 0, 0, q => { q.at(10.2, 0, 0, 0, () => p.shelf(q, 3, 1.05, 2, { fill: 'bins', d: .38 })); q.art(ART.notice, 1.6, .99, 10.2, 1.75, .012); q.at(7.2, 1.15, 0, 0, () => p.lightSwitch(q)); q.box('satin', '#ffffff', .34, .4, .1, 8, 1.4, .05, .02); q.bit('satin', '#1f8a6d', .16, .045, .003, 8, 1.58, .101); q.bit('satin', '#1f8a6d', .045, .16, .003, 8, 1.522, .1015); });
  k.box('turf', '#ffffff', 1.9, .022, 6.2, 9.2, 0, -11.35, .004); hang(9.2, 0, -12, 0, 6.9, [-1.9, 1.9]); hang(9.2, 0, -9.6, 0, 6.9, [-1.9, 1.9]);
  for (const [x, s] of [[6.75, -1], [11.65, 1]]) k.at(x, 0, -8.62, P, () => { k.blob(1.5, .5); k.box('oak', '#ffffff', 1.5, .04, .52, 0, .56, 0, .008); for (const a of [-.68, .68]) for (const b of [-.2, .2]) k.box('oak', '#ffffff', .05, .56, .05, a, 0, b, .008); k.box('oak', '#ffffff', 1.4, .03, .44, 0, .16, 0, .006); for (let i = 0; i < 4; i++) k.at(-.52 + i * .35, .6, 0, 0, () => p.plant(k, .34, { pot: ['#c46a3f', '#f2b632', '#2f77b0', '#c46a3f'][i], n: 10, r: .08 })); if (s < 0) { k.lathe('satin', '#1f8a6d', [[0, 0], [.09, 0], [.1, .16], [.06, .2], [0, .2]], -.3, .19, 0, 14); k.tube('satin', '#1f8a6d', [[-.22, .25, 0], [-.12, .34, 0], [-.06, .4, 0]], .012, 8, 6); } else for (let i = 0; i < 3; i++) k.lathe('satin', '#c46a3f', [[0, 0], [.07, 0], [.095, .14], [.08, .14], [.06, .02]], -.3 + i * .26, .19, 0, 12); });
  k.at(7.0, 0, -13.2, .5, () => trike(k, '#c93240')); k.at(7.55, 0, -14.1, .7, () => trike(k, '#2f6fd0')); k.at(11.4, 0, -13.9, 0, () => { k.blob(.7, .7); k.lathe('mesh', '#d9a441', [[.26, 0], [.34, .5]], 0, 0, 0, 20); for (let i = 0; i < 14; i++) k.ball('satin', BRAND[i % 6], rr(-.18, .18), .12 + (i / 14) * .42, rr(-.18, .18), .1, 1, 12); k.add('metal', new THREE.TorusGeometry(.34, .012, 6, 24).rotateX(P / 2).translate(0, .5, 0), '#d9a441'); });
}
function trike(k: Kit, c: string) { k.blob(.5, .75); const wheel = (x: number, z: number, r: number) => { k.add('matte', new THREE.TorusGeometry(r - .02, .024, 7, 20).rotateY(P / 2).translate(x, r, z), '#1d2025'); k.add('satin', new THREE.CylinderGeometry(r * .7, r * .7, .02, 16).rotateZ(P / 2).translate(x, r, z), '#f2b632'); }; wheel(0, .3, .16); wheel(-.2, -.28, .11); wheel(.2, -.28, .11); k.tube('satin', c, [[0, .5, .2], [0, .3, .16], [0, .2, -.05], [0, .16, -.28]], .02, 16, 8); k.cyl('satin', c, V(-.2, .11, -.28), V(.2, .11, -.28), .014, .014, 6); k.cyl('satin', c, V(0, .16, .3), V(0, .56, .2), .018, .018, 8); k.cyl('metal', p.STEEL, V(-.17, .57, .17), V(.17, .57, .17), .012, .012, 8); for (const s of [-1, 1]) k.cyl('matte', '#1d2025', V(s * .12, .57, .17), V(s * .19, .57, .17), .018, .018, 8); k.box('matte', '#1d2025', .2, .05, .24, 0, .29, -.14, .022); for (const s of [-1, 1]) k.box('matte', '#1d2025', .08, .02, .06, s * .08, .15 + s * .04, .3, .006); }

const SEE = -1.02; // the monitor stands sideways on the desk, as in the photo
function office(st: Stage, W: Walls) {
  const hang = hanger(st, 0);
  const k = st.core[0], back = W.corr.r2[0], left = W.pR1[0], end = W.endR[0];
  st.door('door', back, DOORS.r2, 'office', '#d8b98f', ART.sign.office); cornerBlinds(st, 'office', end, -1, W.r2[0], BAYS.r2);
  k.at(15.35, 0, -12.15, 0, () => { // L-shaped desk: oak top and end, blue-grey embossed panels
    k.blob(2.3, .9, 0, 0, .55); k.box('oak', '#ffffff', 2.3, .06, .85, 0, .72, 0, .008); k.box('oak', '#ffffff', .06, .72, .82, -1.11, 0, 0, .008); for (let i = 0; i < 3; i++) k.box('panel', p.BLUEGREY, .555, .62, .025, -.78 + i * .565, .08, .3, .006); k.box('satin', '#4b6b85', 1.75, .08, .02, -.22, 0, .29, .004);
    k.box('satin', p.BLUEGREY, .52, .58, .62, .86, .02, .06, .012); k.box('oak', '#ffffff', .56, .035, .68, .86, .6, .06, .008); k.post('oak', '#ffffff', .98, .635, .1, .09, .03, .03, 8);
    k.at(.9, 0, -.95, 0, () => { k.blob(.5, 1.1); k.box('oak', '#ffffff', .5, .045, 1.15, 0, .62, 0, .008); k.box('satin', p.BLUEGREY, .46, .6, .5, 0, .02, -.3, .01); for (let i = 0; i < 3; i++) { k.box('satin', '#6b8ca6', .012, .17, .46, -.234, .05 + i * .19, -.3, .004); k.box('metal', p.STEEL, .014, .014, .12, -.246, .13 + i * .19, -.3, .003); } k.box('satin', p.BLUEGREY, .03, .6, .5, .2, .02, .28, .006); k.at(.02, .665, -.32, -P / 2, () => { k.box('satin', '#1a1c20', .42, .24, .3, 0, 0, 0, .01); k.box('satin', '#bfe0ea', .36, .012, .28, .02, .24, 0, .003); }); k.at(-.02, .665, .25, -.3, () => { for (let i = 0; i < 3; i++) k.box('satin', '#2a2e34', .26, .008, .2, 0, i * .055, 0, .002); k.bit('matte', '#ffffff', .22, .02, .17, 0, .01, 0); k.bit('matte', '#ffffff', .22, .02, .17, .005, .065, 0); }); });
    const y = .78; k.at(.62, y, -.14, SEE, () => { p.monitor(k, .5); }); p.keyboard(k, .36, .0, y, -.24); p.mouse(k, .3, y, -.27); k.bit('matte', '#ffffff', .21, .003, .29, -.42, y, -.12); k.bit('matte', '#fdfdfb', .21, .003, .29, -.38, y + .004, -.09); k.cyl('satin', '#2f6fd0', V(-.5, y + .012, -.1), V(-.38, y + .012, -.02), .004, .004, 5);
    k.box('satin', '#c02c36', .075, .1, .05, -.8, y + .05, .12, .012); k.box('satin', '#17191d', .08, .06, .055, -.8, y, .12, .008); k.at(-.42, y, .2, .05, () => { k.box('oak', '#a9713c', .5, .025, .13, 0, 0, 0, .01); k.tilt(0, .02, .0, -.2, 0, 0, () => { k.box('oak', '#c98f52', .46, .15, .03, 0, 0, 0, .012); k.art(ART.plate, .44, .14, 0, .075, .0165); }); });
    p.pencils(k, 0, y, .2); k.box('satin', '#f1e070', .09, .03, .09, .17, y, .22, .003); k.box('satin', '#8fd07f', .09, .012, .09, .17, y + .03, .22, .003); k.box('metal', '#c9a45a', .26, .085, .15, .85, y - .005, .2, .012); k.ball('matte', '#ffffff', .85, y + .1, .2, .045, .8, 7); k.lathe('gloss', '#ffffff', [[0, 0], [.03, 0], [.038, .08], [.034, .08], [.028, .01]], -.15, y, -.25, 14);
    const at = V(15.35 + .62 + Math.sin(SEE) * .0167, y + .25, -12.15 - .14 + Math.cos(SEE) * .0167); const m = st.screen(st.floors[0], officeScreen(), .47, .27, { x: at.x, y: at.y, z: at.z, ry: SEE }, .001, 'office', 'pc'); st.toggle('office.pc', false, v => { m.emissiveIntensity = v; }, 6);
  });
  k.at(14.95, 0, -13.2, .12, () => p.execChair(k)); k.at(14.55, 0, -10.85, P + .25, () => p.meshChair(k)); k.at(15.95, 0, -10.75, P - .35, () => p.meshChair(k)); k.at(16.95, 0, -10.9, 0, () => p.plant(k, 1.95, { trunk: true, pot: '#e9e4d8', n: 95, tint: '#b9cfa0' }));
  st.face(back, 1, 0, 0, q => { q.at(16.35, 0, 0, 0, () => p.shelf(q, 1.9, 1.95, 5, { fill: 'files', d: .36 })); q.at(16.35, 2.45, 0, 0, () => p.ac(q)); q.box('satin', '#2a2d33', .86, .69, .03, 14.75, 1.25, .015, .01); q.art(ART.quote, .8, .63, 14.75, 1.595, .032); q.at(14.12, 1.15, 0, 0, () => p.lightSwitch(q)); q.at(14.7, .28, 0, 0, () => p.socket(q, 2)); });
  st.face(left, 1, 0, 0, q => { q.at(9.95, 0, .42, 0, () => { p.sofa(q, 1.7, '#3b4a63'); q.box('matte', '#c8963e', .34, .34, .12, -.45, .46, -.08, .05); }); q.box('oak', '#ffffff', 1.3, .7, .025, 9.95, 1.35, .0125, .008); q.art(ART.logo, 1.2, .46, 9.95, 1.7, .027); q.at(12.9, 0, 0, 0, () => p.shelf(q, 1.3, .85, 2, { fill: 'books' })); q.at(13.25, .85, .16, 0, () => p.plant(q, .4)); });
  k.at(14.35, 0, -9.7, 0, () => { p.rug(k, 1.7, 2.1, ['#5b7f9b', '#e9e2d2']); k.at(.1, 0, 0, 0, () => { k.blob(.6, .6); k.lathe('oak', '#ffffff', [[0, .36], [.3, .36], [.31, .38], [.3, .39], [0, .39]], 0, 0, 0, 30); k.post('metal', p.DARK, 0, .02, 0, .35, .02); k.lathe('metal', p.DARK, [[0, 0], [.18, 0], [.17, .018], [0, .025]]); p.book(k, .19, .25, '#1f8a6d', .02, .392, 0); }); }); hang(15.1, 0, -13.7, 0, 4.45, [-1.1, 1.1]); hang(15.1, 0, -10.6, 0, 4.45, [-1.1, 1.1]);
}

function lab(st: Stage, W: Walls) {
  const hang = hanger(st, 1);
  const k = st.core[1], y0 = FH, back = W.corr.r1[1], left = W.pR0[1], right = W.pR1[1];
  st.door('door', back, DOORS.r1, 'lab', '#d8b98f', ART.sign.lab); wallScreen(st, back, 1, 9.5, 1.78, 2.35, teacherScreen(), 'lab', 'screen');
  st.face(back, 1, 0, 0, q => { q.at(7.2, 1.15, 0, 0, () => p.lightSwitch(q)); q.at(8, .28, 0, 0, () => p.socket(q, 3)); q.art(ART.posters[4], .34, .465, 11.3, 1.95, .008); q.art(ART.posters[7], .34, .465, 11.75, 1.95, .008); q.art(ART.numbers, 2.2, .354, 9.5, 2.72, .008); });
  const m = own({ color: '#0b0d11', roughness: .18, emissive: '#ffffff', emissiveMap: labScreen(), emissiveIntensity: 0 }), faces: THREE.Matrix4[] = [];
  k.at(0, y0, 0, 0, () => {
    for (const [r, z] of [[0, -12.75], [1, -10.3]]) {
      k.blob(5.9, .62, 9.2, z, .5); k.box('oak', '#ffffff', 5.9, .032, .62, 9.2, .54, z, .008); k.box('satin', '#e6ebee', 5.8, .3, .02, 9.2, .22, z - .27, .005); k.box('satin', p.DARK, 5.6, .05, .08, 9.2, .46, z - .22, .008); for (let i = 0; i <= 5; i++) k.box('satin', '#f1f3f3', .035, .54, .56, 6.28 + i * 1.168, 0, z, .008);
      for (let i = 0; i < 5; i++) { const x = 6.865 + i * 1.168, c = BRAND[(i + r * 2) % 6]; k.at(x, .572, z - .12, 0, () => { const s = p.monitor(k, .47); faces.push(new THREE.Matrix4().makeTranslation(x, y0 + .572 + s.y, z - .12 + s.z)); });
        p.keyboard(k, .33, x - .04, .572, z + .15); p.mouse(k, x + .24, .572, z + .15); k.at(x, 0, z + .62, P + rr(-.15, .15), () => p.childChair(k, c)); k.box('satin', c, .5, .003, .24, x - .04, .5715, z + .15, .001);
        k.at(x + .42, .572, z - .1, rr(-.4, .4), () => { k.add('satin', new THREE.TorusGeometry(.075, .009, 6, 16, P).translate(0, .06, 0), c); for (const q of [-1, 1]) k.add('matte', new THREE.CylinderGeometry(.032, .032, .025, 12).rotateZ(P / 2).translate(q * .075, .05, 0), '#23272e'); });
        k.box('satin', '#1d2024', .13, .3, .3, x + .42, .16, z - .05, .012); k.bit('gloss', '#4fc07a', .01, .01, .002, x + .42, .42, z + .1015); }
    }
    k.at(11.85, 0, -14.45, -.35, () => { k.blob(1.1, .6); k.box('oak', '#ffffff', 1.1, .035, .6, 0, .72, 0, .008); for (const x of [-.5, .5]) k.box('satin', p.DARK, .04, .72, .54, x, 0, 0, .008); k.box('satin', '#e6ebee', .96, .4, .02, 0, .3, .24, .005); k.at(-.1, .755, .05, P, () => p.monitor(k, .5)); p.keyboard(k, .36, -.05, .755, -.18); k.lathe('gloss', '#c93240', [[0, 0], [.034, 0], [.04, .09], [.036, .09], [.03, .01]], .36, .755, .1, 12); }); k.at(11.95, 0, -15.0, -.2, () => p.meshChair(k));
    hang(9.2, 0, -13.6, 0, 6.9, [-1.9, 1.9]); hang(9.2, 0, -10.9, 0, 6.9, [-1.9, 1.9]); k.at(12.25, 0, -8.75, 0, () => p.plant(k, 1.2, { pot: '#2f6fd0', n: 34 })); k.at(6.1, 0, -8.75, 0, () => p.plant(k, .9, { pot: '#f2b632' }));
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.44, .252), m, faces.length); faces.forEach((q, i) => mesh.setMatrixAt(i, q)); st.floors[1].add(mesh); st.hot.push({ obj: mesh, room: 'lab', ctl: 'pcs' }); st.toggle('lab.pcs', false, v => { m.emissiveIntensity = v * 1.05; }, 4);
  st.face(left, 1, 0, 0, q => { [3, 5, 8, 0].forEach((n, i) => q.art(ART.posters[n], .4, .547, 13.6 - i * .72, 1.75, .008)); q.at(10, 0, 0, 0, () => p.shelf(q, 1.7, .85, 2, { fill: 'bins' })); q.at(10.4, .85, .16, 0, () => p.plant(q, .4)); });
  st.face(right, -1, 0, 0, q => { q.at(-11.7, 2.4, 0, 0, () => p.ac(q)); q.art(ART.map, 1.7, 1.05, -10.2, 1.6, .012); });
  st.blinds('lab', [{ wall: W.r1[1], side: -1, at: BAYS.r1, w: 1.98 }]);
}

function staff(st: Stage, W: Walls) {
  const hang = hanger(st, 1);
  const k = st.core[1], back = W.corr.r2[1], left = W.pR1[1], end = W.endR[1];
  st.door('door', back, DOORS.r2, 'staff', '#d8b98f', ART.sign.staff); cornerBlinds(st, 'staff', end, -1, W.r2[1], BAYS.r2);
  st.face(back, 1, 0, 0, q => { q.at(15.85, 0, 0, 0, () => { q.blob(2.7, .45, 0, .22, .5); q.box('matte', '#3a4048', 2.7, .08, .4, 0, 0, .21, .004); for (let i = 0; i < 7; i++) { const x = -1.157 + i * .3857; q.box('satin', i % 3 === 1 ? '#4a7392' : '#dfe5e8', .38, 1.75, .44, x, .08, .22, .008); q.box('satin', i % 3 === 1 ? '#5b86a6' : '#eef2f3', .35, 1.7, .012, x, .105, .446, .006); for (let j = 0; j < 4; j++) { q.bit('matte', '#59646e', .16, .008, .003, x, 1.55 + j * .035, .4525); if (j < 3) q.bit('matte', '#59646e', .16, .008, .003, x, .25 + j * .035, .4525); } q.box('metal', p.STEEL, .025, .09, .02, x + .12, .95, .458, .005); q.bit('satin', '#ffffff', .09, .04, .003, x, 1.42, .4525); } q.box('satin', '#c98f52', .4, .24, .3, -.8, 1.83, .22, .02); q.box('satin', '#1f6b58', .36, .2, .3, .2, 1.83, .22, .02); }); q.at(14.12, 1.15, 0, 0, () => p.lightSwitch(q)); q.at(15.85, 2.42, 0, 0, () => p.ac(q)); });
  st.face(left, 1, 0, 0, q => { // tea corner
    q.at(13.75, 0, 0, 0, () => { q.blob(2.4, .6, 0, .3, .55); q.box('matte', '#3a4048', 2.4, .1, .5, 0, 0, .27, .004); for (let i = 0; i < 4; i++) { q.box('satin', i === 3 ? '#e8ecee' : '#2f5f56', .59, .76, .55, -.9 + i * .6, .1, .29, .006); q.box('satin', i === 3 ? '#f7f8f8' : '#3a7368', .56, .72, .018, -.9 + i * .6, .12, .575, .006); q.box('metal', '#d9a441', .14, .014, .02, -.9 + i * .6, .74, .593, .004); } q.box('oak', '#ffffff', 2.44, .04, .62, 0, .86, .31, .008); q.slab('tile', '#f7fbfa', 2.4, .5, .012, 0, .9, .006);
      q.box('metal', '#cfd4d8', .5, .01, .38, -.6, .898, .32, .004); q.box('satin', '#9aa2a8', .42, .004, .3, -.6, .908, .32, .001); q.tube('metal', '#d6dade', [[-.6, .9, .1], [-.6, 1.14, .1], [-.6, 1.18, .16], [-.6, 1.14, .24]], .012, 14, 7); q.at(.15, .9, .3, .5, () => { q.lathe('metal', '#c8cdd2', [[0, 0], [.085, 0], [.09, .02], [.07, .17], [.03, .2], [0, .2]], 0, 0, 0, 18); q.tube('satin', '#17191d', [[-.07, .17, 0], [-.13, .17, 0], [-.14, .09, 0], [-.09, .04, 0]], .011, 10, 6); q.cyl('metal', '#c8cdd2', V(.07, .1, 0), V(.12, .16, 0), .016, .01, 8); });
      for (let i = 0; i < 4; i++) q.lathe('gloss', ['#ffffff', '#c93240', '#f2b632', '#2f77b0'][i], [[0, 0], [.032, 0], [.04, .085], [.036, .085], [.028, .01]], .5 + (i % 2) * .11, .9, .22 + (i >> 1) * .12, 14); q.box('satin', '#23272e', .24, .32, .3, .95, .9, .25, .02); q.bit('gloss', '#c93240', .02, .02, .003, .95, 1.14, .402); for (const yy of [1.55, 1.92]) { q.box('oak', '#ffffff', 1.5, .03, .22, .3, yy, .11, .006); for (let i = 0; i < 7; i++) { const x = -.32 + i * .2; if (i % 3 === 2) q.lathe('gloss', BRAND[i % 6], [[0, 0], [.032, 0], [.04, .085], [.036, .085], [.028, .01]], x, yy + .03, .11, 12); else { q.lathe('satin', ['#e8dcc2', '#8a5a34', '#d9b382'][i % 3], [[0, 0], [.05, 0], [.05, .13], [0, .13]], x, yy + .03, .11, 14); q.post('oak', '#c98f52', x, yy + .16, .11, .025, .045, .045, 14); } } } q.art(ART.menu, .42, .546, -.85, 1.75, .01); });
    q.at(9.9, 0, 0, 0, () => p.shelf(q, 1.9, 1.7, 4, { fill: 'mix' })); });
  k.at(0, FH, 0, 0, () => {
    k.at(15.45, 0, -11.35, 0, () => { p.table(k, 2.2, 1.0, .73, '#d9b88c', { mat: 'oak', top: '#ffffff', legs: '#23272e' }); for (const [x, z, a] of [[-.65, .78, P], [.05, .82, P + .1], [.72, .78, P - .1], [-.65, -.78, 0], [.05, -.8, .1], [.72, -.78, -.15]]) k.at(x, 0, z, a, () => simpleChair(k, '#e9e4d8')); const y = .742; k.lathe('gloss', '#2f77b0', [[0, 0], [.05, 0], [.07, .09], [.045, .17], [.055, .2], [.045, .2], [.036, .17], [.05, .02]], .05, y, 0, 18); for (let i = 0; i < 7; i++) { const a = i * .9; k.cyl('matte', '#3d8a4c', V(.05, y + .1, 0), V(.05 + Math.cos(a) * .09, y + .36, Math.sin(a) * .09), .004, .003, 4); k.ball('matte', ['#e77aa0', '#f2b632', '#ffffff'][i % 3], .05 + Math.cos(a) * .09, y + .37, Math.sin(a) * .09, .032, .7, 8); }
      k.at(-.65, y, .22, .1, () => { k.box('satin', '#2a2d33', .33, .014, .23, 0, 0, 0, .005); k.tilt(0, .0155, .02, -P / 2, 0, 0, () => k.art(ART.keys, .28, .11)); k.tilt(0, .01, -.115, -.3, 0, 0, () => k.box('satin', '#8b939b', .33, .22, .01, 0, 0, 0, .004)); }); p.book(k, .22, .3, '#1f8a6d', .62, y, .2); p.book(k, .2, .28, '#c93240', .64, y + .021, .2); p.pencils(k, .35, y, -.18); k.lathe('gloss', '#ffffff', [[0, 0], [.032, 0], [.04, .085], [.036, .085], [.028, .01]], -.35, y, .28, 14); k.bit('matte', '#ffffff', .21, .003, .29, -.6, y, -.25); k.bit('matte', '#fff6cf', .21, .003, .29, .15, y, .3); k.lathe('gloss', '#f4eedd', [[0, 0], [.08, 0], [.15, .05], [.145, .055], [.07, .012]], -.18, y, -.22, 20); for (let i = 0; i < 4; i++) k.ball('satin', ['#c93240', '#f08a24', '#7ab648', '#f2b632'][i], -.18 + Math.cos(i * 1.6) * .05, y + .055, -.22 + Math.sin(i * 1.6) * .05, .038, 1, 10); });
    k.at(16.85, 0, -8.8, 0, () => p.plant(k, 1.6, { trunk: true, pot: '#1f6b58', n: 70 })); hang(15.1, 0, -13.4, 0, 4.45, [-1.1, 1.1]); hang(15.45, 0, -11.35, 0, 3.8, [-.65, .65]);
  });
}
function simpleChair(k: Kit, c: string) { k.blob(.44, .44); for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl('oak', '#e9c08c', V(x * .2, 0, z * .19), V(x * .15, .43, z * .14), .012, .018, 7); k.box('satin', c, .44, .045, .43, 0, .43, 0, .02); k.tilt(0, .46, -.2, -.16, 0, 0, () => { k.box('satin', c, .42, .34, .028, 0, .04, 0, .013); }); }

function corridors(st: Stage, W: Walls) {
  for (const f of [0, 1] as F[]) { const k = st.core[f], y = f * FH, hang = hanger(st, f);
    k.at(0, y, 0, 0, () => { for (const s of [-1, 1]) { k.box('cloth', s < 0 ? '#c9b48a' : '#8fa9bd', 10.6, .012, .9, s * 11.5, 0, -16.55, .004); k.box('cloth', '#f1e9d8', 10.4, .013, .06, s * 11.5, 0, -16.18, .002); k.box('cloth', '#f1e9d8', 10.4, .013, .06, s * 11.5, 0, -16.92, .002); hang(s * 11.6, 0, -16.7, 0, 11.6, [-4, 0, 4]); k.at(s * 16.95, 0, -17.35, 0, () => p.plant(k, 1.25, { pot: BRAND[(f * 2 + (s > 0 ? 1 : 0)) % 6], n: 32 })); } });
    st.face(W.back[f], 1, 0, 0, q => { for (const [i, x] of [-15.2, -12.8, -10.4, -8, 8, 10.4, 12.8, 15.2].entries()) q.art(ART.posters[(i * 3 + f) % 10], .38, .52, x, 1.75, .008); for (const [i, x] of [-14, -9.2, 9.2, 14].entries()) q.at(x, 0, .02, 0, () => { q.blob(1.9, .36, 0, .18, .5); q.box('oak', '#ffffff', 1.9, .035, .36, 0, .38, .18, .01); for (const a of [-.93, -.31, .31, .93]) q.box('oak', '#ffffff', .03, .38, .34, a, 0, .18, .005); q.box('matte', BRAND[(i + f) % 6], 1.84, .05, .33, 0, .415, .18, .02); [-.62, 0, .62].forEach((a, j) => { q.box('satin', BRAND[(i + j + 2) % 6], .44, .2, .3, a, .05, .18, .02); }); }); });
  }
}
function gallery(st: Stage, W: Walls) {
  const hang = hanger(st, 1);
  const k = st.core[1]; st.face(W.back[1], 1, 0, 0, q => { for (const x of [-3, 0]) q.at(x, 0, 0, 0, () => p.shelf(q, 2.2, .82, 2, { fill: 'mix' })); q.at(-1.5, 1.3, 0, 0, () => q.art(ART.map, .9, .557, 0, .5, .012)); q.art(ART.paint[2], .7, .525, 1.5, 1.8, .01); q.at(-3.6, .82, .16, 0, () => globe(q)); q.at(.5, .82, .16, 0, () => p.plant(q, .42)); });
  k.at(0, FH, 0, 0, () => { k.at(-2.6, 0, -15.75, 0, () => { p.rug(k, 2.1, 2.1, ['#1f6b58', '#f3ecdc', '#c8963e'], true); cushion(k, -.55, .1, '#c93240'); cushion(k, .5, -.2, '#f2b632'); cushion(k, .1, .6, '#2f6fd0'); p.teddy(k, -.1, .02, -.4, 1.1); p.book(k, .2, .26, '#c93240', .1, .02, .1); }); k.at(-5, 0, -15.1, 0, () => p.plant(k, 1.5, { trunk: true, n: 60 })); k.at(1.4, 0, -15.4, 0, () => { p.table(k, .8, .8, .48, '#1f8a6d'); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; k.at(Math.sin(a) * .62, 0, Math.cos(a) * .62, a + P, () => p.childChair(k, BRAND[i])); } beadMaze(k, 0, .492, 0); }); hang(0, 0, -16.9, 0, 11, [-3.4, 0, 3.4]); });
}

