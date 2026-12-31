// Outdoors: oak in its stone ring, paving, golden roots, string lights, play yard, planting, hills and sky.
// Mostly carried over from the nursery's existing 3D exterior; the yard follows yard.jpg (blue slide, blue swing frame, scalloped tables, white wall).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Tree } from '../vendor/eztree.js';
import { ART } from './art';
import { signMats, type Stage } from './building';
import { BRAND, Kit, M, U, V, between, many, pose, rnd, rr, sheet, small } from './kit';
import * as p from './props';

const BASE = import.meta.env.BASE_URL + 'tex/';
const tex = async (n: string, srgb = false) => { const t = await new THREE.TextureLoader().loadAsync(BASE + n); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
interface FlowerPart { p: number[]; n: number[]; t: number[]; i: number[]; c: [number, number, number]; im?: string }
export interface Plants { bark: THREE.Texture; barkN: THREE.Texture; barkR: THREE.Texture; pinebark: THREE.Texture; ash: THREE.Texture; oak: THREE.Texture; pine: THREE.Texture; flowers: { g: THREE.BufferGeometry; m: THREE.Material }[][] }

export async function loadPlants(): Promise<Plants> {
  const [bark, barkN, barkR, pinebark, ash, oak, pine, kinds] = await Promise.all([tex('bark.jpg', true), tex('bark-n.jpg'), tex('bark-r.jpg'), tex('pinebark.jpg', true), tex('ash.webp', true), tex('oak.webp', true), tex('pine.webp', true), fetch(BASE + 'flowers.json').then(r => r.json() as Promise<FlowerPart[][]>)]);
  for (const t of [bark, barkN, barkR, pinebark]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const petals = new Map<string, THREE.Texture>(); for (const n of new Set(kinds.flat().map(q => q.im).filter((n): n is string => !!n))) { const t = await tex(n, true); t.flipY = false; petals.set(n, t); }
  const flowers = kinds.map(parts => parts.map(q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.t, 2)); g.setIndex(q.i); return { g, m: new THREE.MeshStandardMaterial({ map: q.im ? petals.get(q.im)! : null, color: new THREE.Color(...q.c), roughness: .7, side: THREE.DoubleSide, alphaTest: .4 }) }; }));
  return { bark, barkN, barkR, pinebark, ash, oak, pine, flowers };
}

/* ---------- trees (EZ-Tree skeletons, photo leaves) ---------- */
function growTree(preset: string, height: number, detail: object = {}, edit?: (o: any) => void, round = .75) {
  const t = new Tree(); t.loadPreset(preset); edit?.(t.options); t.skeleton = null; const { branches, leaves } = t.createGeometry(detail) as { branches: THREE.BufferGeometry; leaves: THREE.BufferGeometry };
  branches.computeBoundingBox(); leaves.computeBoundingBox(); const s = height / leaves.boundingBox!.clone().union(branches.boundingBox!).max.y; branches.scale(s, s, s); leaves.scale(s, s, s); leaves.computeBoundingBox();
  const lb = leaves.boundingBox!, c = lb.getCenter(V()); c.y = lb.min.y + (lb.max.y - lb.min.y) * .35; const pos = leaves.attributes.position, n = leaves.attributes.normal, v = V(), m = V(), r = lb.getSize(V()).multiplyScalar(.5), shade = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).sub(c); const d = Math.min(1, Math.hypot(v.x / r.x, v.y / (r.y * 1.3), v.z / r.z)); m.fromBufferAttribute(n, i); if (m.dot(v) < 0) m.negate(); v.normalize().multiplyScalar(round).addScaledVector(m, 1 - round).normalize(); n.setXYZ(i, v.x, v.y, v.z); const k = .5 + .5 * d * d; shade.set([k, k, k], i * 3); }
  leaves.setAttribute('color', new THREE.BufferAttribute(shade, 3)); for (const g of [branches, leaves]) for (const k in g.attributes) if (!/^(position|normal|uv|color)$/.test(k)) g.deleteAttribute(k);
  t.branchesMesh.geometry.dispose(); t.leavesMesh.geometry.dispose(); return { trunk: branches, leaves };
}
const leafMats: THREE.MeshStandardMaterial[] = [];
function foliage(map: THREE.Texture, color: string, wind: number) {
  const m = new THREE.MeshStandardMaterial({ map, color, roughness: .62, side: THREE.DoubleSide, alphaTest: .38, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1, vertexColors: true }); leafMats.push(m);
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    {vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
    #ifdef USE_INSTANCING
    wp=(instanceMatrix*vec4(position,1.)).xyz;
    #endif
    float f=${wind.toFixed(3)}*smoothstep(0.,1.,position.y);transformed.x+=f*(sin(uT*1.3+wp.x*.6+wp.y*.4)+.5*sin(uT*3.1+wp.z*3.+wp.x*2.));transformed.z+=f*.6*sin(uT*1.7+wp.z*.7+wp.y);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor*diffuseColor.rgb*3.;');
  };
  m.customProgramCacheKey = () => 'leaf' + wind; return m;
}
const leafDepth = (map: THREE.Texture) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .4 });

/* ---------- glowing bulbs with a soft halo ---------- */
const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .4, emissive: '#fff', emissiveIntensity: 1 });
bulbMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=diffuseColor.rgb;'); };
const halos: number[] = [], haloCol: number[] = [], haloSize: number[] = [];
const haloU = { k: { value: 0 }, h: { value: 900 } };
function bulbs(parent: THREE.Object3D, list: THREE.Vector3[], r: number, colors: (i: number) => string, halo = 7) {
  many(parent, new THREE.SphereGeometry(1, small ? 8 : 12, small ? 6 : 8), bulbMat, list.map(q => pose(q.x, q.y, q.z, r)), { cast: false, receive: false, colors });
  const c = new THREE.Color(); list.forEach((q, i) => { halos.push(q.x, q.y, q.z); c.set(colors(i)); haloCol.push(c.r, c.g, c.b); haloSize.push(r * halo * 2); });
}

