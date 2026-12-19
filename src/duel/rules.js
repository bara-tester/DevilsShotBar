// 흑과 백 규칙. 화면과 무관한 순수 함수만 둔다.
// 타일은 1~9, 짝수는 흑, 홀수는 백. 큰 수가 이기고, 1만 9를 이긴다.
export const ROUNDS = 9;
export const tiles = () => Array.from({ length: 9 }, (_, i) => i + 1);
/** 0 흑, 1 백 */
export const color = (n) => n % 2;
/** a가 이기면 0, b가 이기면 1, 같으면 2 */
export function judge(a, b) { if (a === b) return 2; if (a + b === 10 && Math.abs(a - b) === 8) return a === 1 ? 0 : 1; return a > b ? 0 : 1; }
/** hand 남은 타일, on 먼저 낸 타일, log 끝난 라운드 { t: [0번 타일, 1번 타일], w } */
export const initial = (first = 0) => ({ hand: [tiles(), tiles()], lead: first, turn: first, on: null, log: [], pts: [0, 0], winner: -1, tie: false, rounds: 0 });
export function play(s, n) {
  const p = s.turn, r = { ...s, hand: s.hand.map((h, q) => (q === p ? h.filter((x) => x !== n) : h)) };
  if (s.on === null) { r.on = n; r.turn = 1 - p; return r; }
  const t = p ? [s.on, n] : [n, s.on], w = judge(t[0], t[1]); r.on = null; r.log = [...s.log, { t, w }]; r.pts = s.pts.slice(); r.rounds++;
  if (w < 2) { r.pts[w]++; r.lead = w; } r.turn = r.lead;                      // 이긴 쪽이 다음 선, 비기면 선이 그대로
  const left = ROUNDS - r.log.length, d = r.pts[0] - r.pts[1];
  if (Math.abs(d) > left) r.winner = d > 0 ? 0 : 1; else if (!left) r.tie = true;   // 뒤집을 수 없으면 끝, 동점이면 연장
  return r;
}
/** 연장전: 타일 아홉 장을 새로 받는다 */
export const extend = (s) => ({ ...initial(s.lead), rounds: s.rounds });
