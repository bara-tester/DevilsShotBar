// 벡터 그림 도구: 색, 동물 스티커, 소주잔, 양주병, 따르는 술병. 모두 캔버스 2D 선과 면으로 그린다.
export const C = { ink: '#0f090c', night: '#1a1016', plum: '#2f1c24', plum2: '#463642', wine: '#511f32', violet: '#49286f', lilac: '#926183', mauve: '#dab9cd',
  white: '#fdf3f8', pink: '#ec93b2', hot: '#ff1f6b', green: '#0be07a', cream: '#fff09a', gold: '#f2b84b', blue: '#5b7cff', red: '#e0203a' };
/** 편마다 술 색: 본색, 밝은 색, 어두운 색 */
export const DRINK = [{ main: '#0be07a', light: '#8dffc4', dark: '#067a45', deep: '#0d3325' }, { main: '#ff1f6b', light: '#ff9abd', dark: '#9d1753', deep: '#47122b' }, { main: '#ffc933', light: '#fff3b0', dark: '#9a5f00', deep: '#4a2e05' }];   // 초록 편, 분홍 편, 역의 술(Another Round)
export const MARK = { gold: C.cream, hit: C.cream, last: C.lilac, danger: '#ffffff' };
export const TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (k) => k * k * (3 - 2 * k);

// ---- 동물 스티커. 100×100 칸. [길, 색, { m: 좌우로 한 번 더, w: 선 굵기, s: 선 색, flat: 테두리 없음 }]
const o = (x, y, r, q = r) => `M${x - r} ${y}a${r} ${q} 0 1 0 ${r * 2} 0a${r} ${q} 0 1 0 ${-r * 2} 0Z`, m = { m: 1 }, f = { flat: 1 }, mf = { m: 1, flat: 1 };
const dragon = (a, b, l) => [
  ['M50 12L30 18L12 22L19 36L3 43L16 54L2 68L18 72L13 91L35 85L50 99', b, m],
  ['M34 25C28 16 18 15 12 4C22 4 26 6 30 11L31 0C38 6 44 14 47 23Z', C.mauve, m],
  ['M50 20L36 24C25 30 21 42 28 54L25 69C27 83 40 91 50 91', a, m], ['M50 24L44 30L48 50L50 52', l, mf],
  ['M50 59C36 56 27 64 29 73C33 80 43 80 50 80', l, m], ['M27 45L45 52C42 60 31 58 27 45Z', C.cream, m], [o(38, 52, 2.8, 4), C.ink, mf], ['M23 38L46 51L46 43L28 32Z', b, m], [o(42, 67, 3, 2), C.ink, mf],
  ['M34 79L38 88L42 80Z', C.white, m], ['M30 69C17 70 11 79 14 95', null, { m: 1, w: 4.5, s: C.cream }]];
const steed = (a, b, l, mane, holy) => [
  [holy ? 'M46 9L70 0L70 10L93 11L86 26L100 40L90 50L100 70L91 77L98 99L62 99L54 40Z' : 'M46 10C70 2 88 20 92 44C96 66 98 84 98 99L62 99L54 40Z', mane],
  ['M42 18L60 18C74 30 82 56 84 99L36 99C46 86 46 76 42 67C34 72 27 76 22 83L10 83C2 78 4 66 12 56C18 44 26 28 42 18Z', a], ['M62 22C76 36 81 62 82 97L68 97C70 66 68 42 62 22Z', b, f],
  ['M12 56C21 58 27 66 24 80L22 83L10 83C2 78 4 66 12 56Z', l], ['M39 24L43 2L56 19Z', a], ['M43 67C54 62 60 56 61 45', null, { w: 3 }], [o(34, 43, 5, 6), C.white], [o(32.5, 44, 3, 4), C.ink, f], [o(12, 69, 2, 2.6), C.ink, f], ['M9 78L20 75', null, { w: 3 }],
  ...(holy ? [['M34 27C23 21 12 13 10 0C21 4 25 6 28 11L30 2C37 10 41 16 43 23Z', C.white], ['M22 83C30 81 35 77 39 73C40 87 33 93 24 99C27 91 25 87 22 83Z', mane], ['M52 70q5 6 10 0M50 84q5 6 10 0M58 56q5 6 9 0M62 78q4 5 8 0', null, { w: 2.6, s: b }]] : [['M48 10C36 16 31 25 30 36C39 33 47 27 53 18Z', mane]])];
