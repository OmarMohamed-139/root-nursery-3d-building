// Everything drawn on walls and screens. All of it is original drawing in code: no photos and no people.
import * as THREE from 'three';
import { BRAND, small, type Slot } from './kit';

type G = CanvasRenderingContext2D;
const SIZE = 2048, F = small ? .5 : 1;
const cv = document.createElement('canvas'); cv.width = cv.height = SIZE * F;
const ctx = cv.getContext('2d')!; ctx.scale(F, F);
export const atlas = new THREE.CanvasTexture(cv);
atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8;

let px = 4, py = 4, row = 0;
function slot(w: number, h: number, draw: (g: G) => void): Slot {
  if (px + w + 4 > SIZE) { px = 4; py += row + 6; row = 0; }
  const x = px, y = py; px += w + 6; row = Math.max(row, h);
  ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); draw(ctx); ctx.restore();
  return [(x + 1) / SIZE, 1 - (y + h - 1) / SIZE, (x + w - 1) / SIZE, 1 - (y + 1) / SIZE];
}
export const FONT = 'Cairo, Tahoma, sans-serif', HAND = '"Comic Sans MS", "Segoe Print", Cairo, sans-serif';
const text = (g: G, s: string, x: number, y: number, size: number, color: string, font = FONT, weight = 800, align: CanvasTextAlign = 'center') => {
  g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
};
const rrect = (g: G, x: number, y: number, w: number, h: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const disc = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

/* ---------- small pictures, drawn in a 100 x 100 box ---------- */
const PIC: Record<string, (g: G) => void> = {
  sun: g => { g.strokeStyle = '#f2a51f'; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.moveTo(50 + Math.cos(a) * 32, 50 + Math.sin(a) * 32); g.lineTo(50 + Math.cos(a) * 43, 50 + Math.sin(a) * 43); g.stroke(); } disc(g, 50, 50, 24, '#f8c63a'); },
  apple: g => { disc(g, 40, 56, 24, '#cf3342'); disc(g, 60, 56, 24, '#cf3342'); g.strokeStyle = '#6b4526'; g.lineWidth = 5; g.beginPath(); g.moveTo(50, 40); g.quadraticCurveTo(50, 24, 57, 17); g.stroke(); g.fillStyle = '#2f8f5b'; g.beginPath(); g.ellipse(68, 24, 13, 6, -.5, 0, 7); g.fill(); },
  tree: g => { rrect(g, 45, 52, 10, 38, 3, '#8a5a34'); disc(g, 50, 38, 24, '#2f8f5b'); disc(g, 32, 48, 16, '#3aa36a'); disc(g, 68, 48, 16, '#3aa36a'); },
  fish: g => { g.fillStyle = '#2f77c8'; g.beginPath(); g.ellipse(45, 50, 30, 19, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(68, 50); g.lineTo(92, 32); g.lineTo(92, 68); g.fill(); disc(g, 30, 45, 4, '#fff'); disc(g, 30, 45, 2, '#122'); },
  star: g => { g.fillStyle = '#f2b632'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.571 + i * .6283, r = i % 2 ? 17 : 40; g.lineTo(50 + Math.cos(a) * r, 52 + Math.sin(a) * r); } g.fill(); },
  boat: g => { g.fillStyle = '#c93240'; g.beginPath(); g.moveTo(14, 62); g.lineTo(86, 62); g.lineTo(72, 84); g.lineTo(28, 84); g.fill(); g.fillStyle = '#2f6fd0'; g.beginPath(); g.moveTo(52, 14); g.lineTo(52, 57); g.lineTo(84, 57); g.fill(); g.fillStyle = '#f2b632'; g.beginPath(); g.moveTo(46, 22); g.lineTo(46, 57); g.lineTo(20, 57); g.fill(); },
  flower: g => { rrect(g, 47, 50, 6, 42, 3, '#2f8f5b'); for (let i = 0; i < 6; i++) disc(g, 50 + Math.cos(i * 1.047) * 17, 38 + Math.sin(i * 1.047) * 17, 11, '#e77aa0'); disc(g, 50, 38, 10, '#f8c63a'); },
  leaf: g => { g.fillStyle = '#1f8a6d'; g.beginPath(); g.moveTo(20, 82); g.quadraticCurveTo(12, 28, 82, 16); g.quadraticCurveTo(86, 78, 20, 82); g.fill(); g.strokeStyle = '#cfeadd'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 82); g.quadraticCurveTo(44, 52, 74, 26); g.stroke(); },
  hands: g => { rrect(g, 30, 18, 14, 34, 7, '#7fc4e8'); disc(g, 37, 20, 7, '#bfe4f6'); for (const [x, y, r] of [[60, 34, 10], [72, 52, 13], [52, 60, 16], [34, 66, 9], [66, 74, 9]]) { disc(g, x, y, r, 'rgba(98,176,226,.55)'); disc(g, x - r * .3, y - r * .3, r * .25, '#fff'); } },
  book: g => { g.fillStyle = '#2f6fd0'; g.beginPath(); g.moveTo(50, 30); g.quadraticCurveTo(30, 18, 10, 28); g.lineTo(10, 78); g.quadraticCurveTo(30, 68, 50, 80); g.quadraticCurveTo(70, 68, 90, 78); g.lineTo(90, 28); g.quadraticCurveTo(70, 18, 50, 30); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(50, 32); g.lineTo(50, 76); g.stroke(); for (const y of [40, 50, 60]) { g.beginPath(); g.moveTo(18, y); g.lineTo(42, y + 2); g.moveTo(58, y + 2); g.lineTo(82, y); g.stroke(); } },
  house: g => { rrect(g, 24, 46, 52, 40, 2, '#f3dfb8'); g.fillStyle = '#c93240'; g.beginPath(); g.moveTo(50, 14); g.lineTo(86, 48); g.lineTo(14, 48); g.fill(); rrect(g, 43, 62, 14, 24, 2, '#7a4b2a'); },
  ball: g => { disc(g, 50, 52, 32, '#fff'); for (let i = 0; i < 6; i++) { g.fillStyle = ['#c93240', '#fff', '#2f6fd0', '#fff', '#f2b632', '#fff'][i]; g.beginPath(); g.moveTo(50, 52); g.arc(50, 52, 32, i * 1.047, i * 1.047 + 1.047); g.fill(); } disc(g, 50, 52, 7, '#fff'); },
};
const pic = (g: G, n: string, x: number, y: number, s: number) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); PIC[n](g); g.restore(); };

