import assert from 'node:assert/strict'; import * as R from '../src/duel/rules.js'; import { think, view, run } from '../src/duel/ai.js';
assert.deepEqual(R.tiles(), [1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.equal(R.tiles().filter((n) => !R.color(n)).length, 4);
assert.equal(R.judge(9, 1), 1); assert.equal(R.judge(1, 9), 0); assert.equal(R.judge(9, 2), 0); assert.equal(R.judge(1, 8), 1); assert.equal(R.judge(4, 4), 2);
const seq = (s, ...a) => a.reduce(R.play, s);
let s = seq(R.initial(0), 3, 5); assert.deepEqual([s.pts, s.lead, s.turn], [[0, 1], 1, 1]);            // 진 쪽이 아니라 이긴 쪽이 선
s = seq(s, 4, 4); assert.deepEqual([s.pts, s.turn, s.log[1].w], [[0, 1], 1, 2]);                        // 비기면 선 유지
s = R.initial(0); for (const n of R.tiles()) s = seq(s, n, n); assert.deepEqual([s.tie, s.winner, s.pts], [true, -1, [0, 0]]); s = R.extend(s); assert.deepEqual([s.hand[1].length, s.log.length, s.rounds, s.tie], [9, 0, 9, false]);
s = seq(R.initial(0), 9, 2, 8, 3, 7, 4, 6, 5); assert.deepEqual([s.pts, s.winner], [[4, 0], -1]); s = seq(s, 1, 1, 2, 6, 7, 3, 8, 4); assert.deepEqual([s.pts, s.winner], [[4, 3], -1]); s = seq(s, 9, 5); assert.deepEqual([s.pts, s.tie], [[4, 4], true]);
s = seq(R.initial(0), 9, 2, 8, 3, 7, 4, 6, 5, 4, 1); assert.equal(s.winner, 0);                           // 뒤집을 수 없으면 바로 끝
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function match(a, b, first) { let g = R.initial(first); for (let k = 0; k < 200; k++) { if (g.winner >= 0) return g.winner; if (g.tie) { g = R.extend(g); continue; } const v = view(g, g.turn); assert.ok(!('t' in (v.log[0] || {}))); const n = run(think(v, g.turn ? b : a, rnd)); assert.ok(g.hand[g.turn].includes(n)); g = R.play(g, n); } return 2; }
for (const [a, b, n] of [['normal', 'easy', 200], ['hard', 'easy', 200], ['hard', 'normal', 400]]) { const w = [0, 0, 0]; let t0 = performance.now(); for (let i = 0; i < n; i++) w[match(a, b, i % 2)]++; console.log(`${a} 대 ${b}: ${w[0]}승 ${w[1]}패`, Math.round((performance.now() - t0) / n) + 'ms/판'); }
console.log('흑과 백 규칙 점검 통과');