/** Soft patches of lighter and darker grass, so the meadow is not one flat colour. */
function meadow() { const t = (M.turf as THREE.MeshStandardMaterial).map!.clone(), N = 128, d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = (a: number, b: number, s: number) => Math.sin(x / N * 6.283 * a + s) * Math.cos(y / N * 6.283 * b + s * 2), v = .78 + .07 * q(2, 3, 1) + .06 * q(5, 4, 2) + .04 * q(11, 9, 4) + rnd() * .05; d.set([v * 186, v * 200, v * 142, 255], (y * N + x) * 4); } t.dispose(); const m = new THREE.DataTexture(d, N, N); m.colorSpace = THREE.SRGBColorSpace; m.wrapS = m.wrapT = THREE.RepeatWrapping; m.magFilter = THREE.LinearFilter; m.minFilter = THREE.LinearMipmapLinearFilter; m.generateMipmaps = true; m.repeat.set(16, 16); m.needsUpdate = true; return m; }
const PC = V(-9, 0, 3.6), PR = 4.8;
export let heroTree: THREE.Object3D;

const flagTexture = (logo: HTMLImageElement) => { const c = document.createElement('canvas'); c.width = 380; c.height = 250; const g = c.getContext('2d')!; g.fillStyle = '#fdfbf5'; g.fillRect(0, 0, 380, 250); g.drawImage(logo, 25, 63, 330, 124); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export async function buildSite(st: Stage, plants: Plants, logo: HTMLImageElement, tick: () => Promise<void>) {
  const { site, siteKit: k } = st, cityMat = new THREE.MeshBasicMaterial({ color: '#fff', fog: false });
  /* ground */
  { const s = new THREE.Shape(); s.moveTo(-24, -26); s.lineTo(24, -26); s.lineTo(24, 22); s.lineTo(-24, 22); s.closePath(); const h = new THREE.Path(); h.absarc(PC.x, -PC.z, PR, 0, Math.PI * 2); s.holes.push(h); k.add('paving', new THREE.ShapeGeometry(s, 48).rotateX(-Math.PI / 2).translate(0, -.13, 0), '#ffffff', 'world'); }
  const land = new THREE.Mesh(new THREE.CircleGeometry(390, 48).rotateX(-Math.PI / 2).translate(0, -.24, 0), new THREE.MeshStandardMaterial({ color: '#c3d58c', roughness: 1, map: meadow() })); land.receiveShadow = false; site.add(land);
  /* stone ring, pool and oak */
  const G0 = -.13; // street level: one low step below the floor of the nursery
  k.at(0, G0, 0, 0, () => {
    k.lathe('plaster', '#f2ece0', [[PR, 0], [PR, .32], [PR + .06, .36], [PR + .5, .36], [PR + .56, .3], [PR + .56, 0]], PC.x, 0, PC.z, 72);
    k.add('matte', new THREE.SphereGeometry(1.9, 28, 10, 0, 7, 0, Math.PI / 2).scale(1, .26, 1).translate(PC.x, .02, PC.z), '#3a2a1e');
    for (let i = 0; i < 11; i++) { let t = i / 11 * Math.PI * 2 + rr(-.2, .2), a = V(PC.x + Math.cos(t) * .2, 1, PC.z + Math.sin(t) * .2), r = .2; for (let q = 1; q < 9; q++) { t += rr(-.13, .13); const R = .3 + q * .42, b = V(PC.x + Math.cos(t) * R, Math.max(-.02, .85 * Math.exp(-q * .42) + .16 - q * .025), PC.z + Math.sin(t) * R); k.cyl('bark', '#ffffff', a, b, r, r *= .87, 8); a = b; } }
  });
  const waterMat = new THREE.MeshStandardMaterial({ color: '#2a5a5e', roughness: .05, metalness: .1 }); waterMat.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;'); s.fragmentShader = 'varying vec3 vQ;uniform float uT;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', 'vec2 q=vQ.xz;float t=uT*.7;vec2 rp=vec2(cos(q.x*2.1+t*1.1+q.y)+cos(q.x*4.7-t*1.7+q.y*2.3)*.6,cos(q.y*2.6-t*1.2+q.x*.8)+cos(q.y*5.3+t*1.5)*.6)*.02;normal=normalize((viewMatrix*vec4(rp.x,1.,rp.y,0.)).xyz);'); };
  const water = new THREE.Mesh(new THREE.CircleGeometry(PR + .05, 56).rotateX(-Math.PI / 2).translate(PC.x, G0 + .04, PC.z), waterMat); water.receiveShadow = true; site.add(water);
  await tick();
  const tree = heroTree = new THREE.Group(); site.add(tree); const tips: THREE.Vector3[] = [];
  { const g = growTree('oak_large', 9.4, small ? { sectionStride: 1, leafStride: 2, leafScale: 1.35 } : {}, o => { const b = o.branch, l = o.leaves; o.seed = 4117; b.levels = 3; Object.assign(b.children, { 0: 11, 1: 6, 2: 4 }); Object.assign(b.angle, { 1: 58, 2: 52, 3: 46 }); Object.assign(b.start, { 1: .4, 2: .22, 3: .1 }); Object.assign(b.length, { 0: 36, 1: 27, 2: 13, 3: 6 }); Object.assign(b.radius, { 0: 2.3, 1: .72, 2: .62, 3: .6 }); Object.assign(b.gnarliness, { 0: .04, 1: .12, 2: .16, 3: .06 }); Object.assign(b.sections, { 0: 12, 1: 8, 2: 5, 3: 3 }); Object.assign(b.segments, { 0: 14, 1: 7, 2: 4, 3: 3 }); b.force.strength = .012; Object.assign(l, { count: 11, start: .05, size: 3.5, sizeVariance: .5, angle: 50 }); });
    g.trunk.translate(PC.x, 0, PC.z); g.leaves.translate(PC.x, 0, PC.z); const q = g.leaves.attributes.position; for (let i = 0; i < q.count; i += 8) if (q.getY(i) > 3.4 && q.getY(i) < 6.6) tips.push(V().fromBufferAttribute(q, i));
    const [map, normalMap, roughnessMap] = [plants.bark, plants.barkN, plants.barkR].map(t => { const c = t.clone(); c.repeat.set(1, .22); c.needsUpdate = true; return c; }); const trunk = new THREE.Mesh(g.trunk, new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, color: '#e6d6c4' })); trunk.castShadow = trunk.receiveShadow = true;
    const leaves = new THREE.Mesh(g.leaves, foliage(plants.oak, '#f2f6cf', .03)); leaves.castShadow = leaves.receiveShadow = true; leaves.customDepthMaterial = leafDepth(plants.oak); tree.add(trunk, leaves); }
  { const L: THREE.Vector3[] = [], w: THREE.Matrix4[] = []; for (let i = 0; i < 34; i++) { const q = tips[Math.floor(rnd() * tips.length)], y = q.y - rr(.5, 1.5); L.push(V(q.x, y, q.z)); w.push(between(V(q.x, y, q.z), q, .006)); } bulbs(tree, L, .1, i => ['#ffc56b', '#ffc56b', '#ff9e3d', '#ffdf9a'][i % 4]); many(tree, new THREE.CylinderGeometry(1, 1, 1, 4), new THREE.MeshStandardMaterial({ color: '#232830' }), w, { cast: false }); }
  await tick();

  goldenRoots(site, G0);

  /* street furniture */
  k.at(0, G0, 0, 0, () => {
    for (const s of [-1, 1]) { const spans = s < 0 ? [[-17.1, -6.1]] : [[6.7, 7.9], [10.5, 17.1]]; for (const [a, b] of spans) k.box('wood', '#ffffff', b - a, .56, .8, (a + b) / 2, 0, -6.1, .015); }
    k.box('plaster', '#ece5d8', 9.6, .13, 2.0, 0, 0, -6.6, .02); k.box('plaster', '#ece5d8', 2.5, .13, 1.6, 9.2, 0, -7.2, .02); k.slab('plaster', '#e4ddd0', 35.4, .12, .4, 0, 0, -8.02);
    for (const [x, z, r] of [[-2.7, 6.4, 1.25], [-14.8, 9.4, -.9]]) k.at(x, 0, z, r, () => { k.blob(2.3, .7, 0, 0, .5, .008); for (let i = -1; i <= 1; i++) k.box('wood', '#ffffff', 2.3, .07, .17, 0, .43, i * .2, .012); for (const s of [-.8, .8]) k.box('satin', p.DARK, .08, .43, .5, s, 0, 0, .012); });
    [['#e0569a', '#f5a9cb'], ['#2f6fd0', '#8fb8f0'], ['#7d62b8', '#f2b632']].forEach(([a, b], i) => k.at(-2.4 - i * .2, .5, 5.55 + i * .62, 1.25, () => p.bag(k, a, b, 1.1)));
    const lamps = [[-17.4, 9.8], [-15.6, 5.6], [-15.4, -2.6], [5.4, 11.2], [-4.6, -3.4]]; for (const [x, z] of lamps) { k.post('satin', p.DARK, x, 0, z, 3.4, .06, .035, 10); k.lathe('satin', p.DARK, [[0, 0], [.13, 0], [.11, .06], [.06, .1]], x, 0, z, 14); } bulbs(site, lamps.map(([x, z]) => V(x, 3.4, z)), .17, () => '#ffd296', 6);
    k.tilt(1.3, .012, 1.2, -Math.PI / 2, 0, 0, () => k.art(ART.hop, 1.7, 6.2)); k.post('metal', p.STEEL, 6.2, 0, -3, 7.4, .05, .03, 10); ART.blocks.forEach((s, i) => { const q = [0, .18, -.08, .12][i]; k.at(5.0 - i * 1.06, 0, 7.2 + q, [-.12, .08, -.05, .16][i], () => { k.box('satin', ['#f2a51f', '#1b8064', '#c22c3b', '#2b63bd'][i], .92, .92, .92, 0, 0, 0, .06); for (let a = 0; a < 4; a++) k.at(0, .46, 0, a * Math.PI / 2, () => k.art(s, .78, .78, 0, 0, .462)); k.tilt(0, .9215, 0, -Math.PI / 2, 0, 0, () => k.art(s, .78, .78)); k.blob(.92, .92, 0, 0, .5, .008); }); });
  });
  const flag = new THREE.Mesh(sheet((u, v) => V(6.24 + u * 1.9, 5.9 + v * 1.25 - u * .12, -3 + Math.sin(u * 7) * .13 * u), 20, 3), new THREE.MeshStandardMaterial({ map: flagTexture(logo), roughness: .8, side: THREE.DoubleSide })); flag.castShadow = true; site.add(flag);
  bus(k, G0);

  /* string lights */
  { const b: THREE.Vector3[] = [], w: THREE.Matrix4[] = [], lines: [THREE.Vector3, THREE.Vector3, number][] = [[V(-4.6, 7.2, -5.5), V(-9, 6.2, 3.6), 16], [V(4.6, 7.4, -5.5), V(6.45, 5.2, -3.4), 7], [V(6.45, 5.2, -3.4), V(6.45, 4.2, 8.4), 18], [V(-9, 6.4, 3.6), V(6.45, 4.2, 8.4), 24], [V(6.45, 5.2, -3.4), V(18.9, 4.6, -4.4), 18], [V(6.45, 4.2, 8.4), V(18.9, 4.6, 8.4), 18]]; for (const [a, c, n] of lines) { let l: THREE.Vector3 | undefined; for (let i = 0; i <= n; i++) { const t = i / n, q = a.clone().lerp(c, t); q.y -= Math.sin(t * Math.PI) * a.distanceTo(c) * .085; if (l) w.push(between(l, q, .011)); l = q; if (i && i < n) b.push(V(q.x, q.y - .09, q.z)); } }
    const cable = new THREE.MeshStandardMaterial({ color: '#232830', roughness: .6 }); bulbs(site, b, .062, () => '#ffc878', 8); many(site, new THREE.CylinderGeometry(1, 1, 1, 5), cable, w, { cast: false }); for (const [x, z, h] of [[6.45, -3.4, 5.35], [6.45, 8.4, 4.35], [18.9, -4.4, 4.75], [18.9, 8.4, 4.75]]) k.post('satin', p.DARK, x, G0, z, h - G0, .055, .045, 10); }

  yard(st, k, G0); await tick();
  planting(st, plants, G0); await tick();
  forest(site, plants);
  /* hills with the lights of the town */
  const hill = (a: number, R: number) => { const s = R * .1; return 4 + s * (.9 + .5 * Math.sin(a * 5 + R) + .35 * Math.sin(a * 11 + R * 2) + .16 * Math.sin(a * 27)); };
  for (const [R, c] of [[150, '#7d8266'], [240, '#8b8c7c']] as const) site.add(new THREE.Mesh(sheet((u, v) => { const a = u * Math.PI * 2, q = Math.sin(v * Math.PI / 2); return V(Math.cos(a) * (R + v * 60), -1 + hill(a, R) * q, Math.sin(a) * (R + v * 60)); }, small ? 90 : 160, 5), new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide })));
  const city = many(site, new THREE.SphereGeometry(1, 5, 4), cityMat, Array.from({ length: 220 }, () => { const a = rr(Math.PI, Math.PI * 2), v = rr(.1, .75), R = 150 + v * 60; return pose(Math.cos(a) * R * .985, hill(a, 150) * Math.sin(v * 1.57) - .4, Math.sin(a) * R * .985, rr(.14, .34)); }), { cast: false, receive: false });
  return { city, cityMat };
}

