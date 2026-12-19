// 실행: node tests/story.mjs. 스토리 진행 값(커지기만 하는지)과 대본이 빠짐없는지 본다
import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import os from 'node:os'; import path from 'node:path';
const dir = import.meta.dirname, esbuild = (await import('esbuild')).default;
globalThis.Image = class {}; globalThis.matchMedia = () => ({ matches: false }); globalThis.Path2D = class {};
const code = (await esbuild.build({ stdin: { contents: "export * from './story.js'; export * from './days.js'; export * as CARD from './card/rules.js';", resolveDir: dir + '/../src' }, bundle: true, write: false, format: 'esm' })).outputFiles[0].text, { readTale, winTale, DAYS, FACES, ASK, AGAIN, DRAW, NEAR, CARD, seeEnd, seeLast, seeFour, LAST, ENDS, REDO, FINAL } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
for (let m = 0; m < 64; m++) { let v = 0; for (let d = 0; d < 6; d++) { assert.equal(readTale(v).d, d); const w = winTale(v, d, !!(m >> d & 1)); assert.ok(w > v); v = w; assert.equal(winTale(v, d, false), v); } assert.deepEqual(readTale(v), { d: 6, gold: m, seen: 0, last: 0, three: 0, four: 0 });
  for (const l of [[], [0], [1], [0, 1], [1, 0, 1]]) { let w = v; for (const k of l) { const u = seeEnd(w, k); assert.ok(u >= w && u < 320); w = u; } const seen = l.reduce((a, k) => a | 1 << k, 0); assert.deepEqual(readTale(w), { d: 6, gold: m, seen, last: 0, three: 0, four: 0 });
    for (const [path, three, four] of [[[seeLast], 1, 0], [[seeFour], 0, 1], [[seeLast, seeFour], 1, 1], [[seeFour, seeLast], 1, 1]]) {   // 7일째의 두 엔딩은 금색 비트와 상관없이, 어느 순서로 봐도 커지기만 한다
      let g = w; for (const f of path) { const u = f(g); assert.ok(u > g && u < 343); assert.equal(f(u), u); g = u; } assert.deepEqual(readTale(g), { d: 6, gold: 63, seen, last: 1, three, four });
      for (const k of [0, 1]) { const u = seeEnd(g, k); assert.ok(u >= g && u < 343); assert.deepEqual(readTale(u), { d: 6, gold: 63, seen: seen | 1 << k, last: 1, three, four }); assert.equal(seeEnd(u, k), u); } for (let d = 0; d < 6; d++) assert.equal(winTale(g, d, true), g); } } }
