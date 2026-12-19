// 상대의 배치는 모른다. 지금까지 본 색과 숫자에 맞는 배치를 여럿 추측해 끝까지 두어 보고 고른다.
import { CUPS, LIMIT, rows, shade, sum, fits } from './rules.js';
/** 한쪽이 알 수 있는 것만 남긴다(워커에도 이것만 넘긴다). on은 상대가 먼저 낸 잔의 색 */
export const view = (s, me) => ({ row: s.rows[me], left: s.left[me], pts: [s.pts[me], s.pts[1 - me]], on: s.on === null ? -1 : shade(s.on), seen: s.log.map(({ c, t }) => ({ s: shade(c[1 - me]), n: t[1 - me] })) });
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
let field = null;
/** 합을 꽉 채운 배치들. 서로 무작위로 맞붙였을 때의 평균 득점순 */
function strong() {
  if (field) return field; const full = rows().filter((r) => sum(r) === LIMIT), n = Array(10).fill(0); for (const r of full) for (const x of r) n[x]++;
  const below = n.map((_, x) => n.slice(0, x).reduce((a, b) => a + b, 0)), score = (r) => r.reduce((a, x) => a + below[x] - (n.reduce((p, q) => p + q, 0) - below[x] - n[x]), 0);
  return (field = full.map((r) => [score(r), r]).sort((a, b) => b[0] - a[0]).map((x) => x[1]));
}
export function* arrange(level, rnd = Math.random) {
  if (level === 'easy') return pick(rows().filter((r) => sum(r) >= 22), rnd);
  const f = strong(); return pick(f.slice(0, Math.ceil(f.length * (level === 'hard' ? 0.3 : 0.8))), rnd);
}
/** 나와 상대의 남은 숫자로 끝까지 둔다. 낸 쪽의 답: 이길 수 있는 가장 작은 수, 없으면 가장 작은 수(가끔은 아무거나) */
function rollout(a, b, p, q, lead, smart, rnd) {
  while (a.length && Math.abs(p - q) <= a.length) {
    const L = lead ? b : a, F = lead ? a : b, x = L.splice(Math.floor(rnd() * L.length), 1)[0]; let j = Math.floor(rnd() * F.length);
    if (rnd() < smart) { j = -1; F.forEach((n, i) => { if (n > x && (j < 0 || n < F[j])) j = i; }); if (j < 0) F.forEach((n, i) => { if (j < 0 || n < F[j]) j = i; }); }
    const y = F.splice(j, 1)[0]; if (x !== y) { const won = x > y === !lead; if (won) p++; else q++; lead = won ? 0 : 1; }
  }
  return Math.sign(p - q);
}
export const LEVELS = { easy: { n: 0 }, normal: { n: 80, smart: 0 }, hard: { n: 900, smart: 0.45 } };
/** 고른 잔의 자리를 준다 */
export function* think(v, level, rnd = Math.random) {
  const { n: N, smart } = LEVELS[level]; if (!N || v.left.length < 2) return pick(v.left, rnd);
  let pool = []; const add = (list) => { for (const r of list) { const free = fits(r, v.seen); if (free && (v.on < 0 || free.some((i) => shade(i) === v.on))) pool.push([r, free]); } };
  add(strong()); if (pool.length < 5) add(rows().filter((r) => sum(r) < LIMIT)); if (!pool.length) return pick(v.left, rnd); yield;
  const score = v.left.map(() => 0);
  for (let k = 0; k < N; k++) {
    const [r, free] = pick(pool, rnd), on = v.on < 0 ? -1 : pick(free.filter((i) => shade(i) === v.on), rnd);
    v.left.forEach((c, i) => {
      const x = v.row[c], a = v.left.filter((z) => z !== c).map((z) => v.row[z]); let [p, q] = v.pts, b = free, y, lead = v.on < 0 ? 0 : 1;
      if (on >= 0) { y = r[on]; b = free.filter((z) => z !== on); }
      else { const opp = free.map((z) => r[z]); let j = Math.floor(rnd() * opp.length);
        if (rnd() < smart) { const lo = shade(c), mid = lo === 3 ? 4 : rnd() < 0.5 ? [1, 2, 3][lo] : [8, 6, 5][lo]; j = -1; opp.forEach((n, z) => { if (n > mid && (j < 0 || n < opp[j])) j = z; }); if (j < 0) j = opp.indexOf(Math.min(...opp)); }   // 색만 보고 맞서는 상대
        y = opp[j]; b = free.filter((_, z) => z !== j); }
      if (x !== y) { if (x > y) { p++; lead = 0; } else { q++; lead = 1; } } score[i] += rollout(a, b.map((z) => r[z]), p, q, lead, smart, rnd);
    });
    if (k % 40 === 39) yield;
  }
  const top = Math.max(...score), near = v.left.filter((_, i) => top - score[i] <= N * 0.03); return pick(near, rnd);
}
export const run = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
