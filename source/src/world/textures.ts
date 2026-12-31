// PBR texture sets generated in code (albedo + normal + roughness, all tileable).
// Paving, plaster, rose cladding, wood and turf come from the nursery's own 3D exterior; the indoor sets are new.
import * as THREE from 'three';

export interface PbrSet { map: THREE.DataTexture; normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture }
type Texel = [height: number, r: number, g: number, b: number, rough: number];

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(u: number, v: number, px: number, py: number, s: number) {
  const x = u * px, y = v * py, xi = Math.floor(x), yi = Math.floor(y);
  let a = x - xi, b = y - yi;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  const w = (n: number, m: number) => ((n % m) + m) % m, X = w(xi, px), Y = w(yi, py), X1 = w(xi + 1, px), Y1 = w(yi + 1, py);
  return (hash(X, Y, s) * (1 - a) + hash(X1, Y, s) * a) * (1 - b) + (hash(X, Y1, s) * (1 - a) + hash(X1, Y1, s) * a) * b;
}
function fbm(u: number, v: number, px: number, py: number, s: number, oct = 4) {
  let r = 0, amp = .5, t = 0;
  for (let i = 0; i < oct; i++) { r += amp * noise(u, v, px << i, py << i, s + i); t += amp; amp *= .5; }
  return r / t;
}
const sm = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function make(N: number, bump: number, metres: number, fn: (u: number, v: number) => Texel): PbrSet {
  const H = new Float32Array(N * N), A = new Uint8Array(N * N * 4), R = new Uint8Array(N * N * 4), M = new Uint8Array(N * N * 4);
  const by = (c: number) => Math.min(255, Math.max(0, c * 255));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, [h, r, g, b, ro] = fn(x / N, y / N);
    H[i] = h;
    A[i * 4] = by(r); A[i * 4 + 1] = by(g); A[i * 4 + 2] = by(b); A[i * 4 + 3] = 255;
    R[i * 4] = 255; R[i * 4 + 1] = by(ro); R[i * 4 + 3] = 255;
  }
  const k = bump * N / 512;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = (a: number, b: number) => H[((b + N) % N) * N + (a + N) % N];
    const dx = (p(x - 1, y) - p(x + 1, y)) * k, dy = (p(x, y - 1) - p(x, y + 1)) * k, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    M[i] = (dx * l * .5 + .5) * 255; M[i + 1] = (dy * l * .5 + .5) * 255; M[i + 2] = (l * .5 + .5) * 255; M[i + 3] = 255;
  }
  const tex = (d: Uint8Array, srgb = false) => {
    const t = new THREE.DataTexture(d, N, N);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(1 / metres, 1 / metres); t.needsUpdate = true; return t;
  };
  return { map: tex(A, true), normalMap: tex(M), roughnessMap: tex(R) };
}

export type TexName = 'paving' | 'plaster' | 'rose' | 'wood' | 'oak' | 'turf' | 'tile' | 'floor' | 'block' | 'panel' | 'cloth';

