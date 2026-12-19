// 카드장기 규칙. 화면과 무관한 순수 함수만 둔다.
// 판: 가로 5, 세로 6, 칸 = 행*5+열. 행 0이 위(1번), 행 5가 아래(0번). 값: ±1 작은 말, ±2 큰 말. 양수 = 0번.
export const COLS = 5, ROWS = 6, SMALL = 1, KING = 2, LIMIT = 60;
export const CARDS = [
  { id: 'mouse', name: '쥐', how: '상하좌우로 한 칸', en: ['Mouse', 'one square up, down, left or right'] }, { id: 'monkey', name: '원숭이', how: '여덟 방향으로 한 칸', en: ['Monkey', 'one square in any direction'] },
  { id: 'giraffe', name: '기린', how: '상하좌우로 꼭 두 칸', en: ['Giraffe', 'exactly two squares in a straight line'] }, { id: 'elephant', name: '코끼리', how: '대각선으로 한 칸이나 두 칸', en: ['Elephant', 'one or two squares diagonally'] },
  { id: 'horse', name: '말', how: '두 칸 가고 옆으로 한 칸', en: ['Horse', 'two squares, then one to the side'] },
];
const O = [[-1, 0], [1, 0], [0, -1], [0, 1]], D = [[-1, -1], [-1, 1], [1, -1], [1, 1]], two = (a) => a.map(([r, c]) => [r * 2, c * 2]);
/** 카드마다 [행, 열] 이동. 두 칸짜리(말 제외)는 사이 칸이 비어야 한다. */
export const STEPS = [O, [...O, ...D], two(O), [...D, ...two(D)], [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]];
/** [도착 칸, 지나는 칸 | -1] 목록을 미리 만든다 */
const REACH = STEPS.map((st, card) => Array.from({ length: 30 }, (_, i) => st.map(([dr, dc]) => [(i / 5 | 0) + dr, i % 5 + dc, dr, dc])
  .filter(([r, c]) => r >= 0 && r < ROWS && c >= 0 && c < COLS)
  .map(([r, c, dr, dc]) => [r * 5 + c, card === 4 || Math.max(Math.abs(dr), Math.abs(dc)) < 2 ? -1 : (r - dr / 2) * 5 + c - dc / 2])));
export const HOME = [27, 2];
export const owner = (v) => (v > 0 ? 0 : 1);

/** need[p] = 이번에 골라야 할 카드 수(0이면 순서를 정할 일이 없다) */
export function initial(first = 0) {
  const b = new Int8Array(30);
  b[27] = 2; b[21] = b[22] = b[23] = 1; b[2] = -2; b[6] = b[7] = b[8] = -1;
  const need = [5, 5]; need[1 - first] = 4;
  return { b, q: [[], []], used: [[], []], need, turn: first, first, winner: -1, reason: '', ply: 0 };
}
export const clone = (s) => ({ ...s, b: s.b.slice(), q: [s.q[0].slice(), s.q[1].slice()], used: [s.used[0].slice(), s.used[1].slice()], need: s.need.slice() });
export const ordering = (s) => (s.winner < 0 ? [0, 1].filter((p) => s.need[p]) : []);
export function setOrder(s, p, order) {
  if (order.length !== s.need[p] || new Set(order).size !== order.length) throw new Error('카드 순서가 맞지 않습니다');
  const n = clone(s); n.q[p] = order.slice(); n.used[p] = []; n.need[p] = 0; return n;
}
export function targets(b, i, card) {
  const p = owner(b[i]), out = [];
  for (const [to, mid] of REACH[card][i]) if ((mid < 0 || !b[mid]) && (!b[to] || owner(b[to]) !== p)) out.push(to);
  return out;
}
/** 지금 카드로 둘 수 있는 수. 하나도 없으면 [{ pass: true }] */
export function moves(s) {
  const out = [], card = s.q[s.turn][0];
  if (s.winner !== -1 || card === undefined) return out;
  for (let i = 0; i < 30; i++) if (s.b[i] && owner(s.b[i]) === s.turn) for (const to of targets(s.b, i, card)) out.push({ from: i, to });
  return out.length ? out : [{ pass: true }];
}
const count = (b, p) => b.reduce((n, v) => n + (v && owner(v) === p ? 1 : 0), 0);
export function play(s, m) {
  const p = s.turn, n = clone(s);
  n.used[p].push(n.q[p].shift()); n.ply++; n.turn = 1 - p;
  if (!m.pass) {
    const v = n.b[m.from], cap = n.b[m.to]; n.b[m.from] = 0; n.b[m.to] = v;
    if (Math.abs(cap) === KING) { n.winner = p; n.reason = 'capture'; }
    else if (Math.abs(v) === KING && m.to === HOME[1 - p]) { n.winner = p; n.reason = 'home'; }
  }
  if (n.winner < 0 && n.ply >= LIMIT) { const d = count(n.b, 0) - count(n.b, 1); n.winner = d > 0 ? 0 : d < 0 ? 1 : 2; n.reason = 'limit'; }
  if (n.winner < 0 && !n.q[p].length) n.need[p] = 5;             // 마지막 카드를 쓰면 곧바로 다시 정한다
  return n;
}
/** 다음에 상대가 앞면 카드로 나를 이길 수 있으면 그 칸(내 왕이나 내 시작 칸), 아니면 -1 */
export function danger(s, p) {
  const card = s.q[1 - p][0]; if (card === undefined) return -1;
  for (let i = 0; i < 30; i++) if (s.b[i] && owner(s.b[i]) !== p) for (const to of targets(s.b, i, card)) if (Math.abs(s.b[to]) === KING || (Math.abs(s.b[i]) === KING && to === HOME[p])) return to;
  return -1;
}
