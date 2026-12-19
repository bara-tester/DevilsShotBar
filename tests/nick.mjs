// 별명: 번호 묶기, 희귀 낱말 확률, 넘기기
import assert from 'node:assert';
import { ADJ, DRINK, ICON, KING, CROWN, king, pack, unpack, nickText, pairText, draw, after, RARE, toRank, fromRank } from '../src/nick.js';
import { read } from '../src/net.js';
for (let a = 0; a < ADJ.length; a++) for (let b = 0; b < DRINK.length; b++) assert.deepEqual(unpack(pack([a, b])), [a, b]);
for (const bad of [0, -1, 1.5, NaN, pack([ADJ.length, 0]), pack([0, DRINK.length]), 1e9]) assert.equal(unpack(bad), null); assert.equal(nickText(0), '');
assert.equal(read({ id: 'x', state: { n: pack([1, 2]) } }).n, pack([1, 2])); assert.equal(read({ id: 'x', state: { n: 'CEO' } }).n, 0);
for (const l of [ADJ, DRINK]) { assert(l.length <= 256); assert.equal(new Set(l.map((x) => x[0])).size, l.length); let i = 0; for (let k = 0; k < l.length * 2; k++) { i = after(l, i); assert(!l[i][2]); }
  let rare = 0; const N = 200000; for (let k = 0; k < N; k++) if (l[draw(l)][2]) rare++; assert(Math.abs(rare / N - RARE) < 0.002, `희귀 비율 ${rare / N}`); }
assert.equal(ICON.length, DRINK.length); for (let a = 0; a < ADJ.length; a++) for (let b = 0; b < DRINK.length; b++) { const k = toRank([a, b]); assert(k > 0 && k < 2000); assert.deepEqual(fromRank(k), [a, b]); } assert.equal(fromRank(0), null); assert.equal(fromRank(1999), null);
// 체스왕: 주사위에는 없고 꾸밈말 자리를 대신한다. 전송 값과 랭킹 번호 모두 오간다
assert(KING >= ADJ.length && KING < 49); assert.deepEqual(king([3, 5]), [KING, 5]); assert.equal(king(null), null); for (let b = 0; b < DRINK.length; b++) { assert.deepEqual(unpack(pack([KING, b])), [KING, b]); const k = toRank([KING, b]); assert(k > 0 && k < 2000); assert.deepEqual(fromRank(k), [KING, b]); assert(pack([KING, b]) < 65536); }
assert.equal(pairText([KING, 15]), `${CROWN[0]} ${DRINK[15][0]}`); assert.equal(nickText(pack(king([0, 15]))), '체스왕 진'); assert(!ADJ.some((x) => x[0] === CROWN[0])); assert.equal(read({ id: 'x', state: { n: pack([KING, 2]) } }).n, pack([KING, 2]));
const longest = (k) => Math.max(...ADJ.map((x) => x[k].length)) + 1 + Math.max(...DRINK.map((x) => x[k].length));
console.log(`별명 점검 통과: 꾸밈말 ${ADJ.length} × 술 ${DRINK.length} = ${ADJ.length * DRINK.length}가지, 가장 긴 별명 한국어 ${longest(0)}자, 영어 ${longest(1)}자`);
