// 실행: node tests/chess.mjs. 체스 규칙(perft)과 끝나는 조건, 컴퓨터가 수를 두는지
import assert from 'node:assert/strict';
import * as R from '../src/chess/rules.js';
import { thinkNow } from '../src/chess/ai.js';
const perft = (s, d) => { if (!d) return 1; let n = 0; const p = s.turn; for (const m of R.gen(s)) { const u = R.make(s, m); if (!R.attacked(s.b, R.kingAt(s.b, p), 1 - p)) n += perft(s, d - 1); R.unmake(s, m, u); } return n; };
/** FEN(백 = 0번)에서 상태를 만든다 */
const fen = (f) => { const [rows, turn, cast, ep] = f.split(' '), s = R.initial(0), b = s.b.fill(0); let i = 0; for (const ch of rows) { if (ch === '/') continue; if (ch > '0' && ch < '9') { i += +ch; continue; } const t = ' pnbrqk'.indexOf(ch.toLowerCase()); b[i++] = ch === ch.toLowerCase() ? -t : t; }
  s.turn = turn === 'w' ? 0 : 1; s.castle = (cast.includes('K') ? 1 : 0) | (cast.includes('Q') ? 2 : 0) | (cast.includes('k') ? 4 : 0) | (cast.includes('q') ? 8 : 0); s.ep = ep === '-' ? -1 : (8 - +ep[1]) * 8 + ep.charCodeAt(0) - 97; return s; };
const before = (s) => JSON.stringify([[...s.b], s.turn, s.castle, s.ep, s.half]);
for (const [f, counts] of [['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', [20, 400, 8902, 197281]], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', [48, 2039, 97862]], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', [14, 191, 2812, 43238]]]) {
  const s = fen(f), was = before(s); counts.forEach((n, d) => assert.equal(perft(s, d + 1), n, `${f} 깊이 ${d + 1}`)); assert.equal(before(s), was); }
// 승급: 퀸으로만 바뀐다(이 세 국면은 이 깊이까지 승급이 없어 표준 perft 값과 같다)
{ const s = fen('8/P6k/8/8/8/8/8/K7 w - -'), m = R.moves(s).filter((x) => x.from === 8); assert.equal(m.length, 1); const n = R.play(s, m[0]); assert.equal(n.b[0], R.Q); assert.equal(n.b[8], 0); }
// 선이 1번이어도 같은 규칙이다
assert.equal(perft(R.initial(1), 3), 8902);
// 바보 메이트: 2수 만에 끝난다
{ let s = R.initial(0); const go = (a, b) => { const sq = (t) => (8 - +t[1]) * 8 + t.charCodeAt(0) - 97, m = R.moves(s).find((x) => x.from === sq(a) && x.to === sq(b)); assert.ok(m, a + b); s = R.play(s, m); };
  go('f2', 'f3'); go('e7', 'e5'); go('g2', 'g4'); assert.equal(s.winner, -1); go('d8', 'h4'); assert.equal(s.winner, 1); assert.equal(s.reason, 'mate'); assert.equal(R.moves(s).length, 0); }
// 스테일메이트, 기물 부족, 같은 국면 세 번
{ const s = fen('7k/5Q2/8/8/8/8/8/K7 w - -'), n = R.play(s, R.moves(s).find((m) => m.from === 13 && m.to === 22)); assert.equal(n.winner, 2); assert.equal(n.reason, 'stale'); }
{ const s = fen('7k/8/8/8/8/8/1p6/K7 w - -'), n = R.play(s, R.moves(s).find((m) => m.to === 49)); assert.equal(n.reason, 'bare'); }
{ let s = R.initial(0); const hop = (f, t) => { s = R.play(s, R.moves(s).find((m) => m.from === f && m.to === t)); }; for (let i = 0; i < 2; i++) { hop(62, 45); hop(6, 21); hop(45, 62); hop(21, 6); } assert.equal(s.winner, 2); assert.equal(s.reason, 'repeat'); }
// 컴퓨터: 한 수 메이트를 찾고, 판 끝까지 규칙에 맞는 수만 둔다
{ const s = fen('6k1/5ppp/8/8/8/8/8/R5K1 w - -'), m = thinkNow(s, 'easy'); assert.equal(R.play(s, m).reason, 'mate'); }
{ let s = R.initial(0), n = 0; while (s.winner < 0 && n < 60) { const m = thinkNow(s, 'easy'); assert.ok(R.moves(s).some((x) => x.from === m.from && x.to === m.to)); s = R.play(s, m); n++; } console.log(`체스 점검 통과: perft 3국면, 끝나는 조건, 컴퓨터끼리 ${n}수`); }