function goldenRoots(site: THREE.Object3D, G0: number) { // gold roots inlaid in the paving, running from the tree to door, yard and gate
  const geos: THREE.BufferGeometry[] = [];
  const grow = (x: number, z: number, a: number, len: number, w: number, goal: number[] | null, lvl: number) => {
    const P: number[] = [], I: number[] = []; const N = Math.floor(len / .28); let n = 0;
    for (let i = 0; i <= N; i++) {
      if (goal) { let e = Math.atan2(goal[1] - z, goal[0] - x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); a += e * .1; if (Math.hypot(goal[0] - x, goal[1] - z) < .5) break; }
      a += rr(-.3, .3); x += Math.cos(a) * .28; z += Math.sin(a) * .28; if (z < -5.7 || (Math.hypot(x - PC.x, z - PC.z) < PR + .6 && i > 2) || (x > 6.4 && z < 9.6)) break;
      const q = w * (1 - i / N * .8), nx = -Math.sin(a) * q, nz = Math.cos(a) * q; P.push(x + nx, 0, z + nz, x - nx, 0, z - nz); if (n) I.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2 - 1, n * 2 + 1, n * 2); n++;
      if (lvl && rnd() < .13) grow(x, z, a + (rnd() < .5 ? -1 : 1) * rr(.5, 1), rr(1.4, 4.2), q * .62, null, lvl - 1);
    }
    if (n < 2) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); geos.push(g);
  };
  for (const [a, ...goal] of [[-.75, 0, -6], [-.95, -1.2, -6], [-.15, 6.2, -1], [.1, 6.2, 4], [.42, 3.5, 12], [.8, -1, 17], [1.2, -8, 17], [1.9, -15, 15], [2.7, -20, 8], [-1.7, -13, -5]]) grow(PC.x + Math.cos(a) * (PR + .7), PC.z + Math.sin(a) * (PR + .7), a, 26, .075, goal, 2);
  const r = new THREE.Mesh(mergeGeometries(geos), rootMat); r.position.y = G0 + .008; r.receiveShadow = true; site.add(r);
}
const rootMat = new THREE.MeshStandardMaterial({ color: '#e3a83e', roughness: .42, metalness: .15, emissive: '#ffa436', emissiveIntensity: .1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

function bus(k: Kit, G0: number) { k.at(-19.0, G0, 3, Math.PI / 2, () => { k.blob(6, 2.2, -.2, 0, .6, .008); const y = '#f4b01c'; k.box('gloss', y, 5.2, 1.75, 2.1, 0, .62, 0, .2); k.box('gloss', y, 1.1, .95, 1.9, -2.9, .57, 0, .18); k.box('satin', '#f6f4ee', 4.9, .12, 1.8, .05, 2.34, 0, .05); k.box('gloss', '#0e1a26', .08, .8, 1.7, -2.58, 1.48, 0, .03); for (let i = 0; i < 5; i++) k.box('gloss', '#0e1a26', .78, .62, 2.14, -1.9 + i * .92, 1.55, 0, .04); for (const h of [1.3, 1.08]) k.box('satin', p.DARK, 5.24, .06, 2.13, 0, h, 0, .01); k.box('metal', p.STEEL, .12, .2, 2, -3.46, .56, 0, .04); for (const x of [-2.6, 1.6]) for (const z of [-.95, .95]) { k.add('matte', new THREE.CylinderGeometry(.42, .42, .26, 24).rotateX(Math.PI / 2).translate(x, .42, z), '#17181b'); k.add('metal', new THREE.CylinderGeometry(.2, .2, .28, 18).rotateX(Math.PI / 2).translate(x, .42, z), '#d5dade'); } for (const z of [-.68, .68]) k.ball('gloss', '#fff3d6', -3.42, 1.02, z, .12, 1, 12); }); }

/* ---------- play yard ---------- */
function yard(st: Stage, k: Kit, G0: number) {
  const TX = 12.85, TZ = 1.5, W = 12.5, D = 15.4, wx = 19.35;
  k.at(0, G0, 0, 0, () => {
    k.box('turf', '#ffffff', W, .07, D, TX, 0, TZ, .01); k.box('plaster', '#f0ebe0', W + .3, .05, D + .3, TX, 0, TZ, .01);
    /* white block wall behind the play equipment, low wall towards the street */
    k.slab('block', '#ffffff', .24, 2.7, 17.4, wx, 0, .95); k.slab('plaster', '#e9e4d8', .34, .07, 17.5, wx, 2.7, .95); k.slab('block', '#ffffff', 1.62, 2.7, .24, 18.42, 0, -7.6); k.slab('plaster', '#e9e4d8', 1.7, .07, .34, 18.42, 2.7, -7.6);
  });
  const Y = G0 + .07;
  k.at(17.55, Y, 5.6, -Math.PI / 2, () => { // blue slide with a green ladder, facing the tables
    k.blob(1.0, 3.8, 0, .55, .45, .01); const path = (t: number) => { const s = Math.min(1, t / .84); return [-1.05 + t * 3.3, 1.62 * (1 - s * s * (3 - 2 * s)) + .16] as const; };
    const g = sheet((u, v) => { const [z, y] = path(v), e = Math.abs(u * 2 - 1); return V((u - .5) * .62, y + Math.pow(e, 7) * .17, z); }, 16, 28); k.add('gloss', g, '#1c84dd'); k.add('gloss', sheet((u, v) => { const q = path(v), e = Math.abs(u * 2 - 1); return V(-(u - .5) * .64, q[1] - .02 + Math.pow(e, 7) * .17, q[0]); }, 16, 28), '#1672c4');
    k.box('gloss', '#1c84dd', .6, .05, .34, 0, 1.74, -1.2, .015);
    for (const s of [-1, 1]) { k.tube('satin', '#1f7a4a', [[s * .32, 0, -1.6], [s * .32, 1.75, -1.36], [s * .32, 2.35, -1.32], [s * .31, 2.45, -1.2], [s * .3, 2.2, -1.02], [s * .3, 1.78, -.96]], .028, 26, 8); k.cyl('satin', '#1f7a4a', V(s * .3, 1.75, -1.02), V(s * .3, 0, -.86), .026, .026, 8); k.cyl('satin', '#1f7a4a', V(s * .26, .55, 1.0), V(s * .3, 0, 1.0), .024, .024, 8); } for (let i = 0; i < 6; i++) { const t = (i + .6) / 6; k.cyl('satin', '#1f7a4a', V(-.32, t * 1.7, -1.6 + t * .235), V(.32, t * 1.7, -1.6 + t * .235), .02, .02, 8); }
  });
  { // blue swing frame along the wall, three seats on chains that really move
    const x = 16.9, z0 = -4.9, z1 = 1.1, H = 2.65, c = '#1f63c4'; for (const z of [z0, z1]) for (const s of [-1, 1]) k.cyl('satin', c, V(x + s * .98, Y, z), V(x, Y + H, z), .055, .055, 12); k.cyl('satin', c, V(x, Y + H, z0 - .18), V(x, Y + H, z1 + .18), .06, .06, 12); for (const z of [z0, z1]) k.cyl('satin', c, V(x - .56, Y + 1.1, z), V(x + .56, Y + 1.1, z), .03, .03, 8);
    const seats: THREE.Group[] = []; [-3.7, -1.9, -.1].forEach((z, i) => { const g = new THREE.Group(); g.position.set(x, Y + H, z); st.site.add(g); const q = new Kit(g); for (const s of [-.23, .23]) { q.cyl('metal', '#aeb6c0', V(0, -.05, s), V(0, -2.02, s), .009, .009, 5); for (let j = 0; j < 22; j++) q.add('metal', new THREE.TorusGeometry(.017, .005, 4, 7).rotateY(j % 2 ? Math.PI / 2 : 0).translate(0, -.1 - j * .088, s), '#c3c8ce'); q.cyl('satin', c, V(0, 0, s), V(0, -.09, s), .02, .02, 6); }
      q.add('satin', sheet((u, v) => V((v - .5) * .24, -2.03 - .05 * Math.sin(u * Math.PI), (u - .5) * .5), 8, 2), ['#c93240', '#f2b632', '#1f8a6d'][i]); q.box('satin', ['#c93240', '#f2b632', '#1f8a6d'][i], .23, .035, .46, 0, -2.105, 0, .015); q.flush(); seats.push(g); k.blob(.5, .5, x, z, .3, Y + .01); st.hot.push({ obj: g, room: 'yard', ctl: 'swings' }); });
    let amp = 0; st.toggle('yard.swings', false, v => { amp = v; }, .8); st.idle.push(t => { seats.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.95 + i * 1.7) * (.035 + amp * (.42 + i * .05)); }); return amp > .02; });
  }
  /* scalloped tables with stools */
  const s = new THREE.Shape(); for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, r = .82 + .1 * Math.cos(a * 6); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const rim = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .03, bevelThickness: .02, bevelSegments: 3 }).rotateX(-Math.PI / 2), top = new THREE.ExtrudeGeometry(s, { depth: .004, bevelEnabled: false }).rotateX(-Math.PI / 2);
  [[9.3, 1.2, '#f2b91e'], [12.3, -1.5, '#2f9e4f'], [12.6, 3.6, '#f2b91e']].forEach(([x, z, c], q) => k.at(+x, Y, +z, q * .3, () => { k.blob(1.7, 1.7, 0, 0, .5, .01); k.add('satin', rim.clone().translate(0, .52, 0), c as string); k.add('satin', top.clone().translate(0, .5755, 0), '#f8f8f3'); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .8; k.post('satin', c as string, Math.cos(a) * .6, 0, Math.sin(a) * .6, .53, .045, .045, 12); k.post('satin', c as string, Math.cos(a) * .6, 0, Math.sin(a) * .6, .1, .055, .055, 12); } for (let i = 0; i < 6; i++) { const a = i * 1.047 + .52, sx = Math.cos(a) * 1.28, sz = Math.sin(a) * 1.28; k.lathe('satin', BRAND[(i + q) % 6], [[0, 0], [.16, 0], [.165, .02], [.14, .15], [.17, .3], [.165, .325], [0, .33]], sx, 0, sz, 18); k.blob(.36, .36, sx, sz, .4, .01); } }));
  k.at(9.2, Y, -3.0, .5, () => { // see-saw with rings, as in the yard photo
    k.blob(2.6, .6, 0, 0, .4, .01); for (const z of [-.3, .3]) k.post('satin', '#1f7a4a', 0, 0, z, .5, .05, .05, 10); k.cyl('satin', '#1f7a4a', V(0, .48, -.36), V(0, .48, .36), .045, .045, 10); k.tilt(0, .55, 0, 0, 0, .19, () => { k.cyl('satin', '#a92f40', V(-1.25, 0, 0), V(1.25, 0, 0), .07, .07, 14); for (const e of [-1, 1]) { k.box('satin', '#f2b632', .34, .04, .28, e * 1.05, .07, 0, .015); k.add('satin', new THREE.TorusGeometry(.2, .02, 8, 24).rotateY(Math.PI / 2).translate(e * .82, .26, 0), e < 0 ? '#1f8a6d' : '#2f6fd0'); } });
  });
  k.at(9.1, Y, 6.7, 0, () => { k.blob(2.5, 2.5, 0, 0, .45, .01); k.add('wood', new THREE.CylinderGeometry(1.2, 1.2, .28, 6).translate(0, .14, 0), '#ffffff'); k.add('matte', new THREE.CylinderGeometry(1.04, 1.04, .3, 6).translate(0, .14, 0), '#dcc190'); k.add('matte', new THREE.ConeGeometry(.32, .3, 14).translate(-.3, .42, .2), '#d2b47e'); k.lathe('satin', '#c93240', [[0, 0], [.08, 0], [.11, .16], [.1, .16], [.07, .02]], .3, .29, .1, 14); k.cyl('satin', '#2f6fd0', V(.05, .31, -.3), V(.38, .34, -.42), .014, .014, 6); });
  k.at(15.2, Y, 7.4, 0, () => { for (const [x, z, c] of [[0, 0, '#c93240'], [.62, .3, '#f2b632']]) k.ball('satin', c as string, +x, .15, +z, .15, 1, 18); k.at(-1, 0, -.3, .5, () => { k.box('matte', '#2f6fd0', .8, .34, .5, 0, 0, 0, .06); }); });
  [['#e0569a', '#f5a9cb', 10.8, 1.9, .4], ['#7d62b8', '#c8b6ee', 11.2, 5.0, 2.2], ['#2f6fd0', '#c93240', 14.4, .6, -1.1], ['#1f8a6d', '#a9dfca', 14.2, 2.5, 1.2]].forEach(([a, b, x, z, r]) => k.at(+x, Y, +z, +r, () => { k.blob(.36, .3, 0, .1, .5, .01); p.bag(k, a as string, b as string); }));
  // wall art: painted leaves in the logo colours
  ['#1f8a6d', '#c93240', '#f2b632', '#2f6fd0', '#1f8a6d'].forEach((c, i) => k.at(wx - .125, Y + 1.75 + (i % 2) * .22, 3.4 + i * 1.15, -Math.PI / 2, () => { const l = new THREE.Shape(); l.moveTo(-.3, -.3); l.quadraticCurveTo(-.36, .24, .32, .36); l.quadraticCurveTo(.36, -.24, -.3, -.3); k.add('matte', new THREE.ShapeGeometry(l, 12), c); }));
}

