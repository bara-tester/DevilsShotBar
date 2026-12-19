// 상대의 뒤집힌 카드는 보지 않는다. 남은 카드로 가능한 순서를 여러 번 추측해 탐색하고, 평균이 가장 좋은 수를 고른다.
import { moves, play, clone, owner, HOME, KING } from './rules.js';
const WIN = 1000;
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const all = () => [0, 1, 2, 3, 4];

function evaluate(s) {
  let v = 0;
  for (let i = 0; i < 30; i++) { const x = s.b[i]; if (!x) continue; const p = owner(x), g = p ? -1 : 1;
    if (Math.abs(x) === KING) v += g * (10 - Math.abs((i / 5 | 0) - (HOME[1 - p] / 5 | 0)) - Math.abs(i % 5 - 2)) * 2.5;
    else v += g * (24 + (p ? (i / 5 | 0) : 5 - (i / 5 | 0)) * 0.8 - Math.abs(i % 5 - 2) * 0.5); }
  return s.turn ? -v : v;
}
/** 탐색용 상태: 순서가 떨어진 뒤의 카드도 채워 둔다 */
function fill(s, me, rnd) {
  const n = clone(s), foe = 1 - me;
  if (!n.need[foe]) {                                            // 앞면 한 장만 믿고 나머지는 추측
    const rest = shuffle(all().filter((c) => !n.used[foe].includes(c) && c !== n.q[foe][0]), rnd);
    n.q[foe] = [n.q[foe][0], ...rest.slice(0, n.q[foe].length - 1)];
  } else n.q[foe] = shuffle(all(), rnd).slice(0, n.need[foe]);
  for (const p of [0, 1]) { n.q[p].push(...shuffle(all(), rnd)); n.need[p] = 0; }
  return n;
}
function search(s, d, a, b) {
  if (s.winner >= 0) return s.winner === 2 ? 0 : s.winner === s.turn ? WIN + d : -WIN - d;
  if (d <= 0) return evaluate(s);
  const ms = moves(s);
  if (!ms[0].pass) ms.sort((x, y) => Math.abs(s.b[y.to]) - Math.abs(s.b[x.to]));
  for (const m of ms) { const v = -search(play(s, m), d - 1, -b, -a); if (v > a) { a = v; if (a >= b) break; } }
  return a;
}
export const LEVELS = { easy: { n: 2, depth: 1, orders: 1, noise: 14 }, normal: { n: 6, depth: 3, orders: 16, noise: 3 }, hard: { n: 14, depth: 4, orders: 40, noise: 0 } };

/** 둘 수를 고른다. s.q[상대]의 뒤쪽 값은 읽지 않는다 */
export function* think(s, level, rnd = Math.random) {
  const L = LEVELS[level], me = s.turn, list = moves(s).map((m) => ({ m, v: (rnd() - 0.5) * 2 * L.noise * L.n }));
  if (list.length < 2) return list[0].m;
  for (let k = 0; k < L.n; k++) {
    const f = fill(s, me, rnd);
    for (const x of list) { x.v -= search(play(f, x.m), L.depth - 1, -Infinity, Infinity); }
    yield;
  }
  return list.reduce((a, b) => (b.v > a.v ? b : a)).m;
}
/** 카드 순서를 고른다 */
export function* arrange(s, me, level, rnd = Math.random) {
  const L = LEVELS[level], k = s.need[me]; let best = null;
  for (let t = 0; t < L.orders; t++) {
    const order = shuffle(all(), rnd).slice(0, k); let v = 0;
    if (L.orders > 1) for (let j = 0; j < 3; j++) { const n = clone(s); n.q[me] = order.slice(); n.used[me] = []; n.need[me] = 0; const f = fill(n, me, rnd); v += (f.turn === me ? 1 : -1) * search(f, L.depth, -Infinity, Infinity); }
    if (!best || v > best.v) best = { v, order };
    yield;
  }
  return best.order;
}
/** 상대가 볼 수 있는 것만 남긴 상태(워커에 넘길 때도 쓴다) */
export function hide(s, me) { const n = clone(s), f = 1 - me; n.q[f] = n.q[f].map((c, i) => (i ? -1 : c)); if (s.need[me] && s.ply === 0) { n.q[f] = []; n.need[f] = f === s.first ? 5 : 4; } return n; }
export const run = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
