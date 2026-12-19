// 실행: node tests/cover.mjs [판수]
import assert from 'node:assert/strict';
import * as R from '../src/cover/rules.js'; import { think, run, win, lost } from '../src/cover/ai.js';
const go = (s, ...l) => l.reduce((x, [z, from, to]) => { assert.ok(R.moves(x).some((m) => m.z === z && m.from === from && m.to === to), `둘 수 없는 수 ${[z, from, to]}`); return R.play(x, { z, from, to }); }, s);
let s = R.initial(); assert.equal(R.moves(s).length, 27); assert.deepEqual(R.hand(s, 0), [2, 2, 2]);
s = go(s, [1, -1, 4]); assert.deepEqual(R.top(s.m, 4), { p: 0, z: 1 });
assert.ok(!R.moves(s).some((m) => m.to === 4 && m.z < 2));                                   // 같은 크기나 큰 잔은 못 덮는다
s = go(s, [2, -1, 4]); assert.ok(!R.moves(s).some((m) => m.from === 4));                          // 덮인 잔은 못 움직인다
let t = go(R.initial(), [0, -1, 0], [0, -1, 3], [0, -1, 1], [0, -1, 4]); assert.equal(go(t, [1, -1, 2]).winner, 0);                  // 줄 완성, 크기는 섞여도 된다
t = go(R.initial(), [0, -1, 0], [2, -1, 8], [2, -1, 0]); assert.deepEqual(R.top(t.m, 0), { p: 0, z: 2 });                           // 자기 잔도 덮는다
// 들어서 상대 줄이 드러나면 진다. 그 줄을 다시 덮으면 괜찮다
t = { ...R.initial(0), m: [0, 0] }; t.m = [1 << 18 + 1, 1 << 0 | 1 << 1 | 1 << 9 + 2]; assert.deepEqual([R.play(t, { z: 2, from: 1, to: 8 }).winner, R.play(t, { z: 2, from: 1, to: 8 }).why], [1, 'reveal']); assert.equal(R.play(t, { z: 2, from: 1, to: 0 }).winner, -1);
t = { ...R.initial(0), m: [1 << 18 + 1 | 1 << 9 + 6 | 1 << 9 + 7, 1 << 0 | 1 << 1 | 1 << 9 + 2] }; assert.equal(R.play(t, { z: 2, from: 1, to: 8 }).winner, 1);   // 동시에 완성되면 상대 승
// 같은 판 세 번 = 무승부
t = go(R.initial(), [2, -1, 0], [2, -1, 8]); for (let i = 0; i < 3 && t.winner < 0; i++) for (const m of [[2, 0, 1], [2, 8, 7], [2, 1, 0], [2, 7, 8]]) if (t.winner < 0) t = go(t, m); assert.deepEqual([t.winner, t.why], [2, 'repeat']);
// 풀이: tools/gobblet-solve.c의 결과와 맞는가
assert.ok(win(0, 1 << 9 + 4, 13) && win(0, 1 << 9 + 1, 13)); assert.ok(lost(0, 1 << 18 + 4, 12) && lost(0, 1 << 18, 12) && lost(0, 1 << 1, 12)); assert.ok(!lost(0, 1 << 0, 12)); assert.ok(!win(0, 0, 11));
for (let i = 0; i < 60; i++) { const { s: q, p, mv } = R.deal(); assert.equal(p, mv.z === 1 ? 1 : 0); assert.equal(q.turn, 1 - p); }
console.log('규칙 점검 통과');
let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), N = +process.argv[2] || 60;
const random = (s) => { const l = R.moves(s); return l[Math.floor(rnd() * l.length)]; };
/** 사람 흉내: 바로 이기는 수를 두고 바로 지는 수를 피한다 */
const player = (n, miss) => (s) => { const l = R.moves(s), p = s.turn; if (rnd() < miss) return l[Math.floor(rnd() * l.length)]; const o = l.map((m) => ({ m, q: R.play(s, m) })), w = o.find((x) => x.q.winner === p); if (w) return w.m; for (let k = n; k > 0; k -= 2) { const ok = o.filter((x) => x.q.winner < 0 && !win(x.q.m[1 - p], x.q.m[p], k)); if (ok.length) { if (k > 1) { const z = ok.find((x) => lost(x.q.m[1 - p], x.q.m[p], k - 1)); if (z) return z.m; } return ok[Math.floor(rnd() * ok.length)].m; } } return l[Math.floor(rnd() * l.length)]; };
const WHO = { random, novice: player(1, 0.15), good: player(3, 0), expert: player(7, 0) }; let slow = 0;
function arena(a, b, n, dealt) { const w = [0, 0, 0, 0]; let ply = 0; for (let g = 0; g < n; g++) { let s = dealt ? R.deal(rnd).s : R.initial(g % 2); while (s.winner < 0 && s.ply < 200) { const who = s.turn ? b : a, t0 = performance.now(), m = WHO[who] ? WHO[who](s) : run(think(s, who, rnd)); if (!WHO[who]) slow = Math.max(slow, performance.now() - t0); assert.ok(R.moves(s).some((x) => x.z === m.z && x.from === m.from && x.to === m.to)); s = R.play(s, m); } w[s.winner < 0 ? 3 : s.winner]++; ply += s.ply; }
  console.log(`${a} ${w[0]} : ${w[1]} ${b}, 무 ${w[2]}, 미결 ${w[3]}, 평균 ${(ply / n).toFixed(1)}수${dealt ? ' (첫 잔 무작위)' : ''}`); return w; }
for (const a of ['random', 'novice', 'good', 'expert']) for (const b of ['easy', 'normal']) arena(a, b, N); arena('normal', 'easy', N);
for (const a of ['novice', 'good', 'expert', 'normal']) arena(a, 'hard', Math.ceil(N / 4), true); // 어려움의 약속: 사람 쪽에는 늘 이기는 길이 있다. 완벽하게 두면 서른 판 모두 이긴다
{ const w = arena('hard', 'hard', 30, true); assert.equal(w[0], 30); }
console.log('가장 긴 생각', Math.round(slow), 'ms');