function planting(st: Stage, plants: Plants, G0: number) {
  const { site } = st, card = (w: number) => { const g = new THREE.PlaneGeometry(w, 1, 1, 2).translate(0, .5, 0), m = mergeGeometries([g, g.clone().rotateY(Math.PI / 2)]), n = m.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, .25); m.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n.count * 3).fill(1), 3)); return m; };
  const l: THREE.Matrix4[] = [], f: THREE.Matrix4[] = [], x1 = () => { for (;;) { const x = rr(6.8, 17); if (x < 7.75 || x > 10.65) return x; } };
  for (let i = 0; i < (small ? 500 : 1100); i++) { const x = i % 2 ? rr(-16.9, -6.3) : x1(); l.push(pose(x, G0 + .5 + rr(0, .2), -6.1 + rr(-.32, .32), rr(.26, .46), rr(-.5, .5), rr(0, 6), rr(-.5, .5))); if (i % 14 === 0) f.push(pose(x, G0 + .52, -6.1 + rr(-.3, .35), rr(.4, .55), 0, rr(0, 6))); }
  for (let i = 0; i < (small ? 260 : 600); i++) { const a = rr(0, 6.3), r = rr(.5, 1.75), y = G0 + .47 * Math.sqrt(1 - (r / 1.95) ** 2); l.push(pose(PC.x + Math.cos(a) * r, y, PC.z + Math.sin(a) * r, rr(.2, .36), rr(-.6, .6), rr(0, 6), rr(-.6, .6))); if (i % 16 === 0) f.push(pose(PC.x + Math.cos(a) * r, y - .03, PC.z + Math.sin(a) * r, rr(.34, .5), 0, rr(0, 6))); }
  const spray = many(site, card(.7), foliage(plants.ash, '#cfe0a8', .03), l, { cast: !small }); spray.customDepthMaterial = leafDepth(plants.ash);
  plants.flowers.forEach((parts, q) => { const at = f.filter((_, i) => i % 2 === q % 2); for (const e of parts) many(site, e.g, e.m, at, { cast: false }); });
  { // artificial grass blades
    const n = small ? 7000 : 30000, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.011, 0, 0, .011, 0, 0, -.007, .045, .008, .007, .045, .008, 0, .08, .026], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(5).fill([0, 1, .15]).flat(), 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const list: THREE.Matrix4[] = []; for (let i = 0; i < n; i++) list.push(pose(12.85 + rr(-6.2, 6.2), G0 + .065, 1.5 + rr(-7.65, 7.65), rr(.6, 1.15) * (small ? 1.5 : 1), rr(-.2, .2), rr(0, 6.3), rr(-.25, .25))); const c = ['#5a9a3c', '#69a844', '#4c8a34', '#83b552']; many(site, g, new THREE.MeshStandardMaterial({ roughness: .75, side: THREE.DoubleSide }), list, { cast: false, colors: i => c[i % 4] }); }
  { // pencil fence towards the street and on the left
    const q: number[][] = []; for (let z = -20; z < 11; z += .34) q.push([-20.9, z, 1.3]); for (let x = 6.6; x < 19.3; x += .34) q.push([x, 9.9, .62]); const col = (i: number) => BRAND[(i * 5 + (i >> 2)) % 6];
    const m = new THREE.MeshStandardMaterial({ roughness: .42 }), tip = new THREE.MeshStandardMaterial({ color: '#e3b780', roughness: .6 }); many(site, new THREE.CylinderGeometry(.11, .11, 1, 6), m, q.map(e => pose(e[0], G0 + e[2] / 2, e[1], [1, e[2], 1])), { colors: col }); many(site, new THREE.CylinderGeometry(.035, .11, .2, 6), tip, q.map(e => pose(e[0], G0 + e[2] + .1, e[1])), {}); many(site, new THREE.ConeGeometry(.035, .08, 6), m, q.map(e => pose(e[0], G0 + e[2] + .24, e[1])), { colors: col, cast: false }); }
}

