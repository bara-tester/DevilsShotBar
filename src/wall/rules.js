// Wallbanger 규칙(7×7 벽바둑, 둘이서). 화면과 무관한 순수 함수만 둔다.
// 말 여덟: 0~3 초록(0), 4~7 분홍(1). 저마다 앞의 둘은 원형, 뒤의 둘은 사각. 원형은 시작 칸이 정해져 있다
export const N = 7, CELLS = N * N, D = [-N, 1, N, -1], BACK = (d) => (d + 2) % 4;     // 방향: 위, 오른쪽, 아래, 왼쪽
export const owner = (i) => i >> 2, round = (i) => i % 4 < 2, at = (r, c) => r * N + c;
export const START = [at(5, 1), at(1, 5), -1, -1, at(1, 1), at(5, 5), -1, -1];
/** 칸 c의 d쪽 벽 번호. 판의 끝이면 -1. 벽 값은 0 없음, 1 초록이 세움, 2 분홍이 세움 */
export const edge = (c, d) => (d === 0 ? (c < N ? -1 : (c - N) * 2 + 1) : d === 1 ? (c % N === N - 1 ? -1 : c * 2) : d === 2 ? (c >= CELLS - N ? -1 : c * 2 + 1) : c % N === 0 ? -1 : (c - 1) * 2);
const EDGE = Array.from({ length: CELLS }, (_, c) => [0, 1, 2, 3].map((d) => edge(c, d)));
/** 칸 c에서 d쪽이 트여 있는가 */
export const open = (w, c, d) => EDGE[c][d] >= 0 && !w[EDGE[c][d]];
export const initial = (first = 0) => ({ p: [...START], w: Array(CELLS * 2).fill(0), first, turn: first, put: 0, winner: -1, why: '', ply: 0, area: null });
/** 말 i가 갈 수 있는 칸. 사각은 한 방향으로 1~2칸, 원형은 한 칸 간 뒤 왼쪽이나 오른쪽으로 한 칸 더. 말과 벽은 지나갈 수 없다 */
export function reach(p, w, i) {
  const out = [], from = p[i]; for (let d = 0; d < 4; d++) {
    if (!open(w, from, d)) continue; const a = from + D[d]; if (p.includes(a)) continue; if (!out.includes(a)) out.push(a);
    for (const e of round(i) ? [(d + 1) % 4, (d + 3) % 4] : [d]) if (open(w, a, e)) { const b = a + D[e]; if (!p.includes(b) && !out.includes(b)) out.push(b); }
  } return out;
}
export const sides = (w, c) => [0, 1, 2, 3].filter((d) => open(w, c, d));
/** 둘 수 있는 수 { i 말, to 칸, d 벽을 세울 쪽 }. 놓는 차례에는 d가 -1. 움직일 말이 없으면 제자리에서 벽만 세우고, 그것도 안 되면 i가 -1인 쉬기 하나 */
export function moves({ p, w, turn, put }) {
  const out = []; if (put < 4) { const i = turn * 4 + 2 + (p[turn * 4 + 2] < 0 ? 0 : 1); for (let c = 0; c < CELLS; c++) if (!p.includes(c)) out.push({ i, to: c, d: -1 }); return out; }
  const mine = [0, 1, 2, 3].map((k) => turn * 4 + k); for (const i of mine) for (const to of reach(p, w, i)) for (const d of sides(w, to)) out.push({ i, to, d });
  if (!out.length) for (const i of mine) for (const d of sides(w, p[i])) out.push({ i, to: p[i], d });
  return out.length ? out : [{ i: -1, to: -1, d: -1 }];
}
/** 벽으로 나뉜 영역들: { cells, who } who는 비트(1 초록, 2 분홍) */
export function regions({ p, w }) {
  const seen = Array(CELLS).fill(false), out = []; for (let s = 0; s < CELLS; s++) {
    if (seen[s]) continue; const cells = [s]; seen[s] = true; for (let k = 0; k < cells.length; k++) for (let d = 0; d < 4; d++) if (open(w, cells[k], d)) { const n = cells[k] + D[d]; if (!seen[n]) { seen[n] = true; cells.push(n); } }
    out.push({ cells, who: p.reduce((v, c, i) => (cells.includes(c) ? v | 1 << owner(i) : v), 0) });
  } return out;
}
/** 놓는 차례는 선, 후, 후, 선이고 그다음 선부터 번갈아 둔다 */
const dropper = (first, put) => (put === 1 || put === 2 ? 1 - first : first);
export function play(s, m) {
  const n = { ...s, p: [...s.p], w: s.w, ply: s.ply + 1 };
  if (s.put < 4) { n.p[m.i] = m.to; n.put = s.put + 1; n.turn = dropper(s.first, n.put); return n; }
  if (m.i >= 0) { n.p[m.i] = m.to; n.w = [...s.w]; n.w[edge(m.to, m.d)] = s.turn + 1; } n.turn = 1 - s.turn;
  const r = regions(n); if (r.some((g) => g.who === 3)) return n;
  const own = [1, 2].map((q) => r.filter((g) => g.who === q).map((g) => g.cells.length).sort((a, b) => b - a)), sum = own.map((l) => l.reduce((a, b) => a + b, 0)), big = own.map((l) => l[0]);
  n.area = sum; const k = sum[0] - sum[1] || big[0] - big[1]; n.winner = k > 0 ? 0 : k < 0 ? 1 : 2; n.why = sum[0] !== sum[1] ? 'area' : k ? 'big' : 'even'; return n;
}