export interface Art {
  rules: Slot; days: Slot[]; posters: Slot[]; frieze: Slot; numbers: Slot; calendar: Slot; clock: Slot; quote: Slot; logo: Slot; keys: Slot; wash: Slot[]; paint: Slot[]; map: Slot; notice: Slot;
  sign: Record<string, Slot>; blocks: Slot[]; hop: Slot; plate: Slot; menu: Slot; laptop: Slot;
}
export let ART: Art;
/** Must run after the page font has loaded. */
export function drawArt(logo: HTMLImageElement): Art {
  const DAYS: [string, string, string][] = [['Sunday', '#8fd0a0', '#e9c63a'], ['Saturday', '#e2502c', '#f08fb8'], ['Wednesday', '#8f80bd', '#e9c63a'], ['Thursday', '#55b4c8', '#d7a3dc'], ['Friday', '#efd86a', '#d7a3dc'], ['Tuesday', '#e2502c', '#f08fb8'], ['Monday', '#cf6d95', '#8d5fc0']];
  const days = DAYS.map(([d, c, rib]) => slot(150, 270, g => {
    g.strokeStyle = rib; g.lineWidth = 5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(75, 168); for (let i = 1; i < 12; i++) g.lineTo(75 + (k - 1) * 9 + Math.sin(i * 1.4 + k * 2) * 7, 168 + i * (6.5 + k)); g.stroke(); }
    g.fillStyle = c; g.strokeStyle = '#22252b'; g.lineWidth = 3; g.beginPath(); g.moveTo(75, 164); g.bezierCurveTo(20, 130, 6, 90, 8, 66); g.bezierCurveTo(10, 28, 42, 6, 75, 6); g.bezierCurveTo(108, 6, 140, 28, 142, 66); g.bezierCurveTo(144, 90, 130, 130, 75, 164); g.fill(); g.stroke();
    rrect(g, 64, 160, 22, 12, 3, rib); text(g, d, 75, 78, d.length > 7 ? 25 : 30, '#20303a', HAND, 700);
  }));
  const rules = slot(300, 520, g => {
    g.fillStyle = '#f4efcf'; g.fillRect(0, 70, 300, 450); g.strokeStyle = '#2e8b5c'; g.lineWidth = 7; g.strokeRect(6, 76, 288, 438);
    rrect(g, 8, 0, 284, 108, 14, '#fff'); 'CLASSROOM'.split('').forEach((c, i) => text(g, c, 34 + i * 29, 32, 34, BRAND[[2, 3, 0, 1, 4, 5, 2, 3, 1][i]])); 'RULES'.split('').forEach((c, i) => text(g, c, 92 + i * 29, 68, 36, ['#6b4bb0', '#2f6fd0', '#1f8a6d', '#f08a24', '#c93240'][i])); pic(g, 'star', 22, 48, 42); pic(g, 'star', 236, 48, 42);
    [['نكون لطفاء', '#f3c9a0', 'flower'], ['نستمع جيداً', '#a9d3ee', 'book'], ['نرفع أيدينا', '#b4e0be', 'star'], ['نحترم بعضنا', '#f6bdc6', 'sun'], ['نحافظ على النظافة', '#cdbcea', 'hands']].forEach(([t, c, p], i) => { const y = 126 + i * 76; rrect(g, 34, y, 232, 64, 10, c); disc(g, 246, y + 14, 12, '#fff'); text(g, String(i + 1), 246, y + 15, 17, '#1a2f55'); text(g, t, 158, y + 36, t.length > 13 ? 19 : 23, '#1a2f55'); pic(g, p, 40, y + 6, 52); });
  });
  const posters = ([['apple', 'تفاحة', 'Apple', '#fdeee6', '#c93240'], ['sun', 'شمس', 'Sun', '#fff6d8', '#f08a24'], ['tree', 'شجرة', 'Tree', '#e8f5ea', '#1f8a6d'], ['fish', 'سمكة', 'Fish', '#e4f0fb', '#2f6fd0'], ['star', 'نجمة', 'Star', '#f1ebfb', '#6b4bb0'], ['boat', 'قارب', 'Boat', '#e6f4f8', '#2a8ba0'], ['flower', 'زهرة', 'Flower', '#fdebf2', '#d0567f'], ['book', 'كتاب', 'Book', '#eef2fb', '#2f4f9a'], ['house', 'بيت', 'House', '#f7f1e4', '#a5673a'], ['ball', 'كرة', 'Ball', '#eaf6f0', '#1f8a6d']] as const).map(([p, ar, en, bg, c]) => slot(190, 260, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 190, 260); g.fillStyle = bg; g.fillRect(12, 12, 166, 236); g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(10, 10, 170, 240); pic(g, p, 34, 28, 122); text(g, ar, 95, 178, 38, c); text(g, en, 95, 220, 25, '#33415a', FONT, 700);
  }));
  const frieze = slot(1400, 90, g => { const L = [...'أبتثجحخدذرزسشصضطظعغفقكلمنهوي']; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 1400, 90); [...L].reverse().forEach((c, i) => { rrect(g, i * 50 + 3, 6, 44, 78, 9, BRAND[i % 6]); text(g, c, i * 50 + 25, 40, 36, '#fff'); }); });
  const numbers = slot(560, 90, g => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 560, 90); for (let i = 0; i < 10; i++) { disc(g, 28 + i * 56, 45, 25, BRAND[(i + 2) % 6]); text(g, String(i + 1), 28 + i * 56, 47, 28, '#fff'); } });
  const calendar = slot(200, 150, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 150); g.fillStyle = '#1f8a6d'; g.fillRect(0, 0, 200, 26); g.strokeStyle = '#c4ccd6'; g.lineWidth = 1.5; for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(8 + i * 26.3, 34); g.lineTo(8 + i * 26.3, 142); g.stroke(); } for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(8, 34 + i * 21.6); g.lineTo(192, 34 + i * 21.6); g.stroke(); } for (let i = 0; i < 30; i++) text(g, String(i + 1), 21 + (i % 7) * 26.3, 45 + Math.floor(i / 7) * 21.6, 11, '#44506a', FONT, 600); });
  const clock = slot(200, 200, g => { disc(g, 100, 100, 98, '#1c2c4a'); disc(g, 100, 100, 87, '#fffdf7'); for (let i = 1; i <= 12; i++) text(g, String(i), 100 + Math.sin(i * .5236) * 68, 102 - Math.cos(i * .5236) * 68, 23, '#1c2c4a'); g.lineCap = 'round'; g.strokeStyle = '#1c2c4a'; g.lineWidth = 7; g.beginPath(); g.moveTo(100, 100); g.lineTo(70, 74); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(100, 100); g.lineTo(118, 42); g.stroke(); disc(g, 100, 100, 6, '#c93240'); });
  const quote = slot(380, 300, g => { g.fillStyle = '#5f1219'; g.fillRect(0, 0, 380, 300); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 2 ? 20 : 150},10,16,.22)`; g.fillRect((i * 73) % 380, (i * 47) % 300, 20 + i % 40, 14 + i % 22); } ['الجذور الراسخة', 'لا تخشى', 'تقلبات الفصول'].forEach((s, i) => text(g, s, 190, 72 + i * 78, 46, '#fdf6ea', '"Aref Ruqaa", "Segoe UI", Cairo, serif', 700)); });
  const logoS = slot(600, 230, g => g.drawImage(logo, 0, 2, 600, 226));
  const keys = slot(256, 96, g => { g.fillStyle = '#262a31'; g.fillRect(0, 0, 256, 96); for (let r = 0; r < 5; r++) for (let i = 0; i < 15; i++) if (!(r === 4 && i > 3 && i < 10)) rrect(g, 5 + i * 16.6, 5 + r * 17.6, 14, 14.6, 3, '#4a505a'); rrect(g, 71, 75, 98, 14.6, 3, '#4a505a'); });
  const wash = [['نغسل أيدينا', 'Wash your hands', 'hands', '#2a8ba0'], ['نحافظ على الماء', 'Save water', 'leaf', '#1f8a6d']].map(([ar, en, p, c]) => slot(230, 230, g => { rrect(g, 0, 0, 230, 230, 0, '#fff'); g.strokeStyle = c; g.lineWidth = 9; g.strokeRect(8, 8, 214, 214); pic(g, p, 55, 22, 120); text(g, ar, 115, 160, 29, c); text(g, en, 115, 195, 20, '#33415a', FONT, 700); }));
  const paint = Array.from({ length: 6 }, (_, k) => slot(200, 150, g => { // finger-paint sheets, shapes only
    g.fillStyle = ['#fffaf0', '#eef6fb', '#fdf1f4', '#f3f8ec', '#fff7de', '#f3effb'][k]; g.fillRect(0, 0, 200, 150); let s = k * 77 + 13; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    if (k % 3 === 0) { for (let i = 0; i < 5; i++) { g.strokeStyle = BRAND[(i + k) % 6]; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(100, 128, 34 + i * 14, Math.PI, 0); g.stroke(); } } else if (k % 3 === 1) { for (let i = 0; i < 16; i++) disc(g, 20 + r() * 160, 18 + r() * 114, 7 + r() * 13, BRAND[i % 6]); } else { pic(g, k === 2 ? 'house' : 'boat', 30, 30, 104); pic(g, 'sun', 128, 8, 58); g.fillStyle = '#58a868'; g.fillRect(0, 126, 200, 24); }
  }));
  const map = slot(420, 260, g => { g.fillStyle = '#bfe0ee'; g.fillRect(0, 0, 420, 260); const blob = (c: string, p: number[][]) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => { const n = p[(i + 1) % p.length], mx = (q[0] + n[0]) / 2, my = (q[1] + n[1]) / 2; if (i) g.quadraticCurveTo(q[0], q[1], mx, my); else g.moveTo(mx, my); }); const q = p[0], n = p[1]; g.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); g.fill(); }; blob('#8fc77f', [[30, 40], [120, 30], [140, 80], [90, 110], [60, 90]]); blob('#f2b85a', [[100, 130], [150, 140], [140, 210], [115, 235], [95, 180]]); blob('#e58c7a', [[190, 50], [240, 40], [245, 85], [200, 95]]); blob('#f0cf5c', [[190, 110], [255, 105], [265, 160], [230, 215], [205, 165]]); blob('#c79bd2', [[250, 40], [370, 35], [385, 100], [320, 140], [262, 105]]); blob('#ef9f5a', [[335, 175], [390, 170], [392, 212], [345, 215]]); g.strokeStyle = '#7a5b34'; g.lineWidth = 8; g.strokeRect(0, 0, 420, 260); });
  const notice = slot(420, 260, g => { g.fillStyle = '#c99a63'; g.fillRect(0, 0, 420, 260); for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? 'rgba(110,70,30,.25)' : 'rgba(255,230,190,.25)'; g.fillRect((i * 97) % 420, (i * 61) % 260, 3, 2); } [[20, 22, 100, 76, '#fff'], [140, 18, 84, 110, '#fff6cf'], [244, 26, 150, 84, '#e2f1fb'], [30, 122, 90, 112, '#fde4ea'], [142, 148, 120, 88, '#e6f5e8'], [284, 130, 104, 104, '#fff']].forEach(([x, y, w, h, c], i) => { g.fillStyle = 'rgba(60,30,10,.25)'; g.fillRect(+x + 3, +y + 4, +w, +h); g.fillStyle = c as string; g.fillRect(+x, +y, +w, +h); disc(g, +x + +w / 2, +y + 6, 5, BRAND[i]); pic(g, ['leaf', 'sun', 'tree', 'flower', 'book', 'star'][i], +x + +w / 2 - 24, +y + 16, 48); g.fillStyle = 'rgba(40,60,90,.35)'; for (let k = 0; k < 2; k++) g.fillRect(+x + 14, +y + +h - 20 + k * 8, +w - 28 - k * 18, 3); }); g.strokeStyle = '#8a5a30'; g.lineWidth = 12; g.strokeRect(0, 0, 420, 260); });
  const sign: Record<string, Slot> = {};
  for (const [id, ar, en, c] of [['class1', 'الصف 1', 'Classroom 1', '#c93240'], ['class2', 'الصف 2', 'Classroom 2', '#1f8a6d'], ['bath', 'دورات المياه', 'Bathrooms', '#2a8ba0'], ['office', 'مكتب الإدارة', 'Director', '#0a1f44'], ['foyer', 'الساحة', 'Play yard', '#3c8a3f'], ['lab', 'الحاسوب', 'Computer lab', '#2f6fd0'], ['staff', 'غرفة المعلمين', 'Staff room', '#8a5a34']]) sign[id] = slot(260, 100, g => { rrect(g, 0, 0, 260, 100, 0, c); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.strokeRect(8, 8, 244, 84); text(g, ar, 130, 38, 35, '#fff'); text(g, en, 130, 74, 21, '#fff', FONT, 600); });
  const blocks = [['ج', '#f2a51f'], ['ذ', '#1b8064'], ['و', '#c22c3b'], ['ر', '#2b63bd']].map(([c, k]) => slot(140, 140, g => { g.fillStyle = k; g.fillRect(0, 0, 140, 140); g.strokeStyle = '#fff8ea'; g.lineWidth = 6; g.strokeRect(12, 12, 116, 116); g.font = `800 82px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const q = g.measureText(c); g.fillStyle = '#fff8ea'; g.fillText(c, 70, 70 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2); }));
  const hop = slot(136, 500, g => { let m = 0; [[34], [34], [0, 68], [34], [0, 68], [34]].forEach((r, i) => r.forEach(x => { g.fillStyle = BRAND[m % 6]; g.fillRect(x + 3, 500 - (i + 1) * 80, 62, 74); m++; text(g, String(m), x + 34, 500 - (i + 1) * 80 + 38, 42, '#fff8ea'); })); });
  const plate = slot(220, 70, g => { g.fillStyle = '#c08a4e'; g.fillRect(0, 0, 220, 70); g.strokeStyle = '#7a4b22'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 8 + i * 12); g.bezierCurveTo(70, i * 14, 150, 20 + i * 9, 220, 6 + i * 12); g.globalAlpha = .25; g.stroke(); g.globalAlpha = 1; } text(g, 'مكتب الإدارة', 110, 36, 32, '#4a2a10'); });
  const menu = slot(200, 260, g => { g.fillStyle = '#22352f'; g.fillRect(0, 0, 200, 260); g.strokeStyle = '#a8713f'; g.lineWidth = 12; g.strokeRect(0, 0, 200, 260); text(g, 'ركن الشاي', 100, 46, 30, '#fdf3dc'); pic(g, 'leaf', 60, 78, 80); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(44, 190 + i * 18); g.lineTo(156 - i * 22, 190 + i * 18); g.stroke(); } });
  const laptop = slot(180, 120, g => { g.fillStyle = '#1a1d22'; g.fillRect(0, 0, 180, 120); [['star', 14, 14], ['sun', 66, 8], ['flower', 118, 18], ['leaf', 24, 64], ['ball', 78, 62], ['fish', 124, 68]].forEach(([p, x, y]) => pic(g, p as string, +x, +y, 44)); });
  atlas.needsUpdate = true;
  return ART = { rules, days, posters, frieze, numbers, calendar, clock, quote, logo: logoS, keys, wash, paint, map, notice, sign, blocks, hop, plate, menu, laptop };
}