function forest(site: THREE.Object3D, plants: Plants) {
  const low = { sectionStride: 4, segmentFactor: .4, leafStride: small ? 3 : 2, leafScale: small ? 2.1 : 1.75 }, kinds = ([['oak_medium', 7, plants.oak, '#e2ecb8', 0], ['ash_medium', 8.5, plants.ash, '#e8f0bf', 0], ['pine_medium', 10, plants.pine, '#d6e4c4', 1]] as const).map(([n, h, map, c, pb]) => ({ ...growTree(n, h, low), map, c, pb, at: [] as THREE.Matrix4[] }));
  for (let i = 0; i < (small ? 46 : 100); i++) { const a = rr(0, Math.PI * 2), R = 34 + 60 * rnd() ** 1.4, x = Math.cos(a) * R, z = Math.sin(a) * R - 6; if (z > 8 && Math.abs(x) < 50) continue; kinds[Math.floor(rnd() * 3)].at.push(pose(x, -.2, z, rr(.75, 1.3), 0, rr(0, 6))); }
  for (const k of kinds) { const ix = k.trunk.index!; k.trunk.setIndex(new THREE.BufferAttribute(ix.array.slice(0, Math.floor(ix.count * .42 / 3) * 3), 1)); many(site, k.trunk, new THREE.MeshStandardMaterial({ map: k.pb ? plants.pinebark : plants.bark, roughness: 1 }), k.at, { cast: false, receive: false }); many(site, k.leaves, foliage(k.map, k.c, .03), k.at, { cast: false, receive: false }); }
}

