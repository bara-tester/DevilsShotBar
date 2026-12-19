// Flip Your Lid 규칙(인쉬). 화면과 무관한 순수 함수만 둔다
// 점 85개: 육각 좌표 (q, r)에서 |q|, |r|, |q+r|가 5 이하이고 여섯 꼭짓점을 뺀 것. 잔(링) 다섯씩, 병뚜껑(마커) 51개, 세 개를 먼저 먹이면 이긴다
export const POINTS = []; for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) { const s = -q - r; if (Math.abs(s) <= 5 && [q, r, s].filter((v) => Math.abs(v) === 5).length < 2) POINTS.push([q, r]); }
export const SIZE = POINTS.length, RINGS = 5, CAPS = 51, GOAL = 3, DIR = [[0, 1], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1]];
const key = (q, r) => q * 20 + r, find = new Map(POINTS.map(([q, r], i) => [key(q, r), i])), idx = (q, r) => find.get(key(q, r)) ?? -1;
/** 점 i에서 d쪽으로 이어진 점들, 가까운 것부터 */
export const RAY = POINTS.map(([q, r]) => DIR.map(([a, b]) => { const l = []; for (let k = 1; ; k++) { const i = idx(q + a * k, r + b * k); if (i < 0) return l; l.push(i); } }));
/** 다섯 점이 이어진 모든 자리 */
export const FIVES = POINTS.flatMap((_, i) => [0, 1, 2].filter((d) => RAY[i][d].length >= 4).map((d) => [i, ...RAY[i][d].slice(0, 4)]));
/** 위아래를 뒤집은 점(온라인 상대의 화면) */
export const FLIP = POINTS.map(([q, r]) => idx(q, -r - q));
/** cap: 점마다 0 없음, 1 초록, 2 분홍. ring: 편마다 잔이 선 점들. out: 상대에게 먹인 잔. mover: 줄을 걷은 뒤 차례를 넘겨줄 기준 */
export const initial = (first = 0) => ({ cap: Array(SIZE).fill(0), ring: [[], []], out: [0, 0], pool: CAPS, first, turn: first, mover: first, phase: 'put', winner: -1, why: '', ply: 0 });
const taken = (s, i) => s.ring[0].includes(i) || s.ring[1].includes(i);
/** 잔이 i에서 갈 수 있는 점. 빈 점은 지나가고, 이어진 병뚜껑은 한 번만 넘어 바로 뒤 빈 점에 선다 */
export function reach(s, i) {
  const out = []; for (const ray of RAY[i]) { let over = false; for (const j of ray) { if (taken(s, j)) break; if (s.cap[j]) { over = true; continue; } out.push(j); if (over) break; } } return out;
}
export const between = (a, b) => { for (const ray of RAY[a]) { const k = ray.indexOf(b); if (k >= 0) return ray.slice(0, k); } return []; };
export const rows = (s, p) => FIVES.filter((f) => s.cap[f[0]] === p + 1 && f.every((i) => s.cap[i] === p + 1));
/** 둘 수 있는 수: { to } 놓기, { from, to } 옮기기, { row } 줄 걷기, { ring } 먹일 잔 고르기, { pass } */
export function moves(s) {
  const p = s.turn; if (s.phase === 'put') { const l = []; for (let i = 0; i < SIZE; i++) if (!taken(s, i)) l.push({ to: i }); return l; }
  if (s.phase === 'row') return rows(s, p).map((row) => ({ row })); if (s.phase === 'ring') return s.ring[p].map((ring) => ({ ring }));
  const l = s.ring[p].flatMap((from) => reach(s, from).map((to) => ({ from, to }))); return l.length ? l : [{ pass: 1 }];
}
/** 줄이 남았으면 그 주인이 걷는다. 방금 둔 쪽이 먼저다 */
function settle(n) {
  for (const p of [n.mover, 1 - n.mover]) if (rows(n, p).length) { n.turn = p; n.phase = 'row'; return n; }
  n.phase = 'go'; n.turn = 1 - n.mover; if (!n.pool) { const d = n.out[0] - n.out[1]; n.winner = d > 0 ? 0 : d < 0 ? 1 : 2; n.why = 'caps'; } return n;
}
export function play(s, m) {
  const p = s.turn, n = { ...s, ply: s.ply + 1 };
  if (s.phase === 'put') { n.ring = s.ring.map((l, q) => (q === p ? [...l, m.to] : l)); n.turn = 1 - p; if (n.ring[0].length + n.ring[1].length === RINGS * 2) n.phase = 'go'; return n; }
  if (m.row) { n.cap = [...s.cap]; for (const i of m.row) n.cap[i] = 0; n.pool += 5; n.phase = 'ring'; return n; }
  if (m.ring !== undefined) { n.ring = s.ring.map((l, q) => (q === p ? l.filter((i) => i !== m.ring) : l)); n.out = s.out.map((v, q) => v + (q === p)); if (n.out[p] === GOAL) { n.winner = p; n.why = 'out'; return n; } return settle(n); }
  n.mover = p; if (m.pass) return settle(n);
  n.cap = [...s.cap]; n.cap[m.from] = p + 1; for (const i of between(m.from, m.to)) if (n.cap[i]) n.cap[i] = 3 - n.cap[i]; n.ring = s.ring.map((l, q) => (q === p ? l.map((i) => (i === m.from ? m.to : i)) : l)); n.pool--; return settle(n);
}
export const same = (a, b) => a.to === b.to && a.from === b.from && a.ring === b.ring && a.pass === b.pass && (!a.row && !b.row || !!a.row && !!b.row && a.row[0] === b.row[0] && a.row[4] === b.row[4]);
