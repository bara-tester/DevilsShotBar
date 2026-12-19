// Top Shelf 규칙 시험: node tests/rack.mjs
import * as R from '../src/rack/rules.js'; import { think, view, belief, run, power } from '../src/rack/ai.js';
let n = 0; const ok = (name, v) => { n++; if (!v) { console.error('실패:', name); process.exitCode = 1; } }, eq = (name, a, b) => ok(`${name} ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`, JSON.stringify(a) === JSON.stringify(b));
const two = (a, b, f = 0) => R.pour(R.pour(R.initial(f), a), b);
eq('처음', [R.weight(R.START), R.initial().left, R.initial().chips], [49, [49, 49], [30, 30]]);
ok('금이 하나라도 많으면 이긴다', R.compare([1, 0, 0], [0, 6, 0]) > 0); ok('금이 같으면 은', R.compare([1, 2, 0], [1, 1, 9]) > 0); ok('금은이 같으면 동', R.compare([0, 1, 3], [0, 1, 2]) > 0);
eq('선의 무게', R.span(R.initial()), [1, 12]); let s = R.pour(R.initial(), [0, 6, 0]); eq('후의 무게', R.span(s), [10, 14]); ok('14g 가능', R.fits(s, 1, [3, 2, 1])); ok('15g 불가', !R.fits(s, 1, [3, 3, 0])); ok('금 4개 불가', !R.fits(R.initial(), 0, [4, 0, 0]));
s = two([1, 2, 1], [0, 4, 0]); eq('기본 샷', [s.chips, s.bet, s.phase, s.turn], [[27, 27], [3, 3], 'bet', 0]);
let t = R.act(s, 0); eq('선이 넘기면 후에게', [t.phase, t.turn], ['bet', 1]); eq('둘 다 넘기면 공개', R.act(t, 0).phase, 'show');
t = R.act(s, 5); eq('올리면 맞출 샷', R.limits(t), { call: 5, max: 22 }); t = R.act(t, 4); eq('다시 올림', [t.bet, t.turn], [[8, 12], 0]);
let w = R.show(R.act(t, 0)); eq('승자가 모두 가져가고 선', [w.chips, w.lead, w.turn, w.left], [[42, 18], 0, 0, [41, 41]]); eq('공개 기록', w.log[0].c, [[1, 2, 1], [0, 4, 0]]);
w = R.act(t, -1); eq('접으면 상대 승리, 공개 안 함', [w.chips, w.lead, w.log[0].c, w.log[0].fold], [[22, 38], 1, [null, null], true]);
w = R.show(R.act(R.act(two([0, 2, 0], [0, 2, 0], 1), 2), 0)); eq('비기면 넘어감', [w.carry, w.chips, w.lead, w.winner], [10, [25, 25], 1, -1]); w = R.show(R.act(R.act(R.pour(R.pour(w, [1, 0, 0]), [0, 1, 0]), 0), 0)); eq('다음 승자가 모두', [w.chips, w.carry], [[22, 38], 0]);
s = { ...R.initial(), left: [20, 5], stock: [[2, 4, 6], [0, 1, 3]] }; t = R.pour(s, [0, 4, 0]); eq('못 맞추는 무게면 끝', [t.winner, t.why, t.left], [0, 'weight', [20, 5]]); eq('7g은 맞출 수 있다', R.pour(s, [1, 2, 0]).winner, -1);
t = R.show(R.act(R.act(two([1, 0, 0], [0, 1, 0]), 27), 0)); eq('샷이 떨어지면 끝', [t.winner, t.why, t.chips], [0, 'shots', [60, 0]]);
eq('3잔만 남았으면 바로 공개', R.pour(R.pour({ ...R.initial(), chips: [57, 3] }, [0, 1, 0]), [0, 1, 0]).phase, 'show'); eq('올림은 상대 샷까지', R.limits(R.pour(R.pour({ ...R.initial(), chips: [50, 10] }, [0, 1, 0]), [0, 1, 0])).max, 7);
eq('기록 검사: 금 네 개는 불가능', R.stocks([{ w: 9, c: [3, 0, 0] }, { w: 3, c: [1, 0, 0] }]).length, 0); ok('기록 검사: 접은 판', R.stocks([{ w: 9, c: null }, { w: 3, c: [1, 0, 0] }]).length > 1);
// AI는 상대 조합을 모른다
const v = view(two([1, 2, 1], [0, 4, 1]), 0); ok('상대 조합이 넘어가지 않는다', !JSON.stringify(v).includes('[0,4,1]')); ok('접은 판도', !view(R.act(R.act(two([2, 0, 1], [0, 3, 1]), 3), -1), 0).log[0].c);
ok('표정은 센 조합일수록 크다', power([3, 0, 0]) === 1 && power([0, 0, 9]) === 0);
// 아무렇게나 600판: 샷과 술의 합이 맞고, 짐작에 진짜 재고가 늘 들어 있고, 쉬움이 규칙 안에서만 둔다
const any = (a) => a[Math.random() * a.length | 0]; let rounds = 0;
for (let g = 0; g < 600; g++) { let s = R.initial(g % 2), k = 0; while (s.winner < 0 && k++ < 500) { if (s.phase === 'show') { s = R.show(s); rounds++; continue; } const p = s.turn, vw = view(s, p), real = s.mix[1 - p] ? s.stock[1 - p].map((n, i) => n + s.mix[1 - p][i]) : s.stock[1 - p];
    ok('샷의 합', s.chips[0] + s.chips[1] + s.bet[0] + s.bet[1] + s.carry === 60); ok('남은 무게', s.stock.every((c, i) => R.weight(c) === s.left[i]));
    if (k % 5 === 0) ok('짐작에 진짜가 있다', belief(vw).some((b) => b.c.join() === real.join()));
    if (g % 3 === 0 && p) { const m = run(think(vw, 'easy')); if (s.phase === 'mix') { ok('쉬움 섞기', R.fits(s, p, m)); s = R.pour(s, m); } else { const { call, max } = R.limits(s); ok('쉬움 걸기', m <= max && (m >= 0 || call > 0)); s = R.act(s, m); } continue; }
    if (s.phase === 'mix') { const [a, b] = R.span(s), l = []; for (let w = a; w <= b; w++) l.push(...R.blends(w, s.stock[p])); s = R.pour(s, any(l)); } else { const { call, max } = R.limits(s), u = Math.random(); s = R.act(s, u < 0.2 && call ? -1 : u < 0.7 || !max ? 0 : 1 + Math.random() * Math.min(max, 6) | 0); } } ok('끝난다', s.winner >= 0); }
console.log(process.exitCode ? '문제 있음' : `rack 통과: ${n}개 확인, 공개 ${rounds}번`);