/* ---------- sky, sun and the change from day to evening ---------- */
interface Time { sun: number[]; sc: string; si: number; top: string; mid: string; hor: string; cloud: string; skyK: number; env: number; hemi: number; fog: string; fogD: number; ground: string; skyS: number; room: number; glow: number; halo: number; sign: number; roots: number; leaf: number; out: number; stars: number; expo: number }
const DAY: Time = { sun: [.5, .74, .6], sc: '#fff5e8', si: 3.1, top: '#3b7fc4', mid: '#93c0e2', hor: '#eef0e6', cloud: '#ffffff', skyK: 1, env: .82, hemi: .4, fog: '#dbe5e6', fogD: .0036, ground: '#b3aa98', skyS: 1.3, room: .16, glow: .55, halo: 0, sign: .16, roots: .14, leaf: .12, out: 0, stars: 0, expo: 1.1 };
const EVE: Time = { sun: [-.8, .42, .3], sc: '#e6aeb0', si: .78, top: '#16305f', mid: '#4d6aa6', hor: '#eaa98c', cloud: '#b98a9a', skyK: .62, env: .8, hemi: .5, fog: '#75799a', fogD: .0036, ground: '#3d4560', skyS: .9, room: 1.5, glow: 3.2, halo: .85, sign: .95, roots: 1.1, leaf: .08, out: 1, stars: .35, expo: 1.08 };

