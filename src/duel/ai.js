// 상대가 낸 숫자는 모른다. 색과 승패에 맞는 숫자를 추측해 남은 판을 여러 번 두어 보고 고른다.
import { tiles, color, judge, ROUNDS } from './rules.js';
/** 한쪽이 알 수 있는 것만 남긴다(워커에도 이것만 넘긴다) */
export const view = (s, me) => ({ hand: s.hand[me], pts: [s.pts[me], s.pts[1 - me]], on: s.on === null ? -1 : color(s.on), log: s.log.map(({ t, w }) => ({ mine: t[me], c: color(t[1 - me]), w: w === 2 ? 2 : w === me ? 0 : 1 })) });
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
/** 상대가 낸 숫자를 조건에 맞게 하나 추측해, 남은 손과 지금 내놓은 타일을 돌려준다 */
function guess(v, rnd) {
  const all = tiles(), slots = v.log.map((r) => all.filter((n) => color(n) === r.c && judge(r.mine, n) === r.w)); if (v.on >= 0) slots.push(all.filter((n) => color(n) === v.on));
  const got = slots.map(() => -1), used = new Set(), last = slots.length - 1;
  const go = (k) => {
    if (!k) return true; let b = -1, f = null;
    slots.forEach((s, i) => { if (got[i] >= 0) return; const q = s.filter((n) => !used.has(n)); if (!f || q.length < f.length) { b = i; f = q; } });
    for (const n of f.map((n) => [rnd(), n]).sort((x, y) => x[0] - y[0])) { got[b] = n[1]; used.add(n[1]); if (go(k - 1)) return true; used.delete(n[1]); got[b] = -1; }
    return false;
  };
  go(slots.length); return { hand: all.filter((n) => !used.has(n)), on: v.on >= 0 ? got[last] : -1, past: got };
}
/** 내가 x를 낸 뒤 끝까지 마구잡이로 두었을 때의 결과: 이기면 1, 지면 -1 */
function rollout(v, x, g, rnd) {
  const a = v.hand.filter((n) => n !== x), b = g.hand.slice(), y = g.on >= 0 ? g.on : pick(b, rnd); if (g.on < 0) b.splice(b.indexOf(y), 1);
  let [p, q] = v.pts, left = ROUNDS - v.log.length - 1; const add = (w) => { if (w === 0) p++; else if (w === 1) q++; }; add(judge(x, y));
  while (left > 0 && Math.abs(p - q) <= left) { const m = a.splice(Math.floor(rnd() * a.length), 1)[0], n = b.splice(Math.floor(rnd() * b.length), 1)[0]; add(judge(m, n)); left--; }
  return Math.sign(p - q);
}
/** 추측한 상대가 되어 짧게 생각해 본다. c는 내가 먼저 낸 타일의 색(-1이면 상대가 선) */
function reply(v, g, hand, c, rnd) {
  const u = { hand, pts: [v.pts[1], v.pts[0]], on: c, log: v.log.map((r, i) => ({ mine: g.past[i], c: color(r.mine), w: r.w === 2 ? 2 : 1 - r.w })) };
  return run(think(u, 'lite', rnd));
}
export const LEVELS = { easy: { n: 0 }, lite: { n: 10 }, normal: { n: 60 }, hard: { n: 160, deep: true } };
export function* think(v, level, rnd = Math.random) {
  const { n: N, deep } = LEVELS[level]; if (!N || v.hand.length < 2) return pick(v.hand, rnd);
  const sum = v.hand.map(() => 0);
  for (let k = 0; k < N; k++) {
    const g = guess(v, rnd), seen = [];
    if (deep && g.on >= 0) { const all = [...g.hand, g.on]; for (let q = 0; q < 4; q++) { const y = reply(v, g, all, -1, rnd); if (color(y) === v.on) { g.on = y; g.hand = all.filter((n) => n !== y); break; } } }   // 상대가 낼 법한 타일로 바꾼다
    v.hand.forEach((x, i) => {
      if (deep && v.on < 0) { const c = color(x), y = seen[c] ??= reply(v, g, g.hand, c, rnd); sum[i] += rollout(v, x, { hand: g.hand.filter((n) => n !== y), on: y }, rnd); }       // 내 색을 본 상대의 답
      else sum[i] += rollout(v, x, g, rnd);
    });
    if (deep || k % 40 === 39) yield;
  }
  const top = Math.max(...sum), near = v.hand.filter((_, i) => top - sum[i] <= N * 0.06);                 // 비슷하게 좋은 수는 섞어 내서 읽히지 않게 한다
  return pick(near, rnd);
}
export const run = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
