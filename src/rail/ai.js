// Another Round AI. 놓인 타일과 맞는 순환선 후보만 남겨 가며 끝까지 읽는다(tools/rail-solve.cpp와 같은 방법). 완성할 길을 끊는 수는 바로 불가능 선언을 당하므로 읽지 않는다
import { W, H, MOST, STATION, SHAPES, loops, fits, spots, xy, at } from './rules.js';
const N = W * H, OUT = Symbol('시간 초과'), KIND = new Uint8Array(16); SHAPES.forEach((v, i) => { KIND[v] = i + 1; });
let L = null, G, LEN, Z, stopAt = Infinity, nodes = 0; const S = new Uint8Array(N), memo = new Map(), seen = new Uint8Array(1 << 20), hash = new Uint32Array(8);
function setup() {
  L = loops(); G = new Uint8Array(L.length * N); LEN = new Uint8Array(L.length); L.forEach((l, k) => { LEN[k] = l.length / 2; for (let i = 0; i < l.length; i += 2) G[k * N + l[i]] = l[i + 1]; });
  let q = 88675123; const rnd = () => { q ^= q << 13; q ^= q >>> 17; q ^= q << 5; return q >>> 0; }, base = Array.from({ length: N * 16 * 2 }, rnd); Z = new Uint32Array(N * 16 * 8);
  for (let i = 0; i < N; i++) for (const v of SHAPES) for (let k = 0; k < 4; k++) {          // 좌우, 상하로 뒤집은 네 판을 한 판으로 본다
    let [x, y] = xy(i), t = v; if (k & 1) { x = 1 - x; t = t & 10 | (t & 1) << 2 | (t & 4) >> 2; } if (k & 2) { y = -y; t = t & 5 | (t & 2) << 2 | (t & 8) >> 2; }
    for (const h of [0, 1]) Z[(i * 16 + v) * 8 + k * 2 + h] = base[(at(x, y) * 16 + t) * 2 + h];
  }
}
const flip = (i, v) => { const o = (i * 16 + v) * 8; for (let k = 0; k < 8; k++) hash[k] ^= Z[o + k]; };
const key = () => { let m = Infinity; for (let k = 0; k < 8; k += 2) { const v = (hash[k] >>> 11) * 4294967296 + hash[k + 1]; if (v < m) m = v; } return m; };
const near = (i) => { const x = i % W; return (x > 0 && S[i - 1]) || (x < W - 1 && S[i + 1]) || (i >= W && S[i - W]) || (i < N - W && S[i + W]); };
/** 지금 한 차례로 완성할 수 있는 후보 번호. 없으면 -1. n은 놓인 타일 수 */
function finish(C, n) {
  for (const k of C) { if (LEN[k] > n + MOST) continue; const l = L[k], r = []; for (let i = 0; i < l.length; i += 2) if (!S[l[i]]) r.push(l[i]); if (r.length < 2) return k; r.sort((a, b) => a - b); const d = r[1] - r[0]; if ((d === 1 || d === W) && (r.length < 3 || r[2] - r[1] === d)) return k; }
  return -1;
}
/** 완성할 길을 남기는 수들. 한 수 = [첫 칸, 간격, 개수, 모양들] */
function gen(C) {
  const out = [], marks = [];
  for (const k of C) { const o = k * N, l = L[k]; for (let j = 0; j < l.length; j += 2) { const c = l[j]; if (S[c]) continue;
    for (const d of [1, W]) { let code = c | (d === 1 ? 0 : 256), touch = false; for (let n = 1; n <= MOST; n++) { const i = c + d * (n - 1); if (i >= N || S[i] || !G[o + i]) break; if (!touch) touch = near(i); code += KIND[G[o + i]] << 8 + 3 * n - 2; if (n === 1 && d === W || !touch || seen[code]) continue; seen[code] = 1; marks.push(code); out.push({ c, d, n, s: [G[o + c], G[o + c + d], G[o + c + d * 2]] }); } } } }
  for (const m of marks) seen[m] = 0; return out;
}
const cut = (C, m) => { const r = []; for (const k of C) { const o = k * N + m.c; if (G[o] === m.s[0] && (m.n < 2 || G[o + m.d] === m.s[1]) && (m.n < 3 || G[o + m.d * 2] === m.s[2])) r.push(k); } return r; };
const lay = (m) => { for (let i = 0; i < m.n; i++) { S[m.c + m.d * i] = m.s[i]; flip(m.c + m.d * i, m.s[i]); } }, lift = (m) => { for (let i = 0; i < m.n; i++) { S[m.c + m.d * i] = 0; flip(m.c + m.d * i, m.s[i]); } };
/** 상대에게 바로 완성당하지 않는 수들 [수, 남는 후보]. 후보가 적은 것부터 */
function safe(C, n) { const r = []; for (const m of gen(C)) { const f = cut(C, m); lay(m); if (finish(f, n + m.n) < 0) r.push([m, f]); lift(m); } return r.sort((a, b) => a[1].length - b[1].length); }
/** 둘 차례인 쪽이 반드시 이기는가 */
function win(C, n) {
  if (finish(C, n) >= 0) return true; const h = key(), q = memo.get(h); if (q !== undefined) return q; if (!(++nodes & 15) && performance.now() > stopAt) throw OUT;
  let r = false; for (const [m, f] of safe(C, n)) { lay(m); let w; try { w = win(f, n + m.n); } finally { lift(m); } if (!w) { r = true; break; } }
  if (memo.size > 1.5e6) memo.clear(); memo.set(h, r); return r;
}
function load(b) { if (!L) setup(); S.set(b); for (const i of STATION) S[i] = 15; hash.fill(0); let n = 0; b.forEach((v, i) => { if (v && !STATION.includes(i)) { flip(i, v); n++; } }); return n; }
/** 둘 차례인 쪽이 반드시 이기는 판인가(완성할 수 없는 판이면 선언하면 되므로 참) */
export function winning(b, ms = Infinity) { const n = load(b), C = fits(b); stopAt = performance.now() + ms; return !C.length || win(C, n); }
/** 이기는 수와 안전한 수를 모두 센다(시험용) */
export function survey(b) { const n = load(b), C = fits(b); stopAt = Infinity; const all = gen(C), ok = safe(C, n), good = []; for (const [m, f] of ok) { lay(m); if (!win(f, n + m.n)) good.push(m); lift(m); } return { all: all.length, safe: ok.length, good: good.map(move), nodes }; }
const move = (m) => Array.from({ length: m.n }, (_, i) => [m.c + m.d * i, m.s[i]]);
export const LEVELS = { easy: { end: 0.6, see: 0.35, call: 0.5, wild: 0.2, read: 0 }, normal: { end: 1, see: 0.85, call: 0.9, wild: 0.05, read: 12 }, hard: { end: 1, see: 1, call: 1, wild: 0, read: Infinity } };
/** 아무 데나 놓는 수. 길이 끊길 수도 있다 */
function wild(s, rnd) { const p = [], n = 1 + Math.floor(rnd() * Math.min(MOST, s.left)); while (p.length < n) { const l = spots(s, p); if (!l.length) break; p.push(l[Math.floor(rnd() * l.length)]); } return p.map((i) => [i, SHAPES[Math.floor(rnd() * 6)]]); }
/** 'no'(불가능 선언) 또는 둘 수를 준다 */
export function* think(s, level, rnd = Math.random) {
  const K = LEVELS[level], n = load(s.b), C = fits(s.b), pick = (l) => l[Math.floor(rnd() * l.length)]; stopAt = Infinity; if (!C.length) return !s.left || rnd() < K.call ? 'no' : wild(s, rnd);
  const e = finish(C, n); if (e >= 0 && rnd() < K.end) return lineup(s, e);
  if (rnd() < K.wild) return wild(s, rnd); const all = gen(C), ok = safe(C, n); yield;
  if (!ok.length) return move(pick(all)); if (rnd() >= K.see) return move(pick(all));
  if (C.length > K.read) return move(pick(ok)[0]);
  // 이기는 수를 찾는다. 없으면 상대가 맞게 둘 수가 가장 적은 길로 간다
  try { stopAt = performance.now() + (level === 'hard' ? 6000 : 500); for (const [m, f] of ok) { load(s.b); lay(m); if (!win(f, n + m.n)) return move(m); yield; } } catch (x) { if (x !== OUT) throw x; load(s.b); return move(ok.at(-1)[0]); }
  let best = null, low = Infinity; stopAt = performance.now() + 1500; const mix = ok.map((o) => [rnd(), o]).sort((a, b) => a[0] - b[0]).map((o) => o[1]);
  try { for (const [m, f] of mix) { load(s.b); lay(m); if (finish(f, n + m.n) >= 0) continue; let good = 0; const re = safe(f, n + m.n); for (const [q, g] of re) { lay(q); let w; try { w = win(g, n + m.n + q.n); } finally { lift(q); } if (!w) good++; if (good >= low) break; } if (good < low) { low = good; best = m; } yield; } } catch (x) { if (x !== OUT) throw x; }
  return move(best || mix[0][0]);
}
const lineup = (s, k) => { const l = L[k], r = []; for (let i = 0; i < l.length; i += 2) if (!s.b[l[i]]) r.push([l[i], l[i + 1]]); return r; };
/** 어려움의 첫 수. 한두 개로 시작하면 반드시 진다. 에타노르가 그렇게 깔고 시작해 손님에게 늘 이기는 길이 있다 */
export function deal(s, rnd = Math.random) { const n = load(s.b), C = fits(s.b), l = safe(C, n).filter(([m]) => m.n < MOST); return move(l[Math.floor(rnd() * l.length)][0]); }
