// The construction kit: shared materials, room light, bevelled boxes and merging into few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildTexture, type TexName } from './textures';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const small = Math.min(innerWidth, innerHeight) < 600 || (matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 820);
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* seeded randomness, so every visit shows the same nursery */
let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const rr = (a: number, b: number) => a + (b - a) * rnd();
export const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];

export const BRAND = ['#f2b632', '#1f8a6d', '#c93240', '#f08a24', '#2f6fd0', '#e77aa0'];

/* ---------- plan of the building, in metres ---------- */
export const FH = 3.2; // floor to floor, as in the existing facade
export const X = { l0: -17.6, l1: -10.4, l2: -5.6, r0: 5.6, r1: 12.8, r2: 17.6 };
export const Z = { front: -8, face: -8.1, corr: -15.6, back: -18 };

/* ---------- light inside the rooms ----------
   Seven zones on each floor, found from x, y and z. Every zone has two ceiling lamps, a soft bounce and darker corners.
   It is worked out in the material, so all rooms can glow at once without one light per room. */
export const ZONES: Record<string, number> = { class1: 0, bath0: 1, lobby: 2, foyer: 3, office: 4, corrL0: 5, corrR0: 6, class2: 7, bath1: 8, gallery: 9, lab: 10, staff: 11, corrL1: 12, corrR1: 13 };
export const U = {
  uRI: { value: new Array(14).fill(0) as number[] },
  uCover: { value: new THREE.Vector2(1, 1) },
  uWarm: { value: new THREE.Color('#ffe2bf') },
  uT: { value: 0 },
};
const ROOM_HEAD = `
varying vec3 vWp;uniform float uRI[14];uniform vec2 uCover;uniform vec3 uWarm;
/* which room is this point in: x and z limits, and its number (or -1 outside) */
float zoneAt(vec3 p,out vec4 b){
  float up=step(3.12,p.y),col=step(-10.4,p.x)+step(-5.6,p.x)+step(5.6,p.x)+step(12.8,p.x),back=step(p.z,-15.6),hall=step(1.5,col)*step(col,2.5);
  vec2 bx=col<.5?vec2(-17.6,-10.4):col<1.5?vec2(-10.4,-5.6):col<2.5?vec2(-5.6,5.6):col<3.5?vec2(5.6,12.8):vec2(12.8,17.6);
  float corr=back*(1.-hall);if(corr>.5)bx=col<2.?vec2(-17.6,-5.6):vec2(5.6,17.6);
  b=vec4(bx.x,mix(mix(-15.6,-18.,hall),-18.,corr),bx.y,mix(-8.1,-15.6,corr));
  float inside=step(-17.6,p.x)*step(p.x,17.6)*step(-18.,p.z)*step(p.z,-8.1)*step(-.02,p.y)*step(p.y,mix(3.12,6.36,up));
  return inside>.5?mix(col,5.+step(2.,col),corr)+7.*up:-1.;}
`;
const ROOM_LIGHT = `
#include <lights_fragment_end>
{vec4 b;float zf=zoneAt(vWp,b);if(zf>-.5){vec3 n=inverseTransformDirection(normal,viewMatrix);float hi=step(6.5,zf),y0=hi*3.2;
 float hx=min(vWp.x-b.x,b.z-vWp.x)-.1,hz=min(vWp.z-b.y,b.w-vWp.z)-.1,hy=vWp.y-y0;
 float ao=mix(1.,.66+.34*smoothstep(-.05,.8,hx),1.-abs(n.x))*mix(1.,.66+.34*smoothstep(-.05,.8,hz),1.-abs(n.z))*mix(1.,.72+.28*smoothstep(0.,.7,hy),1.-abs(n.y));
 float cv=mix(uCover.x,uCover.y,hi);
 reflectedLight.indirectDiffuse*=vec3(1.04,1.01,.97)*(ao*mix(1.,.5,cv));reflectedLight.indirectSpecular*=ao*mix(1.,.4,cv);
 vec2 c=.5*(b.xy+b.zw),s=.25*(b.zw-b.xy);s*=s.x>s.y?vec2(1.,0.):vec2(0.,1.);
 vec3 L1=vec3(c.x-s.x,y0+2.72,c.y-s.y)-vWp,L2=vec3(c.x+s.x,y0+2.72,c.y+s.y)-vWp;vec2 d2=vec2(dot(L1,L1),dot(L2,L2)),nl=max(vec2(dot(n,L1),dot(n,L2))/sqrt(d2)*.8+.2,0.)*5.2/(1.6+d2);
 reflectedLight.indirectDiffuse+=BRDF_Lambert(material.diffuseColor)*uWarm*(uRI[int(zf+.5)]*(.42+nl.x+nl.y)*ao);
}}`;