/* ---------- what the screens show ---------- */
function screen(w: number, h: number, draw: (g: G) => void) {
  const c = document.createElement('canvas'), k = small ? .6 : 1; c.width = w * k; c.height = h * k; const g = c.getContext('2d')!; g.scale(k, k); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const lessonScreen = (n: 1 | 2) => screen(1024, 576, g => {
  const c = n === 1 ? ['#23a455', '#c9f07a'] : ['#2a6fc0', '#9fd8f2'], bg = g.createLinearGradient(0, 0, 1024, 576); bg.addColorStop(0, c[0]); bg.addColorStop(1, c[1]); g.fillStyle = bg; g.fillRect(0, 0, 1024, 576);
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 24; g.fillStyle = '#fff'; g.fillRect(92, 40, 840, 496); g.shadowBlur = 0; const fold = g.createLinearGradient(470, 0, 556, 0); fold.addColorStop(0, 'rgba(60,60,80,0)'); fold.addColorStop(.5, 'rgba(60,60,80,.22)'); fold.addColorStop(1, 'rgba(60,60,80,0)'); g.fillStyle = fold; g.fillRect(470, 40, 86, 496);
  BRAND.forEach((b, i) => { g.fillStyle = b; g.fillRect(932, 60 + i * 62, 26, 54); });
  if (n === 1) {
    text(g, 'حروفنا الجميلة', 300, 84, 34, '#1a7a50'); [['أ', 'apple'], ['ب', 'house'], ['س', 'fish'], ['ش', 'sun']].forEach(([l, p], i) => { const x = 122 + (i % 2) * 182, y = 118 + (i >> 1) * 196; rrect(g, x, y, 164, 178, 16, ['#fdeee6', '#eaf6f0', '#e4f0fb', '#fff6d8'][i]); pic(g, p, x + 26, y + 10, 112); text(g, l, x + 82, y + 142, 52, ['#c93240', '#1f8a6d', '#2f6fd0', '#f08a24'][i]); });
    text(g, 'Listen and point', 728, 84, 29, '#1a4b8a'); ['Aa', 'Bb', 'Cc', 'Dd'].forEach((l, i) => { const x = 566 + (i % 2) * 176, y = 118 + (i >> 1) * 130; rrect(g, x, y, 158, 114, 16, BRAND[(i + 2) % 6]); text(g, l, x + 79, y + 60, 60, '#fff'); }); [1, 2, 3, 4, 5].forEach((q, i) => { disc(g, 598 + i * 66, 440, 26, BRAND[i]); text(g, String(q), 598 + i * 66, 443, 30, '#fff'); });
  } else {
    text(g, 'نعدّ ونلوّن', 300, 84, 36, '#1a4b8a'); [3, 5, 2].forEach((q, r) => { rrect(g, 116, 116 + r * 134, 356, 120, 16, ['#fff6d8', '#eaf6f0', '#fdebf2'][r]); text(g, String(q), 432, 178 + r * 134, 62, BRAND[r + 1]); for (let i = 0; i < q; i++) pic(g, ['star', 'leaf', 'flower'][r], 124 + i * 55, 148 + r * 134, 56); });
    text(g, 'Shapes', 728, 84, 32, '#1a7a50'); disc(g, 640, 200, 62, '#c93240'); rrect(g, 752, 138, 124, 124, 8, '#2f6fd0'); g.fillStyle = '#f2b632'; g.beginPath(); g.moveTo(640, 320); g.lineTo(704, 436); g.lineTo(576, 436); g.fill(); g.save(); g.translate(752, 316); g.scale(1.25, 1.25); PIC.star(g); g.restore();
  }
});
export const welcomeScreen = (logo: HTMLImageElement) => screen(1024, 576, g => { g.fillStyle = '#fdfaf3'; g.fillRect(0, 0, 1024, 576); BRAND.forEach((b, i) => { g.fillStyle = b; g.fillRect(i * 171, 548, 171, 28); }); g.drawImage(logo, 262, 70, 500, 188); text(g, 'أهلاً وسهلاً', 512, 342, 84, '#0a1f44'); text(g, 'Welcome', 512, 440, 54, '#a9762b', FONT, 700); });
export const teacherScreen = () => screen(1024, 576, g => { g.fillStyle = '#0f2a54'; g.fillRect(0, 0, 1024, 576); text(g, 'نرسم بالفأرة', 512, 70, 50, '#fff'); rrect(g, 90, 120, 844, 400, 22, '#fff'); BRAND.forEach((b, i) => rrect(g, 112, 142 + i * 60, 48, 48, 10, b)); pic(g, 'house', 230, 210, 260); pic(g, 'tree', 480, 190, 280); pic(g, 'sun', 740, 130, 160); g.fillStyle = '#5cb86a'; g.fillRect(190, 448, 724, 52); });
export const labScreen = () => screen(512, 320, g => { g.fillStyle = '#e9f4fd'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#2f6fd0'; g.fillRect(0, 0, 512, 40); BRAND.forEach((b, i) => rrect(g, 14, 54 + i * 42, 34, 34, 8, b)); pic(g, 'fish', 90, 80, 160); pic(g, 'boat', 280, 70, 180); g.fillStyle = '#7cc0ea'; g.fillRect(66, 238, 446, 82); });
export const officeScreen = () => screen(512, 320, g => { const b = g.createLinearGradient(0, 0, 512, 320); b.addColorStop(0, '#0a1f44'); b.addColorStop(1, '#2d5f94'); g.fillStyle = b; g.fillRect(0, 0, 512, 320); rrect(g, 60, 40, 392, 226, 8, '#fff'); g.fillStyle = '#c8963e'; g.fillRect(60, 40, 392, 26); for (let i = 0; i < 6; i++) { rrect(g, 80, 84 + i * 28, 40, 16, 4, BRAND[i]); rrect(g, 134, 86 + i * 28, 280 - (i * 37) % 120, 11, 4, '#ccd5e2'); } g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 296, 512, 24); });
/** Striped "zebra" roller blind, one repeat of the pattern. */
export const blindTexture = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d')!; g.fillStyle = 'rgba(214,220,222,.42)'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#4b5057'; g.fillRect(0, 12, 128, 40); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(20,22,26,.28)' : 'rgba(190,196,204,.16)'; g.fillRect((i * 37) % 128, 12 + (i * 23) % 40, 18, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
