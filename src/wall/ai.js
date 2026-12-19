// 벽바둑 컴퓨터: 양쪽 말에서 걸음 수를 재어 더 가까운 칸을 자기 땅으로 보고, 알파베타로 몇 수 앞을 읽는다
import { CELLS, D, edge, moves, owner } from './rules.js';
const EDGE = Array.from({ length: CELLS }, (_, c) => [0, 1, 2, 3].map((d) => edge(c, d))), FAR = 99, WIN = 1000, OUT = Symbol('시간 초과');
const dist = [new Uint8Array(CELLS), new Uint8Array(CELLS)], queue = new Uint8Array(CELLS);
function flood(p, w, q) {
  const t = dist[q].fill(FAR); let n = 0; for (let i = q * 4; i < q * 4 + 4; i++) if (p[i] >= 0 && t[p[i]] === FAR) { t[p[i]] = 0; queue[n++] = p[i]; }
  for (let k = 0; k < n; k++) { const c = queue[k], e = EDGE[c]; for (let d = 0; d < 4; d++) if (e[d] >= 0 && !w[e[d]]) { const x = c + D[d]; if (t[x] === FAR) { t[x] = t[c] + 1; queue[n++] = x; } } }
}
/** 초록 기준 점수(칸 수). 영역이 모두 갈렸으면 done이 true가 되고 확정된 차이를 준다 */
let done = false;
function measure(p, w, turn) {
  flood(p, w, 0); flood(p, w, 1); done = p[7] >= 0 && p[3] >= 0 && p[4] >= 0; let v = 0; const [a, b] = dist; for (let i = 4; i < 8 && done; i++) if (a[p[i]] !== FAR) done = false;
  for (let c = 0; c < CELLS; c++) { const x = a[c], y = b[c]; if (x < y) v += y === FAR ? 1 : Math.min(0.92, 0.5 + 0.18 * (y - x)); else if (y < x) v -= x === FAR ? 1 : Math.min(0.92, 0.5 + 0.18 * (x - y)); else if (x !== FAR) v += turn ? -0.2 : 0.2; }
  if (done) return v; for (let i = 0; i < 8; i++) if (p[i] >= 0) { let n = 0; for (let d = 0; d < 4; d++) { const e = EDGE[p[i]][d]; if (e >= 0 && !w[e]) n++; } v -= (owner(i) ? -1 : 1) * [2.5, 1, 0.3, 0.1, 0][n]; } return v;
}
export const estimate = (s) => measure(s.p, s.w, s.turn);
let stopAt = Infinity, nodes = 0;
function doMove(s, m) { const u = { from: m.i < 0 ? -1 : s.p[m.i], turn: s.turn, put: s.put }; if (m.i >= 0) s.p[m.i] = m.to; if (m.d >= 0) s.w[EDGE[m.to][m.d]] = s.turn + 1; if (s.put < 4) { s.put++; s.turn = s.put === 1 || s.put === 2 ? 1 - s.first : s.first; } else s.turn = 1 - s.turn; return u; }
function undo(s, m, u) { if (m.i >= 0) s.p[m.i] = u.from; if (m.d >= 0) s.w[EDGE[m.to][m.d]] = 0; s.turn = u.turn; s.put = u.put; }
const sure = (v) => (Math.abs(v) < 0.5 ? 0 : Math.sign(v) * WIN + v);                 // 갈린 판은 이긴 쪽이 확실히 낫고, 넓게 이길수록 더 낫다
/** 둘 차례 기준 값 */
function search(s, depth, a, b) {
  if (!(++nodes & 255) && performance.now() > stopAt) throw OUT; const sign = s.turn ? -1 : 1, kids = [];
  for (const m of moves(s)) { const u = doMove(s, m), raw = measure(s.p, s.w, s.turn), end = done, v = sign * (end ? sure(raw) : raw); undo(s, m, u); if (depth <= 1 || end) { if (v > a) { a = v; if (a >= b) return a; } } else kids.push({ m, v }); }
  if (depth <= 1) return a; kids.sort((x, y) => y.v - x.v); if (kids.length > WIDE[depth]) kids.length = WIDE[depth] || kids.length;
  for (const { m } of kids) { const u = doMove(s, m), flip = s.turn !== u.turn; let v; try { v = flip ? -search(s, depth - 1, -b, -a) : search(s, depth - 1, a, b); } finally { undo(s, m, u); } if (v > a) { a = v; if (a >= b) break; } }
  return a;
}
const WIDE = [0, 0, 60, 34, 22, 16, 12, 10, 10];                    // 깊은 곳일수록 좋아 보이는 수만 읽는다(남은 깊이별)
export const LEVELS = { easy: { depth: 1, ms: 200, noise: 5 }, normal: { depth: 2, ms: 500, noise: 1.6 }, hard: { depth: 8, ms: 1500, noise: 0 } };
/** @returns {Generator<void, any>} 마지막 값 = 고른 수 */
export function* think(s0, level, rnd = Math.random, ms) {
  const L = LEVELS[level], end = performance.now() + (ms ?? L.ms), s = { p: [...s0.p], w: [...s0.w], first: s0.first, turn: s0.turn, put: s0.put }, sign = s.turn ? -1 : 1;
  let list = moves(s).map((m) => { const u = doMove(s, m), raw = measure(s.p, s.w, s.turn), v = sign * (done ? sure(raw) : raw); undo(s, m, u); return { m, v, end: done }; }).sort((x, y) => y.v - x.v);
  if (list.length === 1) return list[0].m; if (L.depth === 1) return pick(list, L.noise, rnd);
  for (let d = 2; d <= L.depth; d++) {
    const next = []; let a = -Infinity; stopAt = end;
    try { for (const k of list.slice(0, d === 2 ? 400 : 60)) { let v = k.v; if (!k.end) { const u = doMove(s, k.m), flip = s.turn !== u.turn; try { v = flip ? -search(s, d - 1, -Infinity, L.noise ? Infinity : -a) : search(s, d - 1, L.noise ? -Infinity : a, Infinity); } finally { undo(s, k.m, u); } } next.push({ ...k, v }); if (v > a) a = v; yield; } } catch (e) { if (e !== OUT) throw e; if (next.length) { const seen = new Set(next.map((k) => k.m)); next.sort((x, y) => y.v - x.v); if (seen.has(list[0].m)) list = [next[0], ...list.filter((k) => k.m !== next[0].m)]; } break; }
    list = next.sort((x, y) => y.v - x.v); if (Math.abs(list[0].v) >= WIN) break;
  }
  return pick(list, L.noise, rnd);
}
const pick = (l, noise, rnd) => (noise ? l.map((k) => ({ m: k.m, v: Math.abs(k.v) >= WIN ? k.v : k.v + (rnd() - 0.5) * 2 * noise })).sort((x, y) => y.v - x.v) : l)[0].m;
