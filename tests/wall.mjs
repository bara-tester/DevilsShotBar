// 실행: node tests/wall.mjs [판수] [한 수 시간 ms]
import assert from 'node:assert/strict'; import * as R from '../src/wall/rules.js'; import { think } from '../src/wall/ai.js'; import { run } from '../src/card/ai.js';
const a = R.at, wall = (w, c, d) => { w = [...w]; w[R.edge(c, d)] = 1; return w; }, sort = (l) => [...l].sort((x, y) => x - y);
let s = R.initial(1); const order = []; while (s.put < 4) { order.push(s.turn); s = R.play(s, R.moves(s).find((m) => m.to === [a(0, 3), a(6, 3), a(3, 0), a(3, 6)][s.put])); } assert.deepEqual(order, [1, 0, 0, 1]); assert.equal(s.turn, 1); assert.equal(R.moves(R.initial()).length, 45);
// 사각: 한 방향으로 두 칸까지, 꺾지 못한다. 원형: 한 칸, 또는 한 칸 뒤 꺾어서 한 칸, 곧게 두 칸은 못 간다
const p = [a(3, 3), -1, -1, -1, -1, -1, -1, -1], q = [-1, -1, a(3, 3), -1, -1, -1, -1, -1], W = Array(98).fill(0);
assert.deepEqual(sort(R.reach(q, W, 2)), sort([a(2, 3), a(1, 3), a(4, 3), a(5, 3), a(3, 2), a(3, 1), a(3, 4), a(3, 5)])); assert.deepEqual(sort(R.reach(p, W, 0)), sort([a(2, 3), a(4, 3), a(3, 2), a(3, 4), a(2, 2), a(2, 4), a(4, 2), a(4, 4)]));
assert.ok(!R.reach(q, wall(W, a(3, 3), 0), 2).some((c) => c === a(2, 3) || c === a(1, 3))); assert.ok(R.reach(q, wall(W, a(2, 3), 0), 2).includes(a(2, 3)) && !R.reach(q, wall(W, a(2, 3), 0), 2).includes(a(1, 3)));
{ const r = [...q]; r[4] = a(2, 3); assert.ok(!R.reach(r, W, 2).includes(a(1, 3)), '말을 뛰어넘었다'); } assert.ok(R.reach(p, wall(W, a(3, 3), 0), 0).includes(a(2, 2)), '옆으로 돌아서는 갈 수 있다');
for (let c = 0; c < 49; c++) for (let d = 0; d < 4; d++) { const e = R.edge(c, d); if (e >= 0) assert.equal(e, R.edge(c + R.D[d], R.BACK(d))); }
// 끝: 세로 벽으로 가르면 넓은 쪽이 이긴다. 합이 같으면 큰 영역, 그것도 같으면 무승부
const cut = (cols, pos, turn = 0) => { let w = [...W]; for (const c of cols) for (let r = 0; r < 7; r++) w = wall(w, a(r, c), 1); const last = R.edge(a(6, cols[0]), 1); w[last] = 0; const S = { ...R.initial(), put: 4, p: pos, w, turn }; return S; };
{ const S = cut([2], [a(6, 1), a(0, 0), a(1, 0), a(2, 0), a(0, 6), a(1, 6), a(2, 6), a(3, 6)]), m = R.moves(S).find((x) => x.i === 0 && x.to === a(6, 2) && x.d === 1), n = R.play(S, m); assert.deepEqual(n.area, [21, 28]); assert.equal(n.winner, 1); assert.equal(n.why, 'area'); }
// 무작위 대국: 반드시 끝나고, 벽은 겹치지 않고, 넓이 합은 49를 넘지 않는다
let seed = 7; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647; let longest = 0, ends = {}; for (let g = 0; g < 1500; g++) { let z = R.initial(g % 2); while (z.winner < 0) { const l = R.moves(z), m = l[rnd() * l.length | 0]; if (m.d >= 0) assert.ok(!z.w[R.edge(m.to, m.d)]); z = R.play(z, m); assert.ok(z.ply < 100); } longest = Math.max(longest, z.ply); ends[z.why] = (ends[z.why] || 0) + 1; assert.ok(z.area[0] + z.area[1] <= 49); }
console.log('규칙 통과. 무작위 1,500판, 가장 긴 판', longest, '수,', JSON.stringify(ends));
const G = +process.argv[2] || 6, ms = +process.argv[3] || 150, duel = (A, B) => { const r = [0, 0, 0]; let first = 0; for (let g = 0; g < G; g++) { let z = R.initial(g % 2); while (z.winner < 0) { const L = z.turn ? B : A, m = run(think(z, L, rnd, Math.min(ms, 400))); assert.ok(R.moves(z).some((x) => x.i === m.i && x.to === m.to && x.d === m.d), '둘 수 없는 수'); z = R.play(z, m); } r[z.winner]++; if (z.winner === g % 2) first++; } console.log(`${A} 대 ${B}: ${r[0]}승 ${r[1]}패 ${r[2]}무, 선이 이긴 판 ${first}/${G}`); return r; };
duel('normal', 'easy'); duel('hard', 'normal'); duel('hard', 'hard');