function roomLit<T extends THREE.MeshStandardMaterial>(m: T, lamp = false): T {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRI: U.uRI, uCover: U.uCover, uWarm: U.uWarm });
    s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      {vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vWp=(modelMatrix*wq).xyz;}`);
    s.fragmentShader = ROOM_HEAD + s.fragmentShader.replace('#include <lights_fragment_end>', ROOM_LIGHT);
    if (lamp) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '{vec4 zb;float zl=zoneAt(vWp,zb);totalEmissiveRadiance=zl<0.?vec3(0.):diffuseColor.rgb*uWarm*(uRI[int(zl+.5)]*1.5);}');
  };
  m.customProgramCacheKey = () => lamp ? 'room-lamp' : 'room';
  return m;
}

/* ---------- materials: few of them, coloured per vertex so furniture merges ---------- */
export type MatName = 'matte' | 'satin' | 'gloss' | 'metal' | 'plaster' | 'rose' | 'wood' | 'oak' | 'tile' | 'floor' | 'block' | 'panel' | 'cloth' | 'paving' | 'turf'
  | 'glass' | 'frost' | 'mirror' | 'mesh' | 'leaf' | 'blob' | 'art' | 'lamp' | 'bark';
export const M = {} as Record<MatName, THREE.Material>;
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });

export async function makeMaterials(tex: { bark: THREE.Texture; barkN: THREE.Texture; barkR: THREE.Texture; ash: THREE.Texture }, atlas: THREE.Texture, tick: () => Promise<void>) {
  M.matte = roomLit(std({ roughness: .86 }));
  M.satin = roomLit(std({ roughness: .42 }));
  M.gloss = roomLit(std({ roughness: .14 }));
  M.metal = roomLit(std({ roughness: .3, metalness: 1 }));
  for (const n of ['plaster', 'rose', 'wood', 'oak', 'tile', 'floor', 'block', 'panel', 'cloth', 'paving', 'turf'] as TexName[]) {
    const m = std({ ...buildTexture(n, small), roughness: 1 });
    if (n === 'cloth') m.side = THREE.DoubleSide;
    M[n] = roomLit(m);
    await tick();
  }
  M.glass = std({ color: '#a9c6cf', roughness: .04, metalness: .1, transparent: true, opacity: .16, depthWrite: false, forceSinglePass: true, envMapIntensity: 1.7, side: THREE.DoubleSide });
  M.frost = roomLit(std({ color: '#e4eef0', roughness: .5, transparent: true, opacity: .82, forceSinglePass: true, side: THREE.DoubleSide }));
  M.mirror = roomLit(std({ color: '#e3edf1', roughness: .08, metalness: .45, emissive: '#a9c6d6', emissiveIntensity: .3 }));
  M.art = roomLit(std({ map: atlas, roughness: .6, alphaTest: .5, side: THREE.DoubleSide }));
  M.lamp = roomLit(std({ roughness: .5 }), true);
  M.bark = roomLit(std({ map: tex.bark, normalMap: tex.barkN, roughnessMap: tex.barkR, normalScale: new THREE.Vector2(1.4, 1.4), color: '#e6d6c4' }));
  M.leaf = roomLit(std({ map: tex.ash, roughness: .62, side: THREE.DoubleSide, alphaTest: .38 }));
  { // mesh fabric of the office chairs
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!;
    g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .85;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(i * 16 + 4, j * 16 + 4, 9, 9);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 70); t.anisotropy = 4;
    M.mesh = roomLit(std({ map: t, transparent: true, forceSinglePass: true, roughness: .8, side: THREE.DoubleSide }));
  }
  { // soft contact shadow
    const N = 64, d = new Uint8Array(N * N * 4), f = (q: number) => { const e = Math.min(1, Math.max(0, (1 - Math.abs(q * 2 - 1)) / .42)); return e * e * (3 - 2 * e); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d.set([16, 14, 12, 255 * f((x + .5) / N) * f((y + .5) / N)], (y * N + x) * 4);
    const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    M.blob = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
}
/** A one-off material that still receives the room light. */
export const own = (o: THREE.MeshStandardMaterialParameters) => roomLit(new THREE.MeshStandardMaterial(o));

/* ---------- geometry ---------- */
const NOCAST = new Set<MatName>(['glass', 'blob', 'art', 'lamp', 'frost', 'mesh']);
const boxCache = new Map<string, THREE.BufferGeometry>();
/** Box with a rounded-looking edge: 24 vertices, 44 triangles. Texture runs along the longest side. */
export function bevel(w: number, h: number, d: number, r = .012): THREE.BufferGeometry {
  r = Math.min(r, w * .45, h * .45, d * .45);
  const key = [w, h, d, r].map(n => n.toFixed(4)).join();
  const hit = boxCache.get(key); if (hit) return hit;
  const H = [w / 2, h / 2, d / 2], P: number[] = [], N: number[] = [], T: number[] = [], I: number[] = [];
  const id = (a: number, s: number, u: number, v: number) => (a * 2 + (s > 0 ? 1 : 0)) * 4 + (u > 0 ? 2 : 0) + (v > 0 ? 1 : 0);
  const long = H.indexOf(Math.max(...H));
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, p = [0, 0, 0], n = [0, 0, 0];
    p[a] = s * H[a]; p[b] = u * (H[b] - r); p[c] = v * (H[c] - r); n[a] = s; P.push(...p); N.push(...n);
    const vv = a === long || c === long ? c : b, uu = vv === b ? c : b; T.push(p[uu] + H[uu] * 3.7, p[vv] + H[vv] * 2.3);
  }
  const A = V(), B = V(), C = V(), n = V(), m = V();
  const tri = (i: number, j: number, k: number) => {
    A.fromArray(P, i * 3); B.fromArray(P, j * 3); C.fromArray(P, k * 3); n.copy(B).sub(A).cross(C.clone().sub(A));
    m.fromArray(N, i * 3); for (const q of [j, k]) { m.x += N[q * 3]; m.y += N[q * 3 + 1]; m.z += N[q * 3 + 2]; }
    if (n.dot(m) < 0) I.push(i, k, j); else I.push(i, j, k);
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) for (const s of S) { tri(id(a, s, -1, -1), id(a, s, 1, -1), id(a, s, 1, 1)); tri(id(a, s, -1, -1), id(a, s, 1, 1), id(a, s, -1, 1)); }
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3; for (const sa of S) for (const sb of S) { // edge between face a and face b, running along c
    const p0 = id(a, sa, sb, -1), p1 = id(a, sa, sb, 1), q0 = id(b, sb, -1, sa), q1 = id(b, sb, 1, sa); tri(p0, p1, q1); tri(p0, q1, q0); } }
  for (const x of S) for (const y of S) for (const z of S) tri(id(0, x, y, z), id(1, y, z, x), id(2, z, x, y));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
  boxCache.set(key, g); return g;
}
export function sheet(fn: (u: number, v: number) => THREE.Vector3, nu: number, nv: number) {
  const P: number[] = [], T: number[] = [], I: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); P.push(p.x, p.y, p.z); T.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const colCache = new Map<string, THREE.Color>();
const col = (c: string) => { let k = colCache.get(c); if (!k) colCache.set(c, k = new THREE.Color(c)); return k; };
const cylGeo = new Map<string, THREE.BufferGeometry>();

export type UV = 'keep' | 'world';
export type Slot = [u0: number, v0: number, u1: number, v1: number];

/** Collects shapes for one movable group, then merges them into one mesh per material. */
export class Kit {
  readonly bins = new Map<MatName, THREE.BufferGeometry[]>();
  private m = new THREE.Matrix4();
  constructor(readonly group: THREE.Object3D = new THREE.Group()) {}

  /** Run fn with the origin moved to x,y,z and turned by ry. */
  at(x: number, y: number, z: number, ry: number, fn: () => void, s = 1) {
    const keep = this.m.clone();
    this.m.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(s, s, s)));
    fn(); this.m.copy(keep);
  }
  tilt(x: number, y: number, z: number, rx: number, ry: number, rz: number, fn: () => void) {
    const keep = this.m.clone();
    this.m.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)));
    fn(); this.m.copy(keep);
  }
  add(mat: MatName, src: THREE.BufferGeometry, color = '#ffffff', uv: UV = 'keep', alpha = 1) {
    const g = src.clone();
    for (const k in g.attributes) if (!/^(position|normal|uv)$/.test(k)) g.deleteAttribute(k);
    g.applyMatrix4(this.m);
    const p = g.attributes.position, n = g.attributes.normal, N = p.count;
    if (uv === 'world' || !g.attributes.uv) {
      const a = new Float32Array(N * 2);
      for (let i = 0; i < N; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (ay > ax && ay > az) { a[i * 2] = x; a[i * 2 + 1] = z; } else { a[i * 2] = ax > az ? z : x; a[i * 2 + 1] = y; }
      }
      g.setAttribute('uv', new THREE.BufferAttribute(a, 2));
    }
    const c = col(color), k = new Uint16Array(N * 4), q = [c.r, c.g, c.b, alpha].map(v => Math.round(Math.min(1, v) * 65535));
    for (let i = 0; i < N; i++) k.set(q, i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(k, 4, true));
    if (!g.index) g.setIndex(Array.from({ length: N }, (_, i) => i));
    let b = this.bins.get(mat); if (!b) this.bins.set(mat, b = []); b.push(g);
  }
  /** Bevelled box standing on y. */
  box(mat: MatName, color: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, r = .012) { this.add(mat, bevel(w, h, d, r).clone().translate(x, y + h / 2, z), color); }
  /** Plain box with textures laid out in world metres: walls, slabs. */
  slab(mat: MatName, color: string, w: number, h: number, d: number, x = 0, y = 0, z = 0) { this.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color, 'world'); }
  /** Cheap plain box for tiny things such as books. */
  bit(mat: MatName, color: string, w: number, h: number, d: number, x = 0, y = 0, z = 0) { this.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color); }
  cyl(mat: MatName, color: string, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, n = 10) {
    const l = a.distanceTo(b), key = [l, r0, r1, n].map(v => v.toFixed(4)).join(); let g = cylGeo.get(key);
    if (!g) { g = new THREE.CylinderGeometry(r1, r0, l, n, 1).translate(0, l / 2, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r0 * 6)) * 1.1, uv.getY(i) * l); cylGeo.set(key, g); }
    this.add(mat, g.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())).translate(a.x, a.y, a.z), color);
  }
  post(mat: MatName, color: string, x: number, y: number, z: number, h: number, r: number, r1 = r, n = 10) { this.cyl(mat, color, V(x, y, z), V(x, y + h, z), r, r1, n); }
  ball(mat: MatName, color: string, x: number, y: number, z: number, r: number, sy = 1, n = 14) { this.add(mat, new THREE.SphereGeometry(r, n, Math.max(6, n >> 1)).scale(1, sy, 1).translate(x, y, z), color); }
  tube(mat: MatName, color: string, pts: number[][], r: number, seg = 20, rad = 6, closed = false) { this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2])), closed, 'catmullrom', .3), seg, r, rad, closed), color); }
  lathe(mat: MatName, color: string, pts: number[][], x = 0, y = 0, z = 0, n = 20) { this.add(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n).translate(x, y, z), color); }
  /** Picture from the drawing atlas, facing +z, centred on x,y. */
  art(s: Slot, w: number, h: number, x = 0, y = 0, z = 0, mat: MatName = 'art') {
    const g = new THREE.PlaneGeometry(w, h).translate(x, y, z), uv = g.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, s[0] + (s[2] - s[0]) * uv.getX(i), s[1] + (s[3] - s[1]) * uv.getY(i));
    this.add(mat, g);
  }
  /** Soft contact shadow on the floor under furniture of size w x d. */
  blob(w: number, d: number, x = 0, z = 0, k = .55, y = .006) { this.add('blob', new THREE.PlaneGeometry(w * 1.35 + .12, d * 1.35 + .12).rotateX(-Math.PI / 2).translate(x, y, z), '#ffffff', 'keep', k * .78); }

  flush(dy = 0): THREE.Object3D {
    for (const [name, list] of this.bins) {
      const g = mergeGeometries(list); if (dy) g.translate(0, dy, 0);
      const o = new THREE.Mesh(g, M[name]); o.name = name;
      o.castShadow = !NOCAST.has(name); o.receiveShadow = name !== 'blob' && name !== 'glass';
      if (name === 'blob') o.renderOrder = 1; if (name === 'glass' || name === 'frost') o.renderOrder = 3;
      this.group.add(o); list.forEach(q => q.dispose());
    }
    this.bins.clear(); return this.group;
  }
}

/* ---------- instancing ---------- */
const O = new THREE.Object3D();
export const pose = (x: number, y: number, z: number, s: number | [number, number, number] = 1, rx = 0, ry = 0, rz = 0) => {
  O.position.set(x, y, z); O.rotation.set(rx, ry, rz); if (typeof s === 'number') O.scale.setScalar(s); else O.scale.set(...s); O.updateMatrix(); return O.matrix.clone();
};
export const between = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  O.position.copy(a).lerp(b, .5); O.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); O.scale.set(r, a.distanceTo(b), r); O.updateMatrix(); return O.matrix.clone();
};
export function many(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, list: THREE.Matrix4[], o: { cast?: boolean; receive?: boolean; colors?: (i: number) => string } = {}) {
  const k = new THREE.InstancedMesh(geo, m, list.length); list.forEach((x, i) => k.setMatrixAt(i, x));
  if (o.colors) list.forEach((_, i) => k.setColorAt(i, col(o.colors!(i))));
  k.castShadow = o.cast !== false; k.receiveShadow = o.receive !== false; parent.add(k); return k;
}
