// 쿼리도 컴퓨터: 두 말이 끝줄까지 남은 걸음을 견주며 알파베타로 몇 수 앞을 읽는다. 벽은 상대의 지름길을 막는 것만 깊이 본다
import { D, GOAL, blockers, can, field, moves, open, row, steps } from './rules.js';
const WIN = 1000, OUT = Symbol('시간 초과'), F = [new Uint8Array(49), new Uint8Array(49)];
/** 둘 차례(q) 기준 값 */
function measure(s) { const q = s.turn, me = field(s.w, q, F[q])[s.p[q]], op = field(s.w, 1 - q, F[1 - q])[s.p[1 - q]], a = s.left[q], b = s.left[1 - q];
  if (!a && !b && Math.abs(s.p[0] - s.p[1]) > 14) return op >= me ? 40 + op - me : me - op > 1 ? -40 + op - me : op - me;       // 벽이 다 떨어지고 멀리 떨어졌으면 걸음 수 싸움이다
  return op - me + 0.5 + 0.42 * (a - b) + (me < 3 ? 0.3 : 0) - (op < 3 ? 0.3 : 0); }
/** 초록 기준 앞선 정도 */
export const estimate = (s) => (s.turn ? -1 : 1) * measure({ ...s, w: [...s.w] });
const act = (s, m) => { const q = s.turn, was = s.p[q]; if (m.to !== undefined) s.p[q] = m.to; else if (m.k !== undefined) { s.w[m.k] = m.o; s.left[q]--; } s.turn = 1 - q; return was; };
const undo = (s, m, was) => { const q = s.turn = 1 - s.turn; if (m.to !== undefined) s.p[q] = was; else if (m.k !== undefined) { s.w[m.k] = 0; s.left[q]++; } };
const won = (m, q) => m.to !== undefined && row(m.to) === GOAL[q];
/** 상대의 가장 짧은 길 하나를 막는 벽들과 말 걸음. 길이를 늘리는 벽은 반드시 이 안에 있다 */
function tries(s) {
  const q = s.turn, out = steps(s.p, s.w, q).map((to) => ({ to })); if (!s.left[q]) return out.length ? out : [{ pass: 1 }];
  const f = field(s.w, 1 - q, F[1 - q]).slice(), seen = new Set(); for (let c = s.p[1 - q]; f[c];) { let n = c; for (let d = 0; d < 4; d++) if (open(s.w, c, d) && f[c + D[d]] === f[c] - 1) { for (const [k, o] of blockers(c, d)) seen.add(k * 2 + o - 1); if (n === c) n = c + D[d]; } c = n; }
  for (const v of seen) { const k = v >> 1, o = (v & 1) + 1; if (can(s, k, o)) out.push({ k, o }); } return out.length ? out : [{ pass: 1 }];
}
let stopAt = Infinity, nodes = 0; const WIDE = [0, 99, 24, 16, 12, 10, 9, 8, 8, 8, 8];
function search(s, depth, a, b, ply) {
  if (!(++nodes & 63) && performance.now() > stopAt) throw OUT; if (!depth) return measure(s); const q = s.turn, list = tries(s); if (list.some((m) => won(m, q))) return WIN - ply;
  let kids = list; if (depth > 1) { kids = list.map((m) => { const u = act(s, m), v = -measure(s); undo(s, m, u); return { m, v }; }).sort((x, y) => y.v - x.v).slice(0, WIDE[depth] || 8).map((k) => k.m); }
  for (const m of kids) { const u = act(s, m); let v; try { v = -search(s, depth - 1, -b, -a, ply + 1); } finally { undo(s, m, u); } if (v > a) { a = v; if (a >= b) break; } } return a;
}
export const LEVELS = { easy: { depth: 1, ms: 200, noise: 2.5 }, normal: { depth: 2, ms: 500, noise: 1 }, hard: { depth: 10, ms: 1500, noise: 0 } };
/** @returns {Generator<void, any>} 마지막 값 = 고른 수 */
export function* think(s0, level, rnd = Math.random, ms) {
  const L = LEVELS[level], end = performance.now() + (ms ?? L.ms), s = { p: [...s0.p], w: [...s0.w], left: [...s0.left], turn: s0.turn }, q = s.turn, all = moves(s), win = all.find((m) => won(m, q)); if (win) return win; if (all.length === 1) return all[0];
  let list = all.map((m) => { const u = act(s, m), v = -measure(s) + rnd() * 0.05; undo(s, m, u); return { m, v }; }).sort((x, y) => y.v - x.v);   // 값이 같은 수 사이에서는 아무거나 고른다
  for (let d = 2; d <= L.depth; d++) {
    const next = []; let a = -Infinity; stopAt = end;
    try { for (const k of list.slice(0, d < 4 ? 80 : 30)) { const u = act(s, k.m); let v; try { v = -search(s, d - 1, -Infinity, L.noise ? Infinity : -a, 1); } finally { undo(s, k.m, u); } next.push({ m: k.m, v }); if (v > a) a = v; yield; } } catch (e) { if (e !== OUT) throw e; if (next.length) { next.sort((x, y) => y.v - x.v); list = [next[0], ...list.filter((k) => k.m !== next[0].m)]; } break; }
    list = next.sort((x, y) => y.v - x.v); if (Math.abs(list[0].v) > WIN - 60) break;
  }
  return (L.noise ? list.map((k) => ({ m: k.m, v: k.v + (Math.abs(k.v) > WIN - 60 ? 0 : (rnd() - 0.5) * 2 * L.noise) })).sort((x, y) => y.v - x.v) : list)[0].m;
}
