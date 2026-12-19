// 그라데이션 규칙. 화면과 무관한 순수 함수만 둔다.
// 잔 일곱 개의 색은 자리로 정해진다: 검정 은색 회색 흰색 회색 은색 검정. 숫자는 왼쪽부터 작아지지 않게, 같은 숫자는 둘까지, 합은 30 이하.
export const CUPS = 7, LIMIT = 30;
/** 0 검정, 1 은색, 2 회색, 3 흰색 */
export const shade = (i) => Math.min(i, CUPS - 1 - i);
export const sum = (row) => row.reduce((a, b) => a + b, 0);
export const valid = (row) => row.length === CUPS && sum(row) <= LIMIT && row.every((n, i) => Number.isInteger(n) && n >= 0 && n <= 9 && (!i || n >= row[i - 1]) && (i < 2 || n > row[i - 2]));
let all = null;
/** 규칙에 맞는 모든 배치 */
export function rows() {
  if (all) return all; all = []; const go = (r, from, s) => { if (r.length === CUPS) { all.push(r); return; } for (let n = from; n <= 9 && s + n * (CUPS - r.length) <= LIMIT; n++) if (r.length < 2 || r[r.length - 2] !== n) go([...r, n], n, s + n); };
  go([], 0, 0); return all;
}
const seven = () => Array.from({ length: CUPS }, (_, i) => i);
/** rows 배치(정하기 전 null), left 남은 잔 자리, on 먼저 낸 잔 자리, log 끝난 라운드 { c: 잔 자리 둘, t: 숫자 둘, w } */
export const initial = (first = 0) => ({ rows: [null, null], left: [seven(), seven()], lead: first, turn: first, on: null, log: [], pts: [0, 0], winner: -1, tie: false, rounds: 0 });
export const place = (s, p, row) => ({ ...s, rows: s.rows.map((r, q) => (q === p ? row : r)) });
export function play(s, i) {
  const p = s.turn, r = { ...s, left: s.left.map((l, q) => (q === p ? l.filter((x) => x !== i) : l)) };
  if (s.on === null) { r.on = i; r.turn = 1 - p; return r; }
  const c = p ? [s.on, i] : [i, s.on], t = c.map((x, q) => s.rows[q][x]), w = t[0] === t[1] ? 2 : t[0] > t[1] ? 0 : 1; r.on = null; r.log = [...s.log, { c, t, w }]; r.pts = s.pts.slice(); r.rounds++;
  if (w < 2) { r.pts[w]++; r.lead = w; } r.turn = r.lead;                      // 이긴 쪽이 다음 선, 비기면 선이 그대로
  const left = CUPS - r.log.length, d = r.pts[0] - r.pts[1];
  if (Math.abs(d) > left) r.winner = d > 0 ? 0 : 1; else if (!left) r.tie = true;   // 뒤집을 수 없으면 끝, 동점이면 새로 배치한다
  return r;
}
export const extend = (s) => ({ ...initial(s.lead), rounds: s.rounds });
/** 공개된 것 [{ s: 색, n: 숫자(모르면 -1) }]과 맞는 배치인지. 맞으면 아직 안 낸 자리들을, 아니면 null */
export function fits(row, seen) {
  const free = seven(); for (const { s, n } of seen) { if (n < 0) continue; const k = free.findIndex((i) => shade(i) === s && row[i] === n); if (k < 0) return null; free.splice(k, 1); }
  return free;
}
