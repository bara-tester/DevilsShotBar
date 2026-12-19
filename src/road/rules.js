// One for the Road 규칙(7×7 쿼리도, 둘이서). 화면과 무관한 순수 함수만 둔다
// 초록(0)은 아래 가운데에서 위 끝줄로, 분홍(1)은 위 가운데에서 아래 끝줄로 간다. 벽은 두 칸 길이이고 칸 네 개가 만나는 점(36곳)에 가로나 세로로 선다
export const N = 7, CELLS = N * N, M = N - 1, SLOTS = M * M, WALLS = 6, LIMIT = 200, D = [-N, 1, N, -1], at = (r, c) => r * N + c;
export const H = 1, V = 2, GOAL = [0, N - 1], row = (c) => (c / N) | 0;
/** 칸 c에서 d쪽으로 나갈 때 걸리는 벽: [방향, 점, 점]. 판의 끝이면 null */
const GATE = Array.from({ length: CELLS }, (_, i) => { const r = row(i), c = i % N, slot = (a, b) => (a >= 0 && b >= 0 && a < M && b < M ? a * M + b : SLOTS);
  return [r ? [H, slot(r - 1, c), slot(r - 1, c - 1)] : null, c < M ? [V, slot(r, c), slot(r - 1, c)] : null, r < M ? [H, slot(r, c), slot(r, c - 1)] : null, c ? [V, slot(r, c - 1), slot(r - 1, c - 1)] : null]; });
export const open = (w, c, d) => { const g = GATE[c][d]; return g !== null && w[g[1]] !== g[0] && w[g[2]] !== g[0]; };
/** 그 문을 막을 수 있는 벽들: [점, 방향] */
export const blockers = (c, d) => { const g = GATE[c][d]; return [g[1], g[2]].filter((k) => k < SLOTS).map((k) => [k, g[0]]); };
/** w: 점마다 0 없음, 1 가로, 2 세로. 마지막 한 칸은 늘 비어 있는 자리(판 밖). by: 세운 편 */
export const initial = (first = 0, walls = WALLS) => ({ p: [at(M, 3), at(0, 3)], w: Array(SLOTS + 1).fill(0), by: Array(SLOTS).fill(0), left: [walls, walls], first, turn: first, winner: -1, why: '', ply: 0 });
/** 말 q가 갈 수 있는 칸. 마주 선 상대는 뛰어넘고, 그 뒤가 막혔으면 상대의 옆으로 비켜 간다 */
export function steps(p, w, q) {
  const c = p[q], foe = p[1 - q], out = []; for (let d = 0; d < 4; d++) {
    if (!open(w, c, d)) continue; const a = c + D[d]; if (a !== foe) { out.push(a); continue; }
    if (open(w, a, d)) out.push(a + D[d]); else for (const e of [(d + 1) % 4, (d + 3) % 4]) if (open(w, a, e)) out.push(a + D[e]);
  } return out;
}
const queue = new Uint8Array(CELLS);
/** 편 q의 끝줄까지 남은 걸음(말은 없는 셈 친다). 칸마다, 못 가면 99 */
export function field(w, q, out = new Uint8Array(CELLS)) {
  out.fill(99); let n = 0; for (let i = 0; i < N; i++) { const c = GOAL[q] * N + i; out[c] = 0; queue[n++] = c; }
  for (let k = 0; k < n; k++) { const c = queue[k]; for (let d = 0; d < 4; d++) if (open(w, c, d) && out[c + D[d]] === 99) { out[c + D[d]] = out[c] + 1; queue[n++] = c + D[d]; } } return out;
}
/** 겹치거나 엇갈리지 않는가(길이 막히는지는 보지 않는다) */
export function fits(w, k, o) { if (w[k]) return false; const r = (k / M) | 0, c = k % M; return o === H ? !(c && w[k - 1] === H) && !(c < M - 1 && w[k + 1] === H) : !(r && w[k - M] === V) && !(r < M - 1 && w[k + M] === V); }
const tmp = new Uint8Array(CELLS);
/** 벽을 세울 수 있는가. 어느 쪽도 완전히 가둘 수 없다 */
export function can(s, k, o) { if (!s.left[s.turn] || !fits(s.w, k, o)) return false; s.w[k] = o; const ok = field(s.w, 0, tmp)[s.p[0]] < 99 && field(s.w, 1, tmp)[s.p[1]] < 99; s.w[k] = 0; return ok; }
/** 둘 수 있는 수: { to } 걷기, { k, o } 벽. 하나도 없으면 { pass } */
export function moves(s) {
  const out = steps(s.p, s.w, s.turn).map((to) => ({ to })); if (s.left[s.turn]) for (let k = 0; k < SLOTS; k++) for (const o of [H, V]) if (can(s, k, o)) out.push({ k, o });
  return out.length ? out : [{ pass: 1 }];
}
export function play(s, m) {
  const n = { ...s, turn: 1 - s.turn, ply: s.ply + 1 };
  if (m.to !== undefined) { n.p = [...s.p]; n.p[s.turn] = m.to; if (row(m.to) === GOAL[s.turn]) { n.winner = s.turn; n.why = 'door'; } }
  else if (m.k !== undefined) { n.w = [...s.w]; n.w[m.k] = m.o; n.by = [...s.by]; n.by[m.k] = s.turn; n.left = [...s.left]; n.left[s.turn]--; }
  if (n.winner < 0 && n.ply >= LIMIT) { n.winner = 2; n.why = 'long'; } return n;
}
export const same = (a, b) => a.to === b.to && a.k === b.k && a.o === b.o;
