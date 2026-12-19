// 인쉬 컴퓨터: 다섯 점 자리마다 모인 병뚜껑과 잔이 움직일 여지를 재고, 알파베타로 몇 수 앞을 읽는다
import { FIVES, POINTS, RAY, SIZE, moves, rows } from './rules.js';
const WIN = 100000, OUT = Symbol('시간 초과'), WORTH = [0, 0, 3, 11, 34, 90], TAKE = [0, 420, 1000, WIN];
/** 안에서 쓰는 판: cap 배열, at은 점마다 잔(0 없음, 1, 2). 되돌릴 수 있게 바꾼다 */
const pack = (s) => { const at = new Uint8Array(SIZE); s.ring.forEach((l, p) => l.forEach((i) => { at[i] = p + 1; })); return { cap: Uint8Array.from(s.cap), at, ring: s.ring.map((l) => [...l]), out: [...s.out], pool: s.pool }; };
/** 초록 기준 값 */
function measure(b) {
  let v = TAKE[b.out[0]] - TAKE[b.out[1]]; const { cap, at } = b;
  for (const f of FIVES) { let g = 0, k = 0, block = 0; for (let j = 0; j < 5; j++) { const i = f[j], c = cap[i]; if (c === 1) g++; else if (c === 2) k++; else if (at[i]) block++; } if (block > 1) continue; const h = block ? 0.5 : 1; if (g > 1 && g > k) v += WORTH[g] * h * (k ? 0.7 : 1); else if (k > 1 && k > g) v -= WORTH[k] * h * (g ? 0.7 : 1); }
  for (let p = 0; p < 2; p++) { let m = 0; for (const i of b.ring[p]) for (const ray of RAY[i]) { let over = false; for (const j of ray) { if (at[j]) break; if (cap[j]) { over = true; m += 0.6; continue; } m += 0.5; if (over) break; } } v += p ? -m : m; } return v;
}
export const estimate = (s) => measure(pack(s));
function* steps(b, p) { for (let r = 0; r < b.ring[p].length; r++) { const from = b.ring[p][r]; for (const ray of RAY[from]) { let over = false; for (let k = 0; k < ray.length; k++) { const j = ray[k]; if (b.at[j]) break; if (b.cap[j]) { over = true; continue; } yield [r, from, j, ray, k]; if (over) break; } } } }
const flip = (b, ray, k) => { for (let i = 0; i < k; i++) if (b.cap[ray[i]]) b.cap[ray[i]] = 3 - b.cap[ray[i]]; };
function go(b, p, [r, from, to, ray, k]) { b.cap[from] = p + 1; flip(b, ray, k); b.at[from] = 0; b.at[to] = p + 1; b.ring[p][r] = to; b.pool--; }
function back(b, p, [r, from, to, ray, k]) { b.pool++; b.ring[p][r] = from; b.at[to] = 0; b.at[from] = p + 1; flip(b, ray, k); b.cap[from] = 0; }
const full = (b, p) => FIVES.find((f) => b.cap[f[0]] === p + 1 && b.cap[f[1]] === p + 1 && b.cap[f[2]] === p + 1 && b.cap[f[3]] === p + 1 && b.cap[f[4]] === p + 1);
const room = (b, i) => { let n = 0; for (const ray of RAY[i]) for (const j of ray) { if (b.at[j] || b.cap[j]) break; n++; } return n; };
/** 줄이 생겼으면 걷고 가장 답답한 잔을 먹인 판. 없으면 그대로(같은 물건) */
function clear(b, mover) {
  let n = b; for (const p of [mover, 1 - mover]) for (let f; (f = full(n, p)) && n.out[p] < 3;) { if (n === b) n = { cap: b.cap.slice(), at: b.at.slice(), ring: b.ring.map((l) => [...l]), out: [...b.out], pool: b.pool }; for (const i of f) n.cap[i] = 0; n.pool += 5; n.out[p]++; const k = n.ring[p].reduce((a, i, j, l) => (room(n, i) < room(n, l[a]) ? j : a), 0); n.at[n.ring[p][k]] = 0; n.ring[p].splice(k, 1); if (n.out[p] === 3) return n; } return n;
}
let stopAt = Infinity, nodes = 0; const WIDE = [0, 99, 26, 18, 12, 9, 8];
/** p가 둘 차례. p 기준 값 */
function search(b, p, depth, lo, hi, ply) {
  if (!(++nodes & 15) && performance.now() > stopAt) throw OUT; const sign = p ? -1 : 1; if (b.out[0] === 3 || b.out[1] === 3) return (b.out[p] === 3 ? 1 : -1) * (WIN - ply); if (!b.pool) return Math.sign(b.out[p] - b.out[1 - p]) * (WIN - ply); if (!depth) return sign * measure(b);
  const kids = []; for (const m of [...steps(b, p)]) { go(b, p, m); const n = clear(b, p), v = sign * measure(n); back(b, p, m); if (depth === 1) { if (v > lo) { lo = v; if (lo >= hi) return lo; } } else kids.push([v, m]); } if (depth === 1) return lo;
  kids.sort((x, y) => y[0] - x[0]); if (kids.length > (WIDE[depth] || 8)) kids.length = WIDE[depth] || 8;
  for (const [, m] of kids) { go(b, p, m); let v; try { v = -search(clear(b, p), 1 - p, depth - 1, -hi, -lo, ply + 1); } finally { back(b, p, m); } if (v > lo) { lo = v; if (lo >= hi) break; } } return lo;
}
export const LEVELS = { easy: { depth: 1, ms: 250, noise: 45 }, normal: { depth: 2, ms: 600, noise: 14 }, hard: { depth: 6, ms: 1700, noise: 0 } };
const noisy = (l, n, rnd) => l.map((k) => ({ m: k.m, v: k.v + (Math.abs(k.v) > WIN / 2 ? 0 : (rnd() - 0.5) * 2 * n) })).sort((x, y) => y.v - x.v);
/** @returns {Generator<void, any>} 마지막 값 = 고른 수 */
export function* think(s, level, rnd = Math.random, ms) {
  const L = LEVELS[level], end = performance.now() + (ms ?? L.ms), p = s.turn, b = pack(s), sign = p ? -1 : 1;
  if (s.phase === 'put') { const l = moves(s).map((m) => { const [q, r] = POINTS[m.to], far = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)), near = [...s.ring[0], ...s.ring[1]].filter((i) => RAY[m.to].some((ray) => ray[0] === i)).length; return { m, v: -Math.abs(far - 2) * 2 - near * 1.5 + rnd() * (level === 'easy' ? 12 : 5) }; }); return l.sort((x, y) => y.v - x.v)[0].m; }
  if (s.phase === 'ring') { const l = s.ring[p].map((i) => { const j = b.ring[p].indexOf(i); b.at[i] = 0; b.ring[p].splice(j, 1); const v = sign * measure(b); b.ring[p].splice(j, 0, i); b.at[i] = p + 1; return { m: { ring: i }, v }; }); return l.sort((x, y) => y.v - x.v)[0].m; }
  if (s.phase === 'row') { return rows(s, p).map((row) => { for (const i of row) b.cap[i] = 0; const v = sign * measure(b); for (const i of row) b.cap[i] = p + 1; return { m: { row }, v }; }).sort((x, y) => y.v - x.v)[0].m; }
  let list = [...steps(b, p)].map((m) => { go(b, p, m); const n = clear(b, p); let v = sign * measure(n); if (n.out[p] === 3) v = WIN; else if (n.out[1 - p] === 3) v = -WIN; back(b, p, m); return { k: m, m: { from: m[1], to: m[2] }, v: v + rnd() * 0.5 }; }).sort((x, y) => y.v - x.v);
  if (!list.length) return { pass: 1 }; if (list[0].v >= WIN) return list[0].m;
  for (let d = 2; d <= L.depth; d++) {
    const next = []; let lo = -Infinity; stopAt = end;
    try { for (const k of list.slice(0, d === 2 ? 60 : 24)) { go(b, p, k.k); let v; try { v = -search(clear(b, p), 1 - p, d - 1, -Infinity, L.noise ? Infinity : -lo, 1); } finally { back(b, p, k.k); } next.push({ ...k, v }); if (v > lo) lo = v; yield; } } catch (e) { if (e !== OUT) throw e; if (next.length) { next.sort((x, y) => y.v - x.v); list = [next[0], ...list.filter((k) => k.k !== next[0].k)]; } break; }
    list = next.sort((x, y) => y.v - x.v); if (Math.abs(list[0].v) > WIN / 2) break;
  }
  return (L.noise ? noisy(list, L.noise, rnd) : list)[0].m;
}
