// 체스 컴퓨터: 깊이를 하나씩 늘리는 알파베타 + 잡는 수 끝까지 보기. 제너레이터라서 뿌리 수 하나마다 화면에 차례를 넘긴다
import { P, N, B, R, Q, K, gen, make, unmake, attacked, kingAt } from './rules.js';
const VAL = [0, 100, 320, 330, 500, 900, 0], WIN = 100000;
// 자리 점수: 0번(아래쪽) 기준, 위가 상대 진영. 1번은 위아래를 뒤집어 읽는다
const PST = { [P]: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  [N]: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  [B]: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  [R]: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  [Q]: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  [K]: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20] },
  END = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];
function evaluate(s) {                                         // 둘 차례 기준 점수
  const { b } = s; let v = 0, heavy = 0;
  for (let i = 0; i < 64; i++) { const t = Math.abs(b[i]); if (t > P && t < K) heavy += VAL[t]; }
  const late = heavy < 2600;                                      // 기물이 줄면 왕이 가운데로 나온다
  for (let i = 0; i < 64; i++) { const x = b[i]; if (!x) continue; const t = Math.abs(x), at = x > 0 ? i : 56 - i + 2 * (i & 7), w = VAL[t] + (t === K && late ? END : PST[t])[at]; v += x > 0 ? w : -w; }
  return s.turn ? -v : v;
}
let stopAt = Infinity, nodes = 0, killer = [];
const OUT = Symbol('시간 초과');
const rank = (m, d, first) => (first && m.from === first.from && m.to === first.to ? 1e6 : m.cap ? 10000 + VAL[m.cap] * 10 - VAL[m.type] : m.promo ? 9000 : killer[d] && killer[d].from === m.from && killer[d].to === m.to ? 8000 : 0);
const order = (ms, d, first) => { for (const m of ms) m.r = rank(m, d, first); return ms.sort((a, b) => b.r - a.r); };
function quiet(s, a, b) {                                      // 잡는 수가 남아 있는 동안은 더 본다
  if ((++nodes & 1023) === 0 && performance.now() > stopAt) throw OUT;
  const stand = evaluate(s); if (stand >= b) return stand; if (stand > a) a = stand; const p = s.turn;
  for (const m of order(gen(s, true), 0)) {
    const u = make(s, m); if (attacked(s.b, kingAt(s.b, p), 1 - p)) { unmake(s, m, u); continue; }
    const v = -quiet(s, -b, -a); unmake(s, m, u); if (v > a) { a = v; if (a >= b) break; }
  }
  return a;
}
function search(s, depth, ply, a, b) {
  if ((++nodes & 1023) === 0 && performance.now() > stopAt) throw OUT;
  const p = s.turn, check = attacked(s.b, kingAt(s.b, p), 1 - p); if (check) depth++;   // 체크는 한 수 더 본다
  if (depth <= 0) return quiet(s, a, b);
  let any = false;
  for (const m of order(gen(s), ply)) {
    const u = make(s, m); if (attacked(s.b, kingAt(s.b, p), 1 - p)) { unmake(s, m, u); continue; }
    any = true; const v = s.half >= 100 ? 0 : -search(s, depth - 1, ply + 1, -b, -a); unmake(s, m, u);
    if (v > a) { a = v; if (a >= b) { if (!m.cap) killer[ply] = m; break; } }
  }
  return any ? a : check ? -WIN + ply : 0;
}
export const LEVELS = { easy: { depth: 2, ms: 300 }, normal: { depth: 3, ms: 800 }, hard: { depth: 12, ms: 2200 } };
/** @returns {Generator<void, any>} 마지막 값 = 고른 수 */
export function* think(s0, level) {
  const L = LEVELS[level] || LEVELS.hard, end = performance.now() + L.ms, s = { ...s0, b: Int8Array.from(s0.b) }, p = s.turn; killer = [];
  let list = order(gen(s), 0).filter((m) => { const u = make(s, m), ok = !attacked(s.b, kingAt(s.b, p), 1 - p); unmake(s, m, u); return ok; }).map((m) => ({ m, v: 0 })), best = list[0];
  for (let d = 1; d <= L.depth && list.length > 1; d++) {
    const next = []; let a = -Infinity, cut = false;
    for (const { m } of list) {
      stopAt = end; const u = make(s, m); let v;
      try { v = -search(s, d - 1, 1, -Infinity, -a + 1); } catch (e) { unmake(s, m, u); if (e !== OUT) throw e; cut = true; break; }
      unmake(s, m, u); next.push({ m, v }); if (v > a) a = v; yield;
    }
    if (cut) { if (next.length && next[0].v >= best.v) best = next.reduce((x, y) => (y.v > x.v ? y : x)); break; }   // 가장 좋던 수를 먼저 보므로, 끊겼어도 그보다 나은 수가 나왔으면 바꾼다
    list = next.sort((x, y) => y.v - x.v); best = list[0]; if (Math.abs(best.v) > WIN - 100) break;
  }
  return best && { from: best.m.from, to: best.m.to };
}
export function thinkNow(s, level) { const g = think(s, level); for (;;) { const r = g.next(); if (r.done) return r.value; } }
