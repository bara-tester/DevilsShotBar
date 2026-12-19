// 실행: node tests/card.mjs
import assert from 'node:assert/strict';
import * as R from '../src/card/rules.js';
import { think, arrange, hide, run } from '../src/card/ai.js';
const at = (ps, q0, q1 = [0], turn = 0) => { const s = R.initial(turn); s.b.fill(0); for (const [i, v] of ps) s.b[i] = v; s.q = [q0, q1]; s.need = [0, 0]; return s; };
const T = (ps, i, c) => R.targets(at(ps, [c]).b, i, c).sort((a, b) => a - b);
let s = R.initial(0);
assert.deepEqual([...s.b].map((v) => -v || 0).reverse(), [...s.b]); assert.deepEqual(s.need, [5, 4]); assert.deepEqual(R.initial(1).need, [4, 5]);
// 다섯 카드의 이동(2행 2열 = 12)
assert.deepEqual(T([[12, 1]], 12, 0), [7, 11, 13, 17]); assert.deepEqual(T([[12, 1]], 12, 1), [6, 7, 8, 11, 13, 16, 17, 18]);
assert.deepEqual(T([[12, 1]], 12, 2), [2, 10, 14, 22]); assert.deepEqual(T([[12, 1]], 12, 3), [0, 4, 6, 8, 16, 18, 20, 24]);
assert.deepEqual(T([[12, 1]], 12, 4), [1, 3, 5, 9, 15, 19, 21, 23]);
// 기린과 코끼리는 사이 말에 막히고 말은 넘는다. 내 말 위로는 못 간다
assert.ok(!T([[12, 1], [7, -1]], 12, 2).includes(2)); assert.ok(!T([[12, 1], [6, 1]], 12, 3).includes(0)); assert.ok(T([[12, 1], [6, -1]], 12, 3).includes(6));
assert.ok(T([[12, 1], [7, 1], [6, 1]], 12, 4).includes(1)); assert.ok(!T([[12, 1], [1, 1]], 12, 4).includes(1));
// 승리: 큰 말 잡기, 상대 시작 칸. 작은 말이 시작 칸에 가는 건 승리가 아니다
s = R.play(at([[7, 1], [2, -2], [27, 2]], [0]), { from: 7, to: 2 }); assert.deepEqual([s.winner, s.reason], [0, 'capture']);
s = R.play(at([[7, 2], [10, -2]], [0]), { from: 7, to: 2 }); assert.deepEqual([s.winner, s.reason], [0, 'home']);
s = R.play(at([[7, 1], [10, -2], [27, 2]], [0]), { from: 7, to: 2 }); assert.equal(s.winner, -1);
// 둘 수 없으면 넘긴다
s = at([[25, 2], [20, 1], [26, 1], [2, -2]], [0]); s.b[15] = s.b[21] = s.b[27] = 1; s.b[10] = s.b[16] = s.b[22] = s.b[28] = 1;
assert.deepEqual(R.moves(at([[27, 2], [17, 1], [2, -2]], [2])).some((m) => m.from === 27 && m.to === 17), false);
// 묶음 흐름: 후공은 4장 뒤(8수째) 다시 정하고, 그때 선공은 아직 한 장이 남는다
s = R.setOrder(R.setOrder(R.initial(0), 0, [0, 1, 0 + 2, 3, 4]), 1, [0, 1, 2, 3]);
assert.throws(() => R.setOrder(R.initial(0), 1, [0, 1, 2, 3, 4]));
let g = 0; while (!R.ordering(s).length && s.winner < 0) { const ms = R.moves(s); s = R.play(s, ms[g++ % ms.length]); }
if (s.winner < 0) { assert.equal(s.ply, 8); assert.deepEqual(R.ordering(s), [1]); assert.equal(s.turn, 0); assert.equal(s.q[0].length, 1); assert.equal(s.need[1], 5); }
// 60수 제한
s = at([[27, 2], [21, 1], [2, -2]], [0]); s.ply = 59; s = R.play(s, { from: 21, to: 20 }); assert.deepEqual([s.winner, s.reason], [0, 'limit']);
// AI: 이기는 수를 두고, 뒤집힌 카드를 몰라도(-1) 돌아간다
assert.equal(run(think(at([[7, 1], [2, -2], [27, 2], [20, 1]], [0, 1]), 'normal')).to, 2);
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); let peak = [0, 0];
const arena = (A, B, n) => { const w = [0, 0, 0], why = {}; let len = 0;
  for (let k = 0; k < n; k++) { let s = R.initial(k % 2);
    while (s.winner < 0) { const o = R.ordering(s), t0 = performance.now();
      if (o.length) { const p = o[0]; const ord = run(arrange(hide(s, p), p, p ? B : A, rnd)); s = R.setOrder(s, p, ord); peak[0] = Math.max(peak[0], performance.now() - t0); }
      else { const m = run(think(hide(s, s.turn), s.turn ? B : A, rnd)); assert.ok(R.moves(s).some((x) => x.from === m.from && x.to === m.to)); s = R.play(s, m); peak[1] = Math.max(peak[1], performance.now() - t0); } }
    w[s.winner]++; why[s.reason] = (why[s.reason] || 0) + 1; len += s.ply; }
  return `${A} ${w[0]}승 / ${B} ${w[1]}승 / 무 ${w[2]}, 평균 ${len / n | 0}수, ${JSON.stringify(why)}`; };
console.log(arena('normal', 'easy', 40)); console.log(arena('hard', 'normal', +process.argv[2] || 30)); console.log(arena('hard', 'easy', 20));
console.log(`최장 순서 ${peak[0] | 0}ms, 수 ${peak[1] | 0}ms`); console.log('카드장기 규칙 점검 통과');