export const EMBLEM = {
  blue: dragon('#5b7cff', '#2b2f9e', '#b9c8ff'), red: dragon('#f0304a', '#7d0f25', '#ffb08f'),
  tiger: [[o(22, 22, 15), C.white, m], [o(22, 22, 7), C.pink, mf], ['M50 14C27 14 11 30 12 51L2 59L13 62L5 75L18 74C25 89 40 94 50 94', C.white, m],
    ['M46 15L54 15L51 37L49 37Z', C.ink, f], ['M34 17L44 34L41 36L29 21Z', C.ink, mf], ['M11 46L30 53L12 55Z', C.ink, mf], ['M14 65L29 66L18 73Z', C.ink, mf],
    ['M24 46C31 39 41 43 44 53C36 58 27 55 24 46Z', C.green, m], [o(35, 49, 2.6, 4.4), C.ink, mf], ['M50 60C37 58 29 66 32 75C36 84 46 84 50 79', C.mauve, m], ['M41 58L59 58L50 68Z', C.hot], ['M40 82L43 90L46 81Z', C.white, m]],
  phoenix: [['M46 60C33 68 25 78 20 96C36 93 45 80 51 64Z', C.violet, m], ['M50 60C44 76 44 86 50 100C56 86 56 76 50 60Z', C.hot], [o(26, 88, 3.4), C.cream, mf], [o(50, 89, 3.2), C.cream, f],
    ['M50 66C30 68 14 60 10 48L1 37L10 37L1 19L13 23L13 3C28 13 41 28 47 42', C.hot, m], ['M49 60C33 58 22 46 17 24C30 31 40 40 47 48', '#ff8a4c', mf], ['M48 54C38 52 31 46 27 38C36 40 42 45 47 50', C.cream, mf],
    ['M44 16L38 2L47 11L50 0L53 11L62 2L56 16Z', C.cream], ['M50 14C38 16 38 32 41 40C37 54 42 66 50 72', '#ff8a4c', m], ['M43 25L31 31L43 35Z', C.cream], [o(47, 25, 3), C.ink, f], ['M44 48q6 5 12 0M44 56q6 5 12 0', null, { w: 2.6 }]],
  horse: steed('#b98aa6', C.lilac, C.mauve, C.plum, false), qilin: steed(C.gold, '#c98324', C.cream, C.green, true),
  mouse: [[o(23, 29, 20), C.mauve, m], [o(23, 29, 11), C.pink, mf], ['M50 24C31 25 21 42 25 59C30 77 42 89 50 92', C.mauve, m], [o(38, 55, 4.5, 6), C.ink, mf], [o(37, 53, 1.5), C.white, mf], ['M44 91L44 99L50 99', C.white, m], [o(50, 86, 6, 5), C.hot], ['M36 77L12 71M36 82L13 87', null, { m: 1, w: 3 }]],
  monkey: [[o(13, 50, 12), C.pink, m], ['M50 8C26 8 16 28 16 50C16 78 32 94 50 94', C.lilac, m], ['M50 34C41 22 23 29 26 47C18 58 22 87 50 87', C.mauve, m], [o(38, 47, 4.5, 6), C.ink, mf], [o(37, 45, 1.5), C.white, mf], [o(46, 61, 2), C.ink, mf], ['M32 69C40 79 46 79 50 79', null, { m: 1, w: 3.6 }], ['M42 10L50 -2L53 8L62 2L58 13Z', C.lilac]],
  giraffe: [['M40 20L35 6', null, { m: 1, w: 8 }], [o(34, 6, 5), C.plum2, m], ['M30 28L3 20C6 36 17 42 30 40Z', C.gold, m], ['M50 14C33 14 27 28 32 45L29 73C30 89 40 97 50 97', C.gold, m], ['M42 18L50 24L50 34L40 30ZM33 52L41 50L40 60L32 62Z', '#a8622a', mf], ['M50 66C36 63 27 71 29 80C32 94 42 97 50 97', C.cream, m], [o(37, 42, 4, 5.5), C.ink, mf], [o(42, 77, 2.4, 3), C.ink, mf], ['M40 87C45 90 48 90 50 90', null, { m: 1, w: 3 }]],
  elephant: [['M34 24C16 6 -1 20 3 46C6 68 21 74 33 62Z', C.lilac, m], ['M28 30C17 22 10 30 12 44C14 56 22 60 29 55Z', C.pink, mf], ['M37 66C31 73 27 81 25 92C36 88 41 82 43 74Z', C.white, m], ['M50 14C33 14 27 30 29 46C31 58 38 63 40 72L42 93C45 99 50 99 50 99', C.mauve, m], [o(39, 43, 3.6, 5), C.ink, mf], ['M42 66q8 5 16 0M43 76q7 5 14 0M44 86q6 4 12 0', null, { w: 3 }]],
  duel: [[o(50, 50, 44), C.white], ['M50 6A44 44 0 0 0 50 94A22 22 0 0 0 50 50A22 22 0 0 1 50 6Z', C.ink, f], [o(50, 28, 7), C.ink, f], [o(50, 72, 7), C.white, f]],
  crown: [['M14 82L6 26L30 50L50 12L70 50L94 26L86 82Z', C.cream], ['M14 82L12 68L88 68L86 82Z', C.gold], [o(50, 12, 7), C.hot], [o(7, 25, 6), C.hot, m], [o(50, 56, 7, 8), C.hot]],
  imp: [['M24 34L12 4C28 8 38 16 42 26Z', C.hot, m], ['M50 22C26 22 14 38 14 56C14 80 32 94 50 94', C.ink, m], [o(34, 54, 8, 10), C.white, mf], ['M32 74C40 84 46 84 50 84', null, { m: 1, w: 4.5, s: C.white }], ['M40 78L44 88L47 81Z', C.white, mf]],
};
const cache = new Map(), path = (d) => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
/** 동물 하나. (x, y) 가운데, size 폭. halo는 스티커 흰 테두리 */
export function emblem(c, key, x, y, size, { halo = C.white } = {}) {
  const parts = EMBLEM[key], k = size / 100; c.save(); c.translate(x - size / 2, y - size / 2); c.scale(k, k); c.lineJoin = c.lineCap = 'round';
  const each = (fn) => { for (const [d, col, q = {}] of parts) { fn(path(d), col, q); if (q.m) { c.save(); c.translate(100, 0); c.scale(-1, 1); fn(path(d), col, q); c.restore(); } } };
  if (halo) { c.strokeStyle = halo; each((p, col, q) => { if (q.flat) return; c.lineWidth = (q.w || 0) + 13; c.stroke(p); }); }
  c.strokeStyle = C.ink; each((p, col, q) => { if (q.flat) return; c.lineWidth = (q.w || 0) + 6.5; c.stroke(p); });
  each((p, col, q) => { if (col) { c.fillStyle = col; c.fill(p); } if (q.flat) return; c.strokeStyle = q.s || C.ink; c.lineWidth = q.w || 3.4; c.stroke(p); });
  c.restore();
}