for (let v = 0; v < 63; v++) { assert.equal(seeLast(v), v); assert.equal(seeFour(v), v); }   // 여섯 날을 끝내기 전에는 7일째도 엔딩 4도 없다
assert.equal(winTale(0, 1, true), 0);                              // 아직 열리지 않은 날은 세지 않는다
const line = (s) => { if (s.bg) return; if (s.pick) { assert.ok(s.pick.length > 1); for (const [ko, en, ...more] of s.pick) { assert.ok(ko && en); more.forEach(line); } return; } assert.ok(s.ko && s.en, JSON.stringify(s)); assert.ok(s.n || FACES.includes(s.face)); assert.ok(!/[가-힣]/.test(s.en) && !/[·—]/.test(s.ko + s.en)); };
for (const D of DAYS) { [...D.intro, ...D.win, D.back].forEach(line); assert.ok(D.cut[0].length <= 26 && D.cut[1].length <= 60); for (const l of Object.values(D.say).flat()) { assert.equal(l.length, 2); assert.ok(l[0].length <= 40 && l[1].length <= 70, l.join()); } }
[...ASK.day, ASK.rules, ASK.tutor, ASK.late, ASK.miss, ASK.gold, ASK.pencil, ASK.silver, ASK.inked, AGAIN.first, AGAIN.second, AGAIN.pour, AGAIN.stronger, AGAIN.softer, AGAIN.same, AGAIN.slow, DRAW, LAST.lead, LAST.ask, ENDS.map((x) => x.scenes), REDO.first, REDO.day, REDO.final, REDO.deal, REDO.win, REDO.all, REDO.lost, REDO.crown, REDO.pour, REDO.deal2, REDO.win2, REDO.gilt, REDO.lost2].flat(2).forEach(line);
for (const D of DAYS) assert.ok(NEAR[D.game], D.game + '의 컷씬 조건이 없다');
// 3일째 컷씬: 손님이 둔 직후, 다음 공개 카드로 왕을 잡거나 왕의 시작 칸에 들어갈 수 있을 때만
assert.deepEqual(DAYS.map((D) => D.game).slice(0, 3), ['cover', 'twelve', 'card']);
{ const at = (cells, q) => { const s = CARD.initial(0); s.b.fill(0); for (const [i, v] of cells) s.b[i] = v; s.need = [0, 0]; s.q = [q, [0, 1]]; s.turn = 1; return s; }, near = (...a) => NEAR.card(CARD, at(...a));
  assert.equal(near([[27, 2], [7, 1], [2, -2]], [0, 4]), true);     // 쥐: 왕 바로 아래의 작은 잔
  assert.equal(near([[27, 2], [7, 1], [2, -2]], [4, 0]), false);    // 같은 자리라도 앞 카드가 말이면 아니다
  assert.equal(near([[7, 2], [10, -2]], [0]), true);                // 내 왕이 상대 왕의 시작 칸 앞
  assert.equal(near([[27, 2], [7, 1], [10, -2]], [0]), false);      // 작은 잔은 시작 칸에 들어가도 이기지 않는다
  assert.equal(near([[27, 2], [12, 1], [7, -1], [2, -2]], [2]), false); assert.equal(near([[27, 2], [12, 1], [2, -2]], [2]), true);   // 기린은 사이가 막히면 못 간다
  assert.equal(near([[27, 2], [7, 1], [2, -2]], []), false);        // 묶음을 다 써서 다음 카드가 없다
  assert.equal(near([[22, 2], [27, -2], [2, -1]], [2]), false); }
assert.equal(DAYS.length, 6); assert.equal(seeEnd(30, 0), 30);
{ const s = (a, b, n, more) => ({ pts: [a, b], log: Array(n).fill(0), ...more }), duel = (...a) => NEAR.duel({ ROUNDS: 9 }, s(...a)), fade = (...a) => NEAR.fade({ CUPS: 7 }, s(...a)); assert.ok(duel(4, 0, 4)); assert.ok(duel(4, 3, 7)); assert.ok(!duel(2, 2, 7)); assert.ok(!duel(1, 4, 7)); assert.ok(!duel(2, 0, 2)); assert.ok(fade(3, 2, 5)); assert.ok(!fade(1, 0, 1)); assert.ok(NEAR.rack({}, { chips: [45, 15] }) && !NEAR.rack({}, { chips: [44, 16] })); }
// 7일째: 대본, 말풍선 길이, 넷째 판의 컷씬 조건
[...FINAL.tease, ...FINAL.intro, ...FINAL.next.flat(), FINAL.back, ...FINAL.again, FINAL.retry, ...FINAL.win, FINAL.hold, ...FINAL.mend, ...FINAL.stay].forEach(line); for (const o of [...FINAL.give, FINAL.end, FINAL.end4]) assert.ok(o[0] && o[1] && !/[가-힣]/.test(o[1])); assert.equal(FINAL.next.length, 3); assert.ok(FINAL.cut[0].length <= 16); for (const l of Object.values(FINAL.say).flat()) assert.ok(l[0].length <= 40 && l[1].length <= 70, l.join());
assert.ok(NEAR.road({ row: (c) => c / 7 | 0, GOAL: [0, 6] }, { p: [10, 3] }) && !NEAR.road({ row: (c) => c / 7 | 0, GOAL: [0, 6] }, { p: [20, 3] }));
console.log('스토리 점검 통과');