export function buildTexture(name: TexName, lite: boolean): PbrSet {
  const N = lite ? 256 : 512;
  switch (name) {
    case 'paving': return make(N, 5, 3.2, (u, v) => {
      const n = 4, y = v * n, row = Math.floor(y), x = u * n + (row % 2) * .5, col = Math.floor(x) % n, fx = x % 1, fy = y % 1;
      const e = Math.min(fx, 1 - fx, fy, 1 - fy), j = sm(.008, .03, e), t = hash(col, row, 9), g = fbm(u, v, 8, 8, 3, 5), f = fbm(u, v, 64, 64, 5, 2);
      const c = (.7 + t * .12 + (g - .5) * .2 + (f - .5) * .1) * (.45 + .55 * j);
      return [j * (.8 + t * .15) + g * .12 + f * .06, c * 1.02, c * .97, c * .9, .62 + f * .22 + (1 - j) * .15];
    });
    case 'plaster': return make(N, 2.2, 2.4, (u, v) => {
      const g = fbm(u, v, 6, 6, 21, 5), f = fbm(u, v, 80, 80, 22, 2), c = .9 + (g - .5) * .08 + (f - .5) * .05;
      return [f * .5 + g * .3, c, c * .985, c * .955, .78 + f * .18];
    });
    case 'rose': return make(256, 6, 1.2, (u, v) => {
      const r = Math.abs(((u * 10) % 1) - .5) * 2, g = fbm(u, v, 6, 6, 31, 4), k = sm(.05, .3, r), c = .8 + (g - .5) * .16;
      return [k * .7 + g * .1, .72 * c * (.7 + .3 * k), .53 * c * (.7 + .3 * k), .52 * c * (.7 + .3 * k), .5 + g * .25];
    });
    case 'wood': return make(N, 2.5, 1.6, (u, v) => {
      const p = 6, k = Math.floor(u * p), fu = (u * p) % 1, e = sm(0, .035, Math.min(fu, 1 - fu)), w = noise(u, v, 24, 3, 41 + k), gr = fbm(u + w * .012, v, 96, 4, 42, 3), t = hash(k, 0, 7);
      const c = (.62 + t * .2 + (gr - .5) * .55) * (.4 + .6 * e);
      return [e * .8 + gr * .25, .86 * c, .56 * c, .31 * c, .42 + gr * .3];
    });
    case 'oak': return make(N, .8, 1.3, (u, v) => { // furniture board, long grain, no plank joints
      const w = fbm(u, v, 5, 2, 81, 3), gr = fbm(u + w * .03, v, 80, 3, 82, 3), fl = fbm(u, v, 160, 8, 83, 2), c = .8 + (gr - .5) * .3 + (fl - .5) * .12 + (w - .5) * .12;
      return [gr * .4, .93 * c, .72 * c, .47 * c, .4 + gr * .16];
    });
    case 'turf': return make(N, 5, 1.6, (u, v) => {
      const f = fbm(u, v, 96, 96, 61, 2), g = fbm(u, v, 6, 6, 62, 3), c = .45 + f * .6 + (g - .5) * .3;
      return [f, .36 * c, .6 * c, .22 * c, .95];
    });
    case 'tile': return make(N, 1.6, 1.2, (u, v) => { // 60 cm grey porcelain with thin grout, as in the office photo
      const x = u * 2, y = v * 2, fx = x % 1, fy = y % 1, e = Math.min(fx, 1 - fx, fy, 1 - fy), j = sm(.003, .009, e), t = hash(Math.floor(x), Math.floor(y), 12);
      const g = fbm(u, v, 4, 4, 91, 5), vein = sm(.035, 0, Math.abs(fbm(u, v, 3, 3, 95, 4) - .5)), c = (.8 + t * .025 + (g - .5) * .11 + vein * .03) * (.68 + .32 * j);
      return [j, c * 1.0, c * .985, c * .955, .3 + g * .18 + (1 - j) * .4];
    });
    case 'floor': return make(N, 1.4, 1.6, (u, v) => { // calm light parquet for the lobby
      const p = 10, k = Math.floor(u * p), fu = (u * p) % 1, vv = v * 2 + hash(k, 3, 5), seg = Math.floor(vv) % 2, fv = vv % 1, e = sm(0, .03, Math.min(fu, 1 - fu)) * sm(0, .004, Math.min(fv, 1 - fv)), t = hash(k, seg, 17), gr = fbm(u + noise(u, v, 20, 3, 61 + k) * .01, v, 90, 4, 62, 3);
      const c = (.8 + t * .13 + (gr - .5) * .22) * (.66 + .34 * e); return [e * .8 + gr * .15, .86 * c, .67 * c, .47 * c, .36 + gr * .16 + (1 - e) * .3];
    });
    case 'block': return make(N, 3, 2, (u, v) => { // painted block wall of the yard
      const n = 10, y = v * n, row = Math.floor(y), x = u * 5 + (row % 2) * .5, fx = x % 1, fy = y % 1;
      const e = Math.min(Math.min(fx, 1 - fx) * 2, Math.min(fy, 1 - fy)), j = sm(.01, .07, e), g = fbm(u, v, 5, 5, 33, 5), f = fbm(u, v, 60, 60, 36, 2), c = (.9 + (g - .5) * .1 + (f - .5) * .05) * (.9 + .1 * j);
      return [j * .5 + f * .35 + g * .2, c, c * .99, c * .97, .8 + f * .15];
    });
    case 'panel': return make(256, 5, .4, (u, v) => { // embossed little squares on the director's desk
      const n = 8, fx = Math.abs((u * n) % 1 - .5), fy = Math.abs((v * n) % 1 - .5), m = Math.max(fx, fy), ring = sm(.3, .26, m) - sm(.2, .15, m) * .7, c = 1 - ring * .08;
      return [ring, c, c, c, .42];
    });
    case 'cloth': return make(256, 3, .3, (u, v) => {
      const a = Math.sin(u * 60 * Math.PI * 2), b = Math.sin(v * 60 * Math.PI * 2), g = fbm(u, v, 4, 4, 71, 4), c = .92 + a * b * .05 + (g - .5) * .14;
      return [a * b * .3 + .5, c, c, c, .9];
    });
  }
}
