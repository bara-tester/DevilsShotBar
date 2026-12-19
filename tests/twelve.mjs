// 실행: node tests/twelve.mjs
import assert from 'node:assert/strict';
import * as R from '../src/twelve/rules.js';
import { thinkNow } from '../src/twelve/ai.js';
const at = (pieces, turn = 0, h0 = {}, h1 = {}) => {
  const s = R.initial(turn); s.b.fill(0); for (const [i, v] of pieces) s.b[i] = v;
  Object.assign(s.h[0], h0); Object.assign(s.h[1], h1); return s;
};
const to = (s, from) => R.moves(s).filter((m) => m.from === from).map((m) => m.to).sort((a, b) => a - b);
const { JANG, SANG, WANG, JA, HU } = R;
// 시작 배치: 점대칭, 첫 수 4가지(장1, 왕2, 자1)
let s = R.initial();
assert.deepEqual([...s.b].map((v) => -v || 0).reverse(), [...s.b]);
assert.equal(R.moves(s).length, 4);
// 이동 방향(가운데 칸 4)
for (const [t, want] of [[JANG, [1, 3, 5, 7]], [SANG, [0, 2, 6, 8]], [WANG, [0, 1, 2, 3, 5, 6, 7, 8]], [JA, [1]], [HU, [0, 1, 2, 3, 5, 7]]]) assert.deepEqual(to(at([[4, t]]), 4), want);
assert.deepEqual(to(at([[4, -HU]], 1), 4), [1, 3, 5, 6, 7, 8]);      // 위쪽 편은 반대 방향
// 자는 상대 진영에서 후가 된다, 잡힌 후는 자로 돌아간다
s = R.play(at([[3, JA], [10, WANG], [1, -WANG]]), { from: 3, to: 0, type: JA }); assert.equal(s.b[0], HU);
s = R.play(at([[4, HU], [5, -JANG], [10, WANG], [2, -WANG]], 1), { from: 5, to: 4, type: JANG }); assert.equal(s.h[1][JA], 1);
// 놓기: 빈칸만, 상대 진영 불가
s = at([[10, WANG], [1, -WANG]], 0, { [JA]: 1 });
assert.deepEqual(to(s, -1), [3, 4, 5, 6, 7, 8, 9, 11]);
s = R.play(s, { from: -1, to: 5, type: JA }); assert.equal(s.b[5], JA); assert.equal(s.h[0][JA], 0); assert.equal(s.turn, 1);
// 왕 잡기
s = R.play(at([[4, JANG], [1, -WANG], [10, WANG]]), { from: 4, to: 1, type: JANG }); assert.deepEqual([s.winner, s.reason], [0, 'capture']);
// 침입: 들어간 순간은 승리가 아니고, 상대가 한 수 둔 뒤 승리. 잡히면 패배
s = R.play(at([[3, WANG], [8, -WANG], [2, -SANG]]), { from: 3, to: 0, type: WANG }); assert.equal(s.winner, -1);
assert.deepEqual([R.play(s, { from: 8, to: 5, type: WANG }).winner, R.play(s, { from: 8, to: 5, type: WANG }).reason], [0, 'camp']);
s = R.play(at([[3, WANG], [8, -WANG], [1, -JANG]]), { from: 3, to: 0, type: WANG }); assert.equal(R.play(s, { from: 1, to: 0, type: JANG }).winner, 1);
// 같은 국면 3번 = 무승부
s = R.initial();
for (const m of Array(2).fill([{ from: 11, to: 8, type: 1 }, { from: 0, to: 3, type: 1 }, { from: 8, to: 11, type: 1 }, { from: 3, to: 0, type: 1 }]).flat()) s = R.play(s, m);
assert.deepEqual([s.winner, s.reason], [2, 'repeat']);
// AI: 왕을 잡을 수 있으면 잡고, 왕이 노려지면 피한다
assert.equal(thinkNow(at([[4, JANG], [1, -WANG], [10, WANG]]), 'hard').to, 1);
s = at([[10, WANG], [7, -JANG], [9, SANG], [1, -WANG]]); s = R.play(s, thinkNow(s, 'normal')); assert.ok(!R.attacked(s.b, R.kingAt(s.b, 0), 0));
// 대국: 모든 수가 합법, 말의 총수 8 유지, 강한 쪽이 이긴다
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const arena = (A, B, n) => { const w = [0, 0, 0, 0]; let max = 0;
  for (let g = 0; g < n; g++) { let s = R.initial(g % 2), k = 0;
    while (s.winner < 0 && k++ < 300) { const t0 = performance.now(), m = thinkNow(s, s.turn ? B : A, rnd); max = Math.max(max, performance.now() - t0);
      assert.ok(R.moves(s).some((x) => x.from === m.from && x.to === m.to && x.type === m.type)); s = R.play(s, m);
      assert.equal([...s.b].filter(Boolean).length + s.h.flat().reduce((a, b) => a + b, 0), s.reason === 'capture' ? 7 : 8); }
    w[s.winner < 0 ? 3 : s.winner]++; } return `${A} ${w[0]}승 / ${B} ${w[1]}승 / 무 ${w[2]} / 미결 ${w[3]}, 최장 ${max | 0}ms`; };
console.log(arena('normal', 'easy', 40)); console.log(arena('hard', 'normal', +process.argv[2] || 6)); console.log('규칙 점검 통과');
