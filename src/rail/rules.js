// Another Round 규칙(모노레일). 화면과 무관한 순수 함수만 둔다.
// 판은 14×13칸. 순환선은 타일 16개로 이 밖에 나갈 수 없다. 칸의 값은 열린 방향 네 비트(1 오른쪽, 2 아래, 4 왼쪽, 8 위), 0은 빈칸
export const W = 14, H = 13, TILES = 16, MOST = 3, OX = 6, OY = 6;
export const at = (x, y) => (y + OY) * W + x + OX, xy = (i) => [i % W - OX, (i / W | 0) - OY];
export const STATION = [at(0, 0), at(1, 0)], SHAPES = [5, 10, 3, 6, 12, 9];
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
/** 칸 i에서 d 방향의 이웃. 판 밖이면 -1 */
export const step = (i, d) => { const x = i % W + DX[d], y = (i / W | 0) + DY[d]; return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; };
export const initial = (first = 0) => { const b = Array(W * H).fill(0); for (const i of STATION) b[i] = 5; return { b, left: TILES, turn: first, winner: -1, why: '', ply: 0, last: [], loop: null }; };
export const touches = (b, i) => [0, 1, 2, 3].some((d) => { const j = step(i, d); return j >= 0 && b[j]; });
/** 이번 차례에 pend(고른 칸들)에 더할 수 있는 칸: 첫 칸은 놓인 타일 옆, 다음 칸은 일렬로 이어지게 */
export function spots(s, pend = []) {
  if (pend.length >= Math.min(MOST, s.left)) return []; const free = (i) => i >= 0 && !s.b[i] && !pend.includes(i);
  if (!pend.length) return s.b.flatMap((v, i) => (!v && touches(s.b, i) ? [i] : []));
  const l = [...pend].sort((a, b) => a - b), dirs = l.length < 2 ? [0, 1] : [l[1] - l[0] === 1 ? 0 : 1]; return dirs.flatMap((d) => [step(l.at(-1), d), step(l[0], d + 2)]).filter(free);
}
/** 둘 수 있는 수인가. mv = [[칸, 모양], ...] */
export function legal(s, mv) {
  if (!Array.isArray(mv) || !mv.length || mv.length > Math.min(MOST, s.left) || s.winner >= 0) return false; const l = mv.map((m) => m[0]).sort((a, b) => a - b);
  if (mv.some(([i, v]) => !(i >= 0 && i < W * H) || s.b[i] || !SHAPES.includes(v)) || !l.some((i) => touches(s.b, i))) return false;
  if (l.length < 2) return true; const d = l[1] - l[0]; return (d === W || d === 1 && (l[0] / W | 0) === (l.at(-1) / W | 0)) && l.every((v, i) => !i || v - l[i - 1] === d);
}
/** 역에서 나가 역으로 돌아오는 길. 놓인 타일이 모두 들어 있어야 한다. 아니면 null */
export function circuit(b) {
  const out = [STATION[1]]; let i = STATION[1], d = 0;
  for (;;) { i = step(i, d); if (i < 0 || !(b[i] & 1 << (d + 2) % 4)) return null; out.push(i); if (i === STATION[0]) break; d = [0, 1, 2, 3].find((q) => q !== (d + 2) % 4 && b[i] >> q & 1); }
  return out.length === b.reduce((n, v) => n + (v ? 1 : 0), 0) ? out : null;
}
const put = (b, mv) => { const r = b.slice(); for (const [i, v] of mv) r[i] = v; return r; };
export function play(s, mv) {
  const b = put(s.b, mv), loop = circuit(b), r = { ...s, b, left: s.left - mv.length, turn: 1 - s.turn, ply: s.ply + 1, last: mv.map((m) => m[0]), loop }; if (loop) { r.winner = s.turn; r.why = 'loop'; } return r;
}
/** 만들 수 있는 모든 순환선. 한 줄이 [칸, 모양, 칸, 모양, ...] */
let all = null;
export function loops() {
  if (all) return all; all = []; const used = new Uint8Array(W * H), path = []; for (const i of STATION) used[i] = 1;
  const go = (i, from) => {
    if (i < 0 || used[i] || path.length >= TILES * 2) return; const [x, y] = xy(i); if (Math.abs(x + 1) + Math.abs(y) > TILES - path.length / 2 - 1) return; used[i] = 1;
    for (let d = 0; d < 4; d++) if (d !== from) { path.push(i, 1 << from | 1 << d); const j = step(i, d); if (j === STATION[0] && d === 0) all.push(Uint8Array.from(path)); else go(j, (d + 2) % 4); path.length -= 2; }
    used[i] = 0;
  };
  go(step(STATION[1], 0), 2); return all;
}
/** 놓인 타일을 모두 품는 순환선의 번호들. 비면 완성할 수 없다 */
export function fits(b) { const n = b.reduce((k, v) => k + (v ? 1 : 0), 0) - 2, L = loops(), out = []; for (let k = 0; k < L.length; k++) { const l = L[k]; let hit = 0; for (let i = 0; i < l.length; i += 2) { const v = b[l[i]]; if (v) { if (v !== l[i + 1]) { hit = -1; break; } hit++; } } if (hit === n) out.push(k); } return out; }
/** 불가능 선언. 남은 타일로 완성할 길이 있으면 상대가 완성해 이긴다(show가 그 타일들), 없으면 선언한 쪽이 이긴다 */
export function declare(s) {
  const f = fits(s.b), r = { ...s, ply: s.ply + 1, last: [], caller: s.turn }; if (!f.length) return { ...r, winner: s.turn, why: 'dead', show: [] };
  const L = loops(), l = f.map((k) => L[k]).reduce((a, b) => (b.length < a.length ? b : a)), show = []; for (let i = 0; i < l.length; i += 2) if (!s.b[l[i]]) show.push([l[i], l[i + 1]]);
  return { ...r, winner: 1 - s.turn, why: 'proof', show };
}
