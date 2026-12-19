// 알파베타 탐색. 제너레이터라서 뿌리 수 하나마다 화면에 차례를 넘긴다.
import { moves, play, attacked, kingAt, campRow, reach, owner, JANG, SANG, WANG, JA, HU } from './rules.js';
const VAL = { [JANG]: 50, [SANG]: 42, [WANG]: 0, [JA]: 15, [HU]: 62 }, WIN = 10000;

function evaluate(s) {                                         // 둘 차례 기준 점수
  let v = 0;
  for (let i = 0; i < 12; i++) {
    const x = s.b[i];
    if (!x) continue;
    const p = owner(x), t = Math.abs(x);
    v += (p ? -1 : 1) * (VAL[t] + reach(p, t, i).length * 2);
  }
  for (const t of [JANG, SANG, JA]) v += (s.h[0][t] - s.h[1][t]) * (VAL[t] + 6);
  return s.turn ? -v : v;
}
const order = (s, ms) => ms.sort((a, b) => rank(s, b) - rank(s, a));
const rank = (s, m) => (m.from < 0 ? 0 : s.b[m.to] ? 100 + (Math.abs(s.b[m.to]) === WANG ? 1000 : VAL[Math.abs(s.b[m.to])]) : m.type === WANG ? 2 : 1);

let stopAt = Infinity;
const OUT = Symbol('시간 초과');
function search(s, depth, a, b) {
  if (s.winner >= 0) return s.winner === s.turn ? WIN + depth : -WIN - depth;
  // 왕을 바로 잡을 수 있으면 이긴 판이다
  if (attacked(s.b, kingAt(s.b, 1 - s.turn), 1 - s.turn)) return WIN + depth - 1;
  if (depth <= 0) return evaluate(s);
  if (performance.now() > stopAt) throw OUT;
  for (const m of order(s, moves(s))) {
    const v = -search(play(s, m, false), depth - 1, -b, -a);
    if (v > a) { a = v; if (a >= b) break; }
  }
  return a;
}
export const LEVELS = {
  easy: { depth: 1, ms: 200, noise: 30 }, normal: { depth: 3, ms: 600, noise: 8 }, hard: { depth: 12, ms: 1500, noise: 0 },
};
/** @returns {Generator<void, any>} 마지막 값 = 고른 수 */
export function* think(s, level, rnd = Math.random) {
  const L = LEVELS[level], end = performance.now() + L.ms;
  let list = order(s, moves(s)).map((m) => ({ m, v: 0 })), best = list[0];
  for (let d = 1; d <= L.depth; d++) {
    const next = []; let a = -Infinity;
    try {
      for (const { m } of list) {
        stopAt = end;
        const n = play(s, m);
        let v = n.winner === 2 ? 0 : -search(n, d - 1, -Infinity, L.noise ? Infinity : -a);
        if (L.noise && Math.abs(v) < WIN) v += (rnd() - 0.5) * 2 * L.noise;
        next.push({ m, v });
        if (v > a) a = v;
        yield;
      }
    } catch (e) { if (e !== OUT) throw e; break; }
    list = next.sort((x, y) => y.v - x.v); best = list[0];
    if (Math.abs(best.v) >= WIN) break;
  }
  return best.m;
}
export function thinkNow(s, level, rnd) { const g = think(s, level, rnd); for (;;) { const r = g.next(); if (r.done) return r.value; } }
