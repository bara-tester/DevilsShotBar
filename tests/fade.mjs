import assert from 'node:assert/strict'; import * as R from '../src/fade/rules.js'; import { think, arrange, view, run } from '../src/fade/ai.js';
assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(R.shade), [0, 1, 2, 3, 2, 1, 0]);
for (const [row, ok] of [[[0, 1, 2, 4, 6, 8, 9], true], [[0, 1, 2, 4, 6, 9, 9], false], [[3, 3, 3, 4, 4, 5, 5], false], [[2, 1, 3, 4, 5, 6, 7], false], [[0, 0, 1, 1, 9, 9, 9], false], [[1, 1, 2, 2, 3, 3, 4], true], [[1, 2, 3], false]]) assert.equal(R.valid(row), ok, row.join());
const all = R.rows(); assert.ok(all.every(R.valid)); assert.equal(new Set(all.map(String)).size, all.length); let n = 0; const go = (r) => { if (r.length === 7) { if (R.valid(r)) n++; return; } for (let x = r.at(-1) ?? 0; x < 10; x++) go([...r, x]); }; go([]); assert.equal(n, all.length);
let s = R.place(R.place(R.initial(0), 0, [0, 1, 2, 4, 6, 8, 9]), 1, [1, 1, 3, 4, 5, 8, 8]);
s = R.play(s, 6); assert.deepEqual([s.on, s.turn], [6, 1]); s = R.play(s, 0); assert.deepEqual([s.pts, s.turn, s.log[0].t], [[1, 0], 0, [9, 1]]);   // 큰 수가 1점, 이긴 쪽이 선
s = R.play(R.play(s, 0), 1); assert.deepEqual([s.pts, s.turn], [[1, 1], 1]); s = R.play(R.play(s, 3), 3); assert.deepEqual([s.pts, s.turn, s.log[2].w], [[1, 1], 1, 2]);   // 비기면 선 유지
assert.deepEqual(R.fits([0, 1, 2, 4, 6, 8, 9], [{ s: 0, n: 9 }, { s: 1, n: 1 }]), [0, 2, 3, 4, 5]); assert.equal(R.fits([0, 1, 2, 4, 6, 8, 9], [{ s: 0, n: 8 }]), null);
let e = R.place(R.place(R.initial(1), 0, all[9]), 1, all[9]); for (let k = 0; k < 7; k++) e = R.play(R.play(e, k), k); assert.equal(e.tie, true); e = R.extend(e); assert.deepEqual([e.rows, e.turn, e.rounds, e.log.length], [[null, null], 1, 7, 0]);
e = R.place(R.place(R.initial(0), 0, [2, 2, 3, 3, 4, 8, 8]), 1, [0, 0, 1, 1, 2, 2, 3]); for (const [a, b] of [[0, 0], [1, 1], [2, 2], [3, 3]]) e = R.play(R.play(e, a), b); assert.deepEqual([e.pts, e.winner], [[4, 0], 0]);   // 뒤집을 수 없으면 끝
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function match(L, first) { let g = R.initial(first); for (let k = 0; k < 300; k++) { if (g.winner >= 0) return g.winner; if (g.tie) g = R.extend(g); if (!g.rows[0]) for (const p of [0, 1]) { const r = run(arrange(L[p], rnd)); assert.ok(R.valid(r)); g = R.place(g, p, r); }
  const v = view(g, g.turn); assert.ok(!JSON.stringify(v).includes('rows')); const i = run(think(v, L[g.turn], rnd)); assert.ok(g.left[g.turn].includes(i)); g = R.play(g, i); } return 2; }
for (const [a, b, N] of [['normal', 'easy', 300], ['hard', 'easy', 300], ['hard', 'normal', 500]]) { const w = [0, 0, 0], t = performance.now(); for (let i = 0; i < N; i++) w[match([a, b], i % 2)]++; console.log(`${a} 대 ${b}: ${w.slice(0, 2).join(' : ')}`, Math.round((performance.now() - t) / N) + 'ms/판'); }
console.log('그라데이션 규칙 점검 통과, 가능한 배치', all.length);
