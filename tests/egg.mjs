// 실행: node tests/egg.mjs. 이스터에그 조건, 계정과 합치기, 저장할 것이 있는지
import assert from 'node:assert/strict';
import { createEggs, crown, EGGS, LONG, MANY, TAPS } from '../src/egg.js';
const store = new Map(), pref = { get: (k, d) => store.get(k) ?? d, set: (k, v) => store.set(k, v) }, seen = [], box = { replaceChildren() {} };
const make = () => createEggs({ pref, ids: ['twelve', 'card'], box, found: (e) => seen.push(e.id) });
let e = make(); e.use('');
e.over('twelve', 'win', LONG - 1); assert.deepEqual(seen, []); e.over('twelve', 'quit', LONG + 5); assert.deepEqual(seen, []); assert.equal(e.plays('twelve'), 1);
e.over('card', 'win', LONG + 5); assert.deepEqual(seen, []); e.over('twelve', 'lose', LONG); assert.deepEqual(seen, ['long']); e.over('twelve', 'lose', LONG); assert.deepEqual(seen, ['long']);
for (let i = 0; i < TAPS - 1; i++) assert.equal(e.tap(), false); e.miss(); for (let i = 0; i < TAPS - 1; i++) assert.equal(e.tap(), false); assert.equal(e.tap(), true); assert.equal(e.tap(), false); assert.equal(e.has('chess'), false);
e.win('chess'); e.win('chess'); assert.deepEqual(seen, ['long', 'chess']); assert.deepEqual(crown(e.record().eggs, [3, 15]), [48, 15]); assert.deepEqual(crown(['long'], [3, 15]), [3, 15]); assert.deepEqual(crown(null, [3, 15]), [3, 15]); assert.equal(crown(['chess'], null), null);
for (let i = e.plays('card'); i < MANY - 1; i++) e.over('card', 'draw', 3); assert.equal(e.has('regular'), false); e.over('card', 'win', 3); assert.deepEqual(seen, ['long', 'chess', 'regular']);
assert.deepEqual(e.record(), { eggs: ['chess', 'long', 'regular'], stats: { twelve: 3, card: MANY } });
// 새로 만들어도 이 브라우저의 기록이 남고, 계정마다 따로다
e = make(); e.use(''); assert.equal(e.has('long'), true); e.use('acct'); assert.deepEqual(e.record(), { eggs: [], stats: {} });
// 계정 기록과 합친다: 찾은 것은 합집합, 판 수는 큰 쪽. 이상한 값은 버린다
e.over('twelve', 'win', 5); e.link({ eggs: ['chess', 7, 'later'], stats: { twelve: 40, card: -3, road: 9 } }); assert.deepEqual(e.record(), { eggs: ['chess', 'later'], stats: { twelve: 40 } });
assert.equal(e.ahead({ eggs: ['chess', 'later'], stats: { twelve: 40 } }), false); assert.equal(e.ahead({ eggs: ['chess'], stats: { twelve: 40 } }), true); assert.equal(e.ahead({ eggs: ['chess', 'later'], stats: { twelve: 39 } }), true); assert.equal(e.ahead(null), true);
assert.equal(new Set(EGGS.map((x) => x.id)).size, EGGS.length); console.log(`이스터에그 점검 통과: ${EGGS.length}개`);
