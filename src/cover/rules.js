// Cover Charge 규칙(3×3 덮기 게임). 화면과 무관한 순수 함수만 둔다.
// 한 편의 잔은 크기(0 작은, 1 중간, 2 큰)마다 둘. 판은 편마다 27비트 하나: 비트 크기*9 + 칸.
export const EACH = 2, SIZES = [0, 1, 2], ALL = 511;
export const LINES = [0o007, 0o070, 0o700, 0o111, 0o222, 0o444, 0o421, 0o124];
export const initial = (first = 0) => ({ m: [0, 0], turn: first, winner: -1, why: '', ply: 0, seen: {} });
const pop = (x) => { let n = 0; while (x) { x &= x - 1; n++; } return n; };
/** a 편의 보이는 잔이 있는 칸들 */
export const seenBy = (a, b) => { const b2 = b >> 18, b1 = b >> 9 & ALL; return a >> 18 | (a >> 9 & ALL & ~b2) | (a & ALL & ~(b2 | b1)); };
export const lineOf = (v) => LINES.find((l) => (v & l) === l) || 0;
/** 손에 남은 크기별 개수 */
export const hand = (s, p) => SIZES.map((z) => EACH - pop(s.m[p] >> z * 9 & ALL));
/** 칸 맨 위의 잔 { p, z }, 없으면 null */
export function top(m, i) { for (let z = 2; z >= 0; z--) for (const p of [0, 1]) if (m[p] >> z * 9 + i & 1) return { p, z }; return null; }
/** 둘 수 있는 수 { z 크기, from 칸(손이면 -1), to } */
export function moves(s) {
  const p = s.turn, h = hand(s, p), tops = Array.from({ length: 9 }, (_, i) => top(s.m, i)), out = [];
  const put = (z, from) => { for (let i = 0; i < 9; i++) if (i !== from && (!tops[i] || tops[i].z < z)) out.push({ z, from, to: i }); };
  for (const z of SIZES) if (h[z]) put(z, -1); tops.forEach((t, i) => { if (t && t.p === p) put(t.z, i); }); return out;
}
export const apply = (m, p, { z, from, to }) => m.map((x, q) => (q !== p ? x : (from < 0 ? x : x ^ 1 << z * 9 + from) | 1 << z * 9 + to));
export function play(s, mv) {
  const p = s.turn, m = apply(s.m, p, mv), r = { ...s, m, turn: 1 - p, ply: s.ply + 1, seen: { ...s.seen } };
  // 옮긴 뒤 상대 줄이 드러나 있으면 내 줄이 있어도 상대가 이긴다
  if (lineOf(seenBy(m[1 - p], m[p]))) { r.winner = 1 - p; r.why = 'reveal'; } else if (lineOf(seenBy(m[p], m[1 - p]))) { r.winner = p; r.why = 'line'; }
  else { const k = m.join() + r.turn; if ((r.seen[k] = (r.seen[k] || 0) + 1) > 2) { r.winner = 2; r.why = 'repeat'; } }
  return r;
}
/** 어려움의 첫 잔. 작은 잔과 큰 잔은 먼저 둔 쪽, 중간 잔은 나중에 두는 쪽이 이길 수 있다(tools/gobblet-solve.c). 이기는 쪽을 늘 사람(0)에게 준다 */
export function deal(rnd = Math.random) {
  const z = Math.floor(rnd() * 3), to = Math.floor(rnd() * 9), p = z === 1 ? 1 : 0, s = play(initial(p), { z, from: -1, to }); return { s, mv: { z, from: -1, to }, p };
}
