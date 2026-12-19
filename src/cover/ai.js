// 에타노르의 Cover Charge. "몇 수 안에 반드시 이기는가"를 끝까지 읽는다. 판은 { a 둘 차례, b 상대 } 27비트 둘
import { LINES, ALL, seenBy, moves, apply } from './rules.js';
const line = (v) => { for (let i = 0; i < 8; i++) if ((v & LINES[i]) === LINES[i]) return true; return false; };
const two = (x) => (x &= x - 1, x !== 0 && (x & x - 1) === 0);
// 수를 두고 난 a를 buf에 적는다. 깊이마다 자리를 나눠 쓴다
const ROW = 96, buf = new Int32Array(ROW * 40);
function gen(a, b, o) {
  const all = a | b, o2 = all >> 18, o1 = all >> 9 & ALL, o0 = all & ALL, free = [~(o2 | o1 | o0) & ALL, ~(o2 | o1) & ALL, ~o2 & ALL], v = seenBy(a, b); let n = o;
  for (let z = 2; z >= 0; z--) {
    const mine = a >> z * 9 & ALL; if (!two(mine)) for (let f = free[z]; f; f &= f - 1) buf[n++] = a | (f & -f) << z * 9;
    for (let t = mine & v & ~(z < 2 ? o2 : 0) & ~(z < 1 ? o1 : 0); t; t &= t - 1) { const c = t & -t; for (let f = free[z] & ~c; f; f &= f - 1) buf[n++] = a ^ c << z * 9 | (f & -f) << z * 9; }
  }
  return n;
}
// 여덟 방향 대칭을 하나로 묶은 열쇠
const SYM = Array.from({ length: 8 }, (_, s) => { const t = new Int32Array(512); for (let m = 0; m < 512; m++) for (let i = 0; i < 9; i++) if (m >> i & 1) { let r = i / 3 | 0, c = i % 3; if (s & 1) c = 2 - c; if (s & 2) r = 2 - r; if (s & 4) [r, c] = [c, r]; t[m] |= 1 << r * 3 + c; } return t; });
let ka = 0, kb = 0;
function canon(a, b) { ka = kb = 0x7fffffff; for (const t of SYM) { const x = t[a & ALL] | t[a >> 9 & ALL] << 9 | t[a >> 18] << 18; if (x > ka) continue; const y = t[b & ALL] | t[b >> 9 & ALL] << 9 | t[b >> 18] << 18; if (x < ka || y < kb) { ka = x; kb = y; } } }
const BITS = 19, SIZE = 1 << BITS, TA = new Int32Array(SIZE).fill(-1), TB = new Int32Array(SIZE), WIN = new Uint8Array(SIZE), NOT = new Uint8Array(SIZE);
const OUT = Symbol('시간 초과'); let stopAt = Infinity, nodes = 0;
/** 둘 차례(a)가 n수(홀수) 안에 반드시 이기는가 */
export function win(a, b, n, d = 0) {
  if (!(++nodes & 1023) && performance.now() > stopAt) throw OUT;
  const o = d * ROW, e = gen(a, b, o); let r = o;
  for (let i = o; i < e; i++) { const x = buf[i]; if (line(seenBy(b, x))) continue; if (line(seenBy(x, b))) return true; buf[r++] = x; }
  if (n < 3) return false;
  canon(a, b); const x = ka, y = kb, h = (Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca6b)) >>> 0, at = (h ^ h >>> 15) & SIZE - 1;
  if (TA[at] === x && TB[at] === y) { if (WIN[at] && WIN[at] <= n) return true; if (NOT[at] >= n) return false; }
  let got = 0; for (let k = 3; k <= n && !got; k += 2) { if (TA[at] === x && TB[at] === y && NOT[at] >= k) continue; for (let i = o; i < r; i++) if (lost(b, buf[i], k - 1, d + 1)) { got = k; break; } }
  if (TA[at] !== x || TB[at] !== y) { TA[at] = x; TB[at] = y; WIN[at] = NOT[at] = 0; } if (got) WIN[at] = got; else NOT[at] = Math.max(NOT[at], n); return got > 0;
}
/** 둘 차례(a)가 무엇을 두어도 상대(b)가 n수(짝수) 안에 이기는가 */
export function lost(a, b, n, d = 0) {
  const o = d * ROW, e = gen(a, b, o); let r = o;
  for (let i = o; i < e; i++) { const x = buf[i]; if (line(seenBy(b, x))) continue; if (line(seenBy(x, b))) return false; buf[r++] = x; }
  if (n < 2) return r === o; for (let i = o; i < r; i++) if (!win(b, buf[i], n - 1, d + 1)) return false; return true;
}
const cnt = (x) => { let n = 0; while (x) { x &= x - 1; n++; } return n; };
/** a 편에서 본 판의 좋고 나쁨. 막히지 않은 줄과 가운데, 손에 남은 큰 잔 */
export function score(a, b) {
  const x = seenBy(a, b), y = seenBy(b, a); let v = ((x >> 4 & 1) - (y >> 4 & 1)) * 2; for (const l of LINES) { const i = cnt(x & l), j = cnt(y & l); if (!j) v += i * i; else if (!i) v -= j * j; }
  return v + (cnt(b >> 18) - cnt(a >> 18)) * 1.5;
}
export const LEVELS = { easy: { read: 1, miss: 0.5, noise: 9 }, normal: { read: 5, miss: 0.1, noise: 2.5 }, hard: { read: 21, miss: 0, noise: 0.3, ms: 1400 } };
/** s = { m, turn, seen }. 고른 수를 준다 */
export function* think(s, level, rnd = Math.random) {
  const L = LEVELS[level], p = s.turn, b = s.m[1 - p], all = moves(s).map((mv) => ({ mv, a: apply(s.m, p, mv)[p], bad: 99 })), pick = (l) => l[Math.floor(rnd() * l.length)].mv;
  const read = rnd() < L.miss ? 0 : L.read, safe = all.filter((x) => !line(seenBy(b, x.a))), list = safe.length ? safe : all; if (!safe.length) return pick(all);
  const now = list.filter((x) => line(seenBy(x.a, b))); if (now.length && (read || rnd() < 0.5)) return pick(now);
  stopAt = L.ms ? performance.now() + L.ms : Infinity;
  try {
    for (let n = 1; n <= read; n += 2) {                          // 상대가 n수 안에 이기게 되는 수를 지우고, 내가 n + 2수 안에 이기는 수를 찾는다
      for (const x of list) { if (x.bad === 99 && win(b, x.a, n)) x.bad = n; yield; }
      if (list.every((x) => x.bad < 99)) break;
      if (n + 2 <= read) for (const x of list) if (x.bad === 99 && lost(b, x.a, n + 1)) return x.mv; else yield;
    }
  } catch (e) { if (e !== OUT) throw e; }
  // 이미 진 판이면 가장 오래 버티고, 상대가 맞게 둘 수가 가장 적은 길로 간다
  const far = Math.max(...list.map((x) => x.bad)), rest = list.filter((x) => x.bad === far); stopAt = L.ms ? performance.now() + L.ms / 2 : Infinity;
  for (const x of rest) { x.v = score(x.a, b) + (rnd() - 0.5) * 2 * L.noise; if ((s.seen[[p ? b : x.a, p ? x.a : b].join() + (1 - p)] || 0) > 0) x.v -= 2; if (level === 'hard' && far < 99) try { const e = gen(b, x.a, ROW * 39); let k = 0; const to = buf.slice(ROW * 39, e); for (const y of to) if (!line(seenBy(x.a, y)) && lost(x.a, y, far - 1)) k++; x.v -= k * 3; } catch (e) { if (e !== OUT) throw e; } yield; }
  return rest.sort((x, y) => y.v - x.v)[0].mv;
}
export const run = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