// ---- 잔과 병: 축 둘레로 돌린 모양. body는 [높이, 반지름]을 아래부터. 바닥 두께 floor, 그림 높이와 크기 art
export const GLASS = {
  shot: { h: 31, floor: 5.5, body: [[0, 10.6], [0.8, 11.6], [5, 12], [31, 15.6]], art: [17, 22.5] },           // 소주잔
  deluxe: { h: 31, floor: 5.5, body: [[0, 10.6], [0.8, 11.6], [5, 12], [31, 15.6]], art: [17, 22.5], gold: 1 },   // 금테 두른 소주잔
  king: { h: 41, floor: 3, body: [[0, 12.6], [1, 14], [23, 14.6], [27, 13], [30, 7], [32, 5.2], [41, 5.2]], art: [14.5, 21.5], cap: 1 } };   // 양주병
GLASS.rocks = { h: 27, floor: 6, body: [[0, 14], [0.8, 15], [27, 17.5]], art: [16, 20] }; GLASS.pint = { h: 42, floor: 5, body: [[0, 11.6], [0.8, 12.6], [26, 15.4], [30, 17], [42, 17.6]], art: [17, 23] };   // Cover Charge의 중간 잔, 큰 잔
// 그라데이션 잔: 속이 안 보이는 색유리. 어두운 것부터 네 단계
['#16101a', '#6f6579', '#b3a9bb', '#fdf8fb'].forEach((tint, i) => { GLASS['tone' + i] = { ...GLASS.shot, tint }; });
export const UP = 0.17;                                            // 똑바로 선 잔도 살짝 위에서 본다
const radius = (body, h) => { for (let i = 1; i < body.length; i++) if (h <= body[i][0]) { const [a, r] = body[i - 1], [b, q] = body[i]; return lerp(r, q, clamp((h - a) / (b - a))); } return body.at(-1)[1]; };
/** 높이 h0~h1 부분이 화면에 드리우는 윤곽. 가운데 높이가 원점, phi만큼 기운다. 거의 옆에서 볼 때는 타원이 너무 얇아 사이가 비므로 두께를 최소 thin으로 둔다 */
function hull(g, h0, h1, inset, phi) {
  const S = Math.abs(Math.sin(phi)), Q = Math.cos(phi), N = 44, M = 40, e = [], thin = 2 * (h1 - h0) / N; for (let i = 0; i <= N; i++) { const h = lerp(h0, h1, i / N), r = Math.max(0.5, radius(g.body, h) - inset); e.push([-(h - g.h / 2) * Q, r, Math.max(r * S, thin)]); }
  const top = Math.min(...e.map(([y, , v]) => y - v)), low = Math.max(...e.map(([y, , v]) => y + v)), pts = [];
  for (let i = 0; i <= M; i++) { const y = lerp(top, low, (1 - Math.cos(Math.PI * i / M)) / 2); let x = 0; for (const [cy, r, v] of e) { const d = (y - cy) / v; if (d > -1 && d < 1) x = Math.max(x, r * Math.sqrt(1 - d * d)); } pts.push([x, y]); }
  const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); for (const [x, y] of pts.reverse()) p.lineTo(-x, y); p.closePath(); return { p, top, low };
}
const still = new Map(), hullOf = (key, g, h0, h1, inset, phi) => { if (phi !== UP) return hull(g, h0, h1, inset, phi); let q = still.get(key); if (!q) { if (still.size > 400) still.clear(); still.set(key, q = hull(g, h0, h1, inset, phi)); } return q; };
const ring = (g, h, inset, phi) => { const r = radius(g.body, h) - inset, e = new Path2D(); e.ellipse(0, -(h - g.h / 2) * Math.cos(phi), r, Math.max(0.01, r * Math.abs(Math.sin(phi))), 0, 0, TAU); return e; };
/** 잔 옆면의 인쇄 그림(256×256). 동물과 악마는 art/prints.webp, 왕관은 벡터. 통째로 비치게 얹는다 */
const ANIMALS = ['tiger', 'phoenix', 'horse', 'qilin', 'blue', 'red', 'imp', 'mouse', 'monkey', 'giraffe', 'elephant'], prints = new Map(), sheet = new Image(); sheet.src = 'art/prints.webp';
/** 쿼리도 기물 둘(한 칸 384): 손님, 에타노르. (x, y)는 발밑 가운데 */
const duoPic = new Image(); duoPic.src = 'art/pawns.webp';
export function pawn(c, x, y, p, h) { if (duoPic.naturalWidth) c.drawImage(duoPic, p * 384, 0, 384, 384, x - h / 2, y - h, h, h); }
/** 그림을 다 읽을 때까지 기다린다. 못 읽으면 벡터 그림으로 대신한다 */
export const printsReady = () => Promise.all([sheet.decode().then(() => prints.clear()), duoPic.decode()]).catch(() => 0);
export function print(key) {
  let e = prints.get(key); if (e) return e; e = document.createElement('canvas'); e.width = e.height = 256; const c = e.getContext('2d'), i = ANIMALS.indexOf(key); prints.set(key, e);
  if (i >= 0 && sheet.complete && sheet.naturalWidth) c.drawImage(sheet, i * 256, 0, 256, 256, 0, 0, 256, 256); else emblem(c, key, 128, 128, 206, { halo: 'rgba(255,255,255,.9)' }); return e;
}
/** 인쇄 그림을 (x, y) 가운데에 폭 size로 찍는다 */
export function stamp(c, key, x, y, size) { const u = size * 256 / 234; c.imageSmoothingQuality = 'high'; c.drawImage(print(key), x - u / 2, y - u / 2, u, u); }
/** (x, y)는 잔 가운데. phi 양수 = 입구가 보는 쪽으로, 음수 = 맞은편으로. level 술 높이(0~1) */
export function vessel(c, x, y, kind, art, p, { k = 1, phi = UP, level = 0.86, t = 0 } = {}) {
  const g = GLASS[kind], d = DRINK[p], S = Math.sin(phi), Q = Math.cos(phi), flat = Math.abs(phi) <= UP + 0.001, yOf = (h) => -(h - g.h / 2) * Q, out = hullOf(kind, g, 0, g.h, 0, phi), front = phi > 0 ? g.h : 0, rear = g.h - front;
  c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = c.lineCap = 'round';
  c.fillStyle = g.tint || 'rgba(255,236,247,.2)'; c.fill(out.p); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.9; c.stroke(ring(g, rear, 0.8, phi));
  if (g.tint) {                                                   // 색유리: 입구로만 술이 보인다
    c.save(); c.clip(out.p); c.fillStyle = 'rgba(15,9,12,.22)'; c.fillRect(6, -60, 40, 120); c.restore();
    if (phi > 0) { const m = ring(g, g.h, 1.6, phi); c.fillStyle = '#2a1a26'; c.fill(m); if (level > 0.01) { const r = radius(g.body, g.h) - 1.6, b = yOf(g.h) + r * S; c.save(); c.clip(m); c.fillStyle = d.main; if (flat) { c.translate(0, yOf(g.h)); const z = Math.sqrt(clamp(level / 0.86)); c.scale(z, z); c.translate(0, -yOf(g.h)); c.fill(m); } else { const y0 = lerp(b, yOf(g.h) - r * S * 0.5, level); c.fillRect(-40, y0, 80, 80); c.fillStyle = d.light; c.fillRect(-40, y0 - 1, 80, 2); } c.restore(); } }
  } else if (level > 0.01) {
    const top = g.cap ? 29 : g.h - 1.5, at = lerp(g.floor, top, level); let edge = -60; c.save();
    if (flat) { const q = hullOf(`${kind}${at.toFixed(1)}`, g, g.floor, at, 1.7, phi); c.globalAlpha *= 0.84; c.fillStyle = d.main; c.fill(q.p); c.clip(q.p); }
    else { const q = hull(g, g.floor, g.h, 1.7, phi), line = lerp(q.low, lerp(q.top, yOf(g.h), 0.25) + 2, level); c.clip(q.p); c.globalAlpha *= 0.84; edge = line; c.fillStyle = d.main; c.fillRect(-40, line, 80, 120); c.fillStyle = d.light; c.fillRect(-40, line - 1, 80, 2); }
    c.globalAlpha *= 0.45; c.fillStyle = d.dark; c.fillRect(8, edge, 40, 120); c.restore();
    if (flat) { const r = radius(g.body, at) - 1.7, w = Math.sin(t * 3 + x) * 0.25; c.beginPath(); c.ellipse(0, yOf(at) + w * 0.4, r, Math.max(0.01, r * Math.abs(S) + w), 0, 0, TAU); c.fillStyle = d.light; c.fill(); }
  }
  if (!g.cap && !g.tint) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.save(); c.clip(out.p); c.stroke(ring(g, g.floor - 1, 0.6, phi)); c.restore(); }          // 두꺼운 바닥
  if (art && Q > 0.3) { const [h, z] = g.art; c.save(); c.globalAlpha *= 0.88 * clamp((Q - 0.3) * 6); c.translate(0, yOf(h) + radius(g.body, h) * S * 0.75); c.scale(1, Q); stamp(c, art, 0, 0, z * 1.1); c.restore(); }
  if (g.tint) { c.strokeStyle = 'rgba(218,185,205,.55)'; c.lineWidth = 3.2; c.stroke(out.p); }
  c.strokeStyle = C.ink; c.lineWidth = 1.8; c.stroke(out.p);
  if (g.cap) {                                                    // 마개는 똑바로 섰을 때만 닫혀 있다
    if (flat) { c.beginPath(); c.roundRect(-6.6, yOf(g.h) - 5, 13.2, 8.5, 2); c.fillStyle = C.gold; c.fill(); c.lineWidth = 1.7; c.stroke(); c.beginPath(); c.roundRect(-4.6, yOf(g.h) - 3.4, 2.4, 5, 1); c.fillStyle = C.cream; c.fill(); c.beginPath(); c.rect(-6, yOf(g.h) + 5.2, 12, 2.2); c.fillStyle = C.gold; c.fill(); c.lineWidth = 1; c.stroke(); }
    else { c.lineWidth = 1.5; const f = ring(g, front, 0, phi); if (phi > 0) { c.fillStyle = C.ink; c.globalAlpha *= 0.55; c.fill(f); c.globalAlpha /= 0.55; } c.stroke(f); }
  } else { const f = ring(g, front, 0.9, phi); c.lineWidth = 2.6; c.stroke(f); c.strokeStyle = g.tint ? d.main : g.gold ? C.cream : '#fdf3f8'; c.lineWidth = g.gold || g.tint ? 1.7 : 1.2; c.stroke(f); }
  if (flat) { const h0 = g.cap ? 6 : 9, h1 = g.cap ? 22 : 26; c.beginPath(); c.moveTo(-radius(g.body, h1) + 2.6, yOf(h1)); c.lineTo(-radius(g.body, h0) + 2.6, yOf(h0)); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.stroke(); }
  c.restore();
}
/** 똑바로 선 잔. (x, y)는 바닥 가운데 */
export function glass(c, x, y, kind, art, p, { k = 1, ...o } = {}) { vessel(c, x, y - GLASS[kind].h / 2 * k, kind, art, p, { k, ...o }); }
/** 받침(40×40) 위에서 잔 바닥의 높이와 잔 크기 */
export const REST = { y: 34, k: 0.94, king: 0.83 };
/** 받침과 잔. o = { p, kind, art, size, dots }. 받침 모양(둥근 네모 / 모 깎은 네모)으로도 편을 안다 */
export function drawPiece(c, x, y, o, lift = 0, t = 0) {
  const s = o.size, k = s / 40, d = DRINK[o.p], q = o.p ? -1 : 1; c.save(); c.translate(x + s / 2, y + s / 2); c.scale(k, k);
  c.beginPath(); if (o.p) { const a = 20, b = 13; c.moveTo(-b, -a); for (const [u, v] of [[b, -a], [a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b]]) c.lineTo(u, v); c.closePath(); } else c.roundRect(-20, -20, 40, 40, 9);
  c.fillStyle = d.deep; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = d.main; c.lineWidth = 1.6; c.stroke();
  for (const [dr, dc] of o.dots || []) { c.save(); c.translate(dc * q * (dr && dc ? 14.6 : 17), dr * q * (dr && dc ? 14.6 : 17)); c.rotate(Math.atan2(dr * q, dc * q)); c.beginPath(); c.moveTo(3, 0); c.lineTo(-1.6, -3); c.lineTo(-1.6, 3); c.closePath(); c.fillStyle = C.cream; c.fill(); c.restore(); }
  if (!o.under) { c.beginPath(); c.ellipse(lift * 0.3, 13 + lift * 0.2, 15, 3.6, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill(); glass(c, 0, REST.y - 20 - lift, o.kind, o.art, o.p, { k: REST[o.kind] || REST.k, t }); }
  c.restore();
}
/** 엎어 놓은 잔(Cover Charge). 밑에 무엇이 있는지 안 비친다. (x, y)는 바닥 가운데, z 크기 0~2 */
const CUP = [{ h: 17, r: 10.5, q: 8, art: 12 }, { h: 26, r: 15.5, q: 12.5, art: 17 }, { h: 38, r: 21, q: 16.5, art: 25 }];
export function cup(c, x, y, z, p, { k = 1, lift = 0 } = {}) {
  const { h, r, q, art } = CUP[z], d = DRINK[p], e = 0.27; c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = 'round';
  c.beginPath(); c.ellipse(1.5 + lift * 0.3, 1.5, r + 1, r * e + 0.6, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill(); c.translate(0, -lift);
  const b = new Path2D(); b.moveTo(-r, 0); b.lineTo(-q, -h); b.ellipse(0, -h, q, q * e, 0, Math.PI, TAU); b.lineTo(r, 0); b.ellipse(0, 0, r, r * e, 0, 0, Math.PI); b.closePath();
  c.fillStyle = d.main; c.fill(b); c.save(); c.clip(b); c.fillStyle = d.dark; c.beginPath(); c.moveTo(q * 0.45, -h - 9); c.lineTo(r * 0.5, r); c.lineTo(r + 4, r); c.lineTo(r + 4, -h - 9); c.closePath(); c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1;
  if (p) for (let i = -3; i < 5; i++) { c.beginPath(); c.moveTo(-r + i * 7, r); c.lineTo(-r + i * 7 + h, -h); c.strokeStyle = 'rgba(15,9,12,.13)'; c.lineWidth = 2; c.stroke(); }                                          // 분홍 편은 빗금: 색을 못 가려도 편을 안다
  c.strokeStyle = d.light; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -0.5, r - 1.2, (r - 1.2) * e, 0, 0.25, Math.PI - 0.1); c.stroke(); c.beginPath(); c.moveTo(-q + 2.4, -h + 3); c.lineTo(-r + 3, -3); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.stroke(); c.restore();
  stamp(c, 'imp', 0, -h * 0.43 + 1, art); c.beginPath(); c.ellipse(0, -h, q, q * e, 0, 0, TAU); c.fillStyle = d.light; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.3; c.stroke(); c.beginPath(); c.ellipse(0, -h + 0.4, q * 0.62, q * e * 0.58, 0, 0, TAU); c.fillStyle = d.main; c.fill();
  c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke(b); c.restore();
}
/** 셰이커(Top Shelf). (x, y)는 바닥 가운데, lid는 뚜껑이 열린 정도 0~1 */
export function shaker(c, x, y, p, k = 1, lid = 0) {
  const d = DRINK[p]; c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = 'round'; c.strokeStyle = C.ink; lid = clamp(lid);
  const b = new Path2D('M-10 0L-13 -27L13 -27L10 0Z'), h = new Path2D('M-13 -28L-8 -39L-5 -40L-5 -46Q0 -49 5 -46L5 -40L8 -39L13 -28Z'); c.fillStyle = '#cbb6c6'; c.fill(b); c.save(); c.clip(b); c.fillStyle = '#85697c'; c.fillRect(4, -40, 12, 50); c.fillStyle = d.main; c.fillRect(-16, -19, 32, 11); c.fillStyle = '#fff'; c.fillRect(-8, -26, 2.2, 24); c.restore(); c.lineWidth = 2.2; c.stroke(b);
  if (lid) { c.beginPath(); c.ellipse(0, -27, 12.5, 2.6, 0, 0, TAU); c.fillStyle = '#2a1a26'; c.fill(); c.stroke(); } c.save(); c.translate(lid * 15, -lid * 7); c.rotate(lid * 0.7); c.globalAlpha *= 1 - lid * 0.15; c.fillStyle = '#e3d3df'; c.fill(h); c.save(); c.clip(h); c.fillStyle = '#85697c'; c.fillRect(4, -50, 12, 30); c.restore(); c.stroke(h); c.restore(); c.restore();
}
/** 등급별 술병: 0 최고급(왕관 마개 디캔터), 1 중급(네모 병), 2 싸구려(손잡이 통). (x, y)는 바닥 가운데 */
export function liquor(c, x, y, grade, k = 1) {
  const [m, d] = [['#ffc933', '#9a5f00'], ['#c3cde0', '#5b6478'], ['#d07f45', '#6b3113']][grade], b = new Path2D(['M-10 0Q-15 -10 -7 -20L-3.500 -23L-3.500 -29L3.500 -29L3.500 -23L7 -20Q15 -10 10 0Z', 'M-8.500 0L-8.500 -21L-3 -25L-3 -33L3 -33L3 -25L8.500 -21L8.500 0Z', 'M-10 0L-10 -17Q-9 -23 -4 -24L-4 -28L4 -28L4 -24Q9 -23 10 -17L10 0Z'][grade]);
  c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = 'round'; c.strokeStyle = C.ink; if (grade === 2) { c.beginPath(); c.arc(10, -13, 5, -1.5, 1.5); c.lineWidth = 5; c.stroke(); c.strokeStyle = m; c.lineWidth = 2; c.stroke(); c.strokeStyle = C.ink; }
  c.fillStyle = m; c.fill(b); c.save(); c.clip(b); c.fillStyle = d; c.globalAlpha *= 0.6; c.fillRect(4, -40, 12, 50); c.restore(); c.fillStyle = C.white; c.fillRect(-6.500, -14, 13, 9); c.fillStyle = d; for (let i = 0; i < 3 - grade; i++) { c.beginPath(); c.arc((i - (2 - grade) / 2) * 4, -9.500, 1.500, 0, TAU); c.fill(); }
  c.lineWidth = 2; c.stroke(b); if (!grade) { c.beginPath(); c.moveTo(-5, -29); c.lineTo(-6, -37); c.lineTo(-2.500, -33); c.lineTo(0, -38); c.lineTo(2.500, -33); c.lineTo(6, -37); c.lineTo(5, -29); c.closePath(); c.fillStyle = C.cream; c.fill(); c.lineWidth = 1.5; c.stroke(); } else { c.beginPath(); c.roundRect(-4.500, grade === 1 ? -36 : -31, 9, 5, 1.500); c.fillStyle = grade === 1 ? C.ink : C.hot; c.fill(); c.lineWidth = 1.5; c.stroke(); } c.restore();
}
/** 선로 타일 하나(Another Round). (x, y)는 왼쪽 위, z는 칸 크기 */
export function track(c, x, y, z, v, { tone = '#ffe9a8', halo = 0, face = '#4a2438', edge = '#8f5673' } = {}) {
  c.save(); c.translate(x, y); c.scale(z / 40, z / 40); c.beginPath(); c.roundRect(1.5, 1.5, 37, 37, 6); c.fillStyle = face; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(); c.strokeStyle = edge; c.lineWidth = 1.2; c.stroke(); c.clip();
  const p = new Path2D(), way = { 5: () => { p.moveTo(0, 20); p.lineTo(40, 20); }, 10: () => { p.moveTo(20, 0); p.lineTo(20, 40); }, 3: () => p.arc(40, 40, 20, Math.PI, Math.PI * 1.5), 6: () => p.arc(0, 40, 20, -Math.PI / 2, 0), 12: () => p.arc(0, 0, 20, 0, Math.PI / 2), 9: () => p.arc(40, 0, 20, Math.PI / 2, Math.PI) }; way[v]();
  c.strokeStyle = '#1d0f18'; c.lineWidth = 21; c.stroke(p); c.setLineDash([3.2, 4.8]); c.lineDashOffset = -2; c.strokeStyle = '#a06a52'; c.lineWidth = 18; c.stroke(p); c.setLineDash([]);
  if (halo) { c.save(); c.globalAlpha = halo; c.strokeStyle = tone; c.lineWidth = 17; c.stroke(p); c.restore(); } c.strokeStyle = C.ink; c.lineWidth = 13.5; c.stroke(p); c.strokeStyle = tone; c.lineWidth = 11.5; c.stroke(p); c.strokeStyle = '#1d0f18'; c.lineWidth = 6; c.stroke(p); c.restore();
}
/** 술병. 원점은 병 입구, 병은 위로 뻗는다(입구가 아래) */
export function bottle(c, x, y, rot, p, k = 1) {
  const d = DRINK[p]; c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); c.lineJoin = 'round';
  const b = new Path2D('M-4 0L4 0L4 -18C5 -24 14 -26 14 -36L14 -78Q14 -82 10 -82L-10 -82Q-14 -82 -14 -78L-14 -36C-14 -26 -5 -24 -4 -18Z'); c.fillStyle = d.main; c.fill(b); c.save(); c.clip(b); c.fillStyle = d.dark; c.fillRect(5, -90, 20, 70); c.fillStyle = d.light; c.fillRect(-10, -76, 3.5, 40); c.restore();
  c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(b); c.fillStyle = C.ink; c.fillRect(-5.5, -5, 11, 6); c.beginPath(); c.rect(-14, -72, 28, 28); c.fillStyle = C.ink; c.fill(); c.save(); c.translate(0, -58); c.rotate(Math.PI); stamp(c, 'imp', 0, 0, 25); c.restore(); c.restore();
}
/** 붓으로 찢은 듯한 띠 */
export function strip(c, x, y, w, h, col, seed = 1) {
  const r = (i) => { const v = Math.sin(seed * 12.9 + i * 78.2) * 43758.5; return v - Math.floor(v); }, n = 7; c.beginPath(); c.moveTo(x, y);
  c.lineTo(x + w, y + h * 0.04); for (let i = 1; i <= n; i++) c.lineTo(x + w + (i % 2 ? -1 : 1) * r(i) * h * 0.28, y + h * i / n); for (let i = n; i > 0; i--) c.lineTo(x + (i % 2 ? 1 : -1) * r(i + 20) * h * 0.28, y + h * i / n);
  c.closePath(); c.fillStyle = col; c.fill();
}
