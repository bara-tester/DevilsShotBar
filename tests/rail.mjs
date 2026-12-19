// 실행: node tests/rail.mjs [판수]
import assert from 'node:assert/strict';
import * as R from '../src/rail/rules.js'; import { think, deal, winning, survey } from '../src/rail/ai.js'; import { run } from '../src/card/ai.js';
const a = R.at, H = 5, V = 10, RD = 3, DL = 6, UL = 12, UR = 9, go = (s, ...l) => l.reduce((x, mv) => { assert.ok(R.legal(x, mv), '둘 수 없는 수 ' + JSON.stringify(mv)); return R.play(x, mv); }, s);
let s = R.initial(); assert.equal(R.spots(s).length, 6); assert.equal(s.left, 16);
// 놓는 법: 맞닿은 칸에서 시작, 일렬, 이어지게, 세 개까지. 철로가 연결될 필요는 없다
assert.ok(R.legal(s, [[a(0, 1), V]])); assert.ok(!R.legal(s, [[a(0, 2), V]])); assert.ok(R.legal(s, [[a(0, 1), H], [a(0, 2), H], [a(0, 3), H]])); assert.ok(!R.legal(s, [[a(0, 1), H], [a(0, 3), H]])); assert.ok(!R.legal(s, [[a(0, 1), H], [a(1, 1), H], [a(1, 2), H]]));
assert.ok(R.legal(s, [[a(2, 1), H], [a(1, 1), H]])); assert.ok(!R.legal(s, [[a(0, 0), H]])); assert.ok(!R.legal(s, [[a(2, 0), 15]])); assert.ok(!R.legal(s, [])); assert.ok(!R.legal(s, [0, 1, 2, 3].map((i) => [a(2 + i, 0), H]))); assert.ok(!R.legal(s, [[R.at(7, 0), H], [R.at(-6, 1), H]]));
assert.deepEqual(R.spots(s, [a(2, 0)]).sort((x, y) => x - y), [a(2, -1), a(3, 0), a(2, 1)]); assert.deepEqual(R.spots(s, [a(2, 0), a(3, 0)]), [a(4, 0)]); assert.equal(R.spots(s, [a(2, 0), a(3, 0), a(4, 0)]).length, 0);
// 완성: 위로 도는 가장 작은 순환선. 마지막 타일을 놓은 쪽이 이긴다
s = go(R.initial(0), [[a(2, 0), UL]], [[a(2, -1), DL], [a(1, -1), H], [a(0, -1), H]]); assert.equal(s.winner, -1); assert.equal(s.left, 12); const t = go(s, [[a(-1, -1), RD], [a(-1, 0), UR]]); assert.deepEqual([t.winner, t.why, t.loop.length], [0, 'loop', 8]);
// 순환선 밖에 타일이 하나라도 있으면 완성이 아니다
let u = go(s, [[a(0, 1), H]]); u = go(u, [[a(-1, -1), RD], [a(-1, 0), UR]]); assert.equal(u.winner, -1); assert.deepEqual([R.declare(u).winner, R.declare(u).why], [u.turn, 'dead']);
// 불가능 선언: 길이 있으면 상대가 완성해 이긴다
const d = R.declare(s); assert.deepEqual([d.winner, d.why], [1 - s.turn, 'proof']); assert.ok(d.show.length <= s.left); { const b = s.b.slice(); for (const [i, v] of d.show) b[i] = v; assert.ok(R.circuit(b)); }
// 순환선 목록과 풀이: tools/rail-solve.cpp의 결과와 맞는가
assert.equal(R.loops().length, 23162); for (const l of R.loops()) { const b = R.initial().b; for (let i = 0; i < l.length; i += 2) b[l[i]] = l[i + 1]; assert.ok(R.circuit(b)); }
const v = survey(R.initial().b); assert.deepEqual([v.all, v.safe, v.good.length], [588, 588, 20]); assert.ok(v.good.every((m) => m.length === 3 && R.legal(R.initial(), m)));
for (let i = 0; i < 200; i++) { const m = deal(R.initial(1)), q = R.play(R.initial(1), m); assert.ok(R.legal(R.initial(1), m) && m.length < 3 && winning(q.b)); }
console.log('규칙 점검 통과');
let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), N = +process.argv[2] || 100, some = (l) => l[Math.floor(rnd() * l.length)];
const any = (s) => { const p = [], n = 1 + Math.floor(rnd() * Math.min(3, s.left)); while (p.length < n) { const l = R.spots(s, p); if (!l.length) break; p.push(some(l)); } return p.map((i) => [i, some(R.SHAPES)]); };
const near = (s) => { const L = R.loops(), f = R.fits(s.b); if (!f.length) return null; const n = 16 - s.left; return f.map((k) => L[k]).filter((l) => l.length / 2 <= n + 3).map((l) => { const r = []; for (let i = 0; i < l.length; i += 2) if (!s.b[l[i]]) r.push([l[i], l[i + 1]]); return r; }).find((r) => R.legal(s, r)); };
/** 사람 흉내: 길이 남게 놓고, 끝낼 수 있으면 끝내고, 불가능하면 선언한다. careful이면 바로 완성당하는 수를 피한다 */
const player = (miss, careful) => (s) => { const w = near(s); if (w === null) return s.left && rnd() < miss ? any(s) : 'no'; if (w && rnd() >= miss) return w; let m; for (let i = 0; i < 60; i++) { const k = some(R.fits(s.b)), l = R.loops()[k]; m = any(s).map(([c]) => { for (let i = 0; i < l.length; i += 2) if (l[i] === c) return [c, l[i + 1]]; return [c, 0]; }); if (m.some((x) => !x[1])) { m = null; continue; } if (!careful || rnd() < miss || !near(R.play(s, m))) return m; } return m || any(s); };
const WHO = { random: (s) => (!R.fits(s.b).length && (rnd() < 0.5 || !s.left) ? 'no' : any(s)), novice: player(0.3, false), good: player(0.05, true) }; let slow = 0;
function arena(p, q, n, hard) { const w = [0, 0]; let ply = 0, no = 0; for (let g = 0; g < n; g++) { let s = R.initial(hard ? 1 : g % 2); if (hard) s = R.play(s, deal(s, rnd)); while (s.winner < 0) { const who = s.turn ? q : p, t0 = performance.now(), m = WHO[who] ? WHO[who](s) : run(think(s, who, rnd)); if (!WHO[who]) slow = Math.max(slow, performance.now() - t0); if (m !== 'no') assert.ok(R.legal(s, m), who + JSON.stringify(m)); s = m === 'no' ? R.declare(s) : R.play(s, m); } w[s.winner]++; ply += s.ply; if (s.why !== 'loop') no++; }
  console.log(`${p} ${w[0]} : ${w[1]} ${q}, 평균 ${(ply / n).toFixed(1)}수, 선언으로 끝남 ${no}${hard ? ' (첫 수 무작위)' : ''}`); return w; }
for (const p of ['random', 'novice', 'good']) for (const q of ['easy', 'normal']) arena(p, q, N); arena('normal', 'easy', N);
for (const p of ['novice', 'good', 'normal']) arena(p, 'hard', N, true);
assert.equal(arena('hard', 'hard', 30, true)[0], 30);               // 어려움의 약속: 사람 쪽에는 늘 이기는 길이 있다
console.log('가장 긴 생각', Math.round(slow), 'ms');