export function buildSky(st: Stage, renderer: THREE.WebGLRenderer, extra: { city: THREE.Object3D; cityMat: THREE.MeshBasicMaterial }) {
  const u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sd: { value: V(0, 1, 0) }, sc: { value: new THREE.Color() }, cc: { value: new THREE.Color() }, disc: { value: 1 }, stars: { value: 0 } };
  const mat = (tone: boolean) => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,hor,sd,sc,cc;uniform float disc,stars;
    float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){vec3 r=normalize(d);float y=max(r.y,0.),s=max(dot(r,sd),0.);vec3 c=mix(hor,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.12,.75,y));c+=sc*(pow(s,8.)*.10+pow(s,90.)*.35);
      vec3 q=vec3(r.x/(y+.22),0.,r.z/(y+.22))*1.5;q.x*=.55;float f=n(q)*.5+n(q*2.1+4.)*.27+n(q*4.3)*.15+n(q*9.)*.08;float cl=smoothstep(.5,.78,f)*smoothstep(.02,.2,y);
      c=mix(c,cc+sc*pow(s,4.)*.3,cl*.75);c+=sc*smoothstep(.9994,.9998,s)*disc*14.*(1.-cl);vec3 g=r*170.,i=floor(g);float k=h(i);c+=stars*(1.-cl)*step(.9965,k)*smoothstep(.45,.05,length(fract(g)-.5))*smoothstep(.03,.3,y)*(.4+2.2*fract(k*917.));
      gl_FragColor=vec4(c,1.);${tone ? '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n' : ''}}` });
  const geo = new THREE.SphereGeometry(400, 40, 20), sky = new THREE.Mesh(geo, mat(true)); sky.frustumCulled = false; st.scene.add(sky);
  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), ground = new THREE.Mesh(new THREE.CircleGeometry(300, 24).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial()); envScene.add(new THREE.Mesh(geo, mat(false)), ground);
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; const S = small ? 1536 : 3072; sun.shadow.mapSize.set(S, S); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035; sun.shadow.radius = small ? 2 : 3.2; st.scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#fff', '#998', .3); st.scene.add(hemi); st.scene.fog = new THREE.FogExp2('#fff', .004);
  const lamp = (c: string, x: number, y: number, z: number, d: number, k: number) => { const l = new THREE.PointLight(c, 0, d, 1.7); l.position.set(x, y, z); st.scene.add(l); return { l, k }; };
  const lamps = small ? [lamp('#ffb765', -9, 5, 4.2, 18, 46), lamp('#ffcf92', 12.5, 4.2, 2, 20, 46)] : [lamp('#ffb765', -9, 5.2, 4.2, 18, 42), lamp('#ffc88a', 0, 4.6, -3.8, 17, 34), lamp('#ffcf92', 12.5, 4.4, 2, 20, 46)];
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(haloCol, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(haloSize, 1));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: haloU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 aC;attribute float aS;varying vec3 c;uniform float h;void main(){c=aC;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(aS*h*projectionMatrix[1][1]*.5/-p.z,160.);}', fragmentShader: 'varying vec3 c;uniform float k;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-r,0.),2.4);gl_FragColor=vec4(c*a*k*.55,1.);}' })); pts.renderOrder = 5; st.site.add(pts); st.idle.push(() => { pts.visible = haloU.k.value > .01; }); }

  const ca = new THREE.Color(), cb = new THREE.Color(), blend = (a: Time, b: Time, t: number): Time => Object.fromEntries(Object.entries(a).map(([k, v]) => { const w = b[k as keyof Time]; return [k, typeof v === 'number' ? v + ((w as number) - v) * t : typeof v === 'string' ? '#' + ca.set(v).lerp(cb.set(w as string), t).getHexString() : v.map((q: number, i: number) => q + ((w as number[])[i] - q) * t)]; })) as unknown as Time;
  const STEPS = small ? 2 : 4, envs: (THREE.Texture | undefined)[] = []; let step = -1;
  const roomBase = { value: 0 };
  function sky2(q: Time) { for (const c of ['top', 'mid', 'hor'] as const) u[c].value.set(q[c]).multiplyScalar(q.skyK); u.cc.value.set(q.cloud).multiplyScalar(q.skyK); u.sd.value.set(q.sun[0], q.sun[1], q.sun[2]).normalize(); u.sc.value.set(q.sc).multiplyScalar(q.skyS); u.stars.value = q.stars; ground.material.color.set(q.ground); }
  function env(i: number) { if (!envs[i]) { sky2(blend(DAY, EVE, i / STEPS)); { const w = new THREE.Color('#f4efe6'); for (const c of ['top', 'mid', 'hor'] as const) { const v = u[c].value, l = v.r * .3 + v.g * .55 + v.b * .15; v.lerp(w.clone().multiplyScalar(l * 1.12), .62 - .5 * i / STEPS); } } u.disc.value = 0; envs[i] = pm.fromScene(envScene, 0, .1, 500).texture; u.disc.value = 1; } return envs[i]!; }
  /** t = 0 is a bright morning, 1 is early evening with all lamps on. */
  function setTime(t: number) {
    const q = blend(DAY, EVE, t), i = Math.round(t * STEPS); if (i !== step) { step = i; st.scene.environment = env(i); } sky2(q);
    sunDir.copy(u.sd.value); sun.color.set(q.sc); sun.intensity = q.si; hemi.color.set(q.mid); hemi.groundColor.set(q.ground); hemi.intensity = q.hemi; st.scene.environmentIntensity = q.env; const fog = st.scene.fog as THREE.FogExp2; fog.color.set(q.fog); fog.density = q.fogD;
    renderer.toneMappingExposure = q.expo; bulbMat.emissiveIntensity = q.glow; haloU.k.value = q.halo; signMats.forEach(s => { s.m.emissiveIntensity = q.sign * s.k; }); rootMat.emissiveIntensity = q.roots; leafMats.forEach(m => { m.emissiveIntensity = q.leaf; }); lamps.forEach(l => { l.l.intensity = l.k * q.out; }); extra.city.visible = q.out > .2; extra.cityMat.color.set('#ffc27a').multiplyScalar(q.out * 1.6); roomBase.value = q.room; aim(); st.shadowDirty = true;
  }
  const sunDir = V(0, 1, 0), focus = V(0, 1, -5); let half = 27;
  /** Point the shadow map at what is on screen, so a single room gets crisp shadows. */
  function aim(c?: THREE.Vector3, size?: number) { if (c) focus.copy(c); if (size) half = size; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 60); const s = sun.shadow.camera; s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = 1; s.far = 120; s.updateProjectionMatrix(); sun.target.updateMatrixWorld(); st.shadowDirty = true; }
  return { setTime, aim, roomBase, warm: () => { for (let i = 0; i <= STEPS; i++) env(i); step = -1; }, setHeight: (h: number) => { haloU.h.value = h; } };
}
