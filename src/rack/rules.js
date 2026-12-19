// Top Shelf(금은동) 규칙. 화면과 무관한 순수 함수만 둔다.
// 술 세 등급: 최고급 3g × 3, 중급 2g × 10, 싸구려 1g × 20. 샷 30잔. 섞은 술은 무게만 보이고, 공개하면 좋은 술이 많은 쪽이 이긴다.
export const G = [3, 2, 1], START = [3, 10, 20], SHOTS = 30, ANTE = 3, TOP = 12, GAP = 2;
export const weight = (c) => c[0] * 3 + c[1] * 2 + c[2];
/** 양수면 a가 세다. 최고급 수, 중급 수, 싸구려 수 차례로 견준다 */
export const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
/** 무게 w를 만드는 조합 모두. 약한 것부터 */
export function blends(w, stock = START) { const out = []; for (let g = 0; g <= stock[0] && g * 3 <= w; g++) for (let s = 0; s <= stock[1] && g * 3 + s * 2 <= w; s++) { const b = w - g * 3 - s * 2; if (b <= stock[2]) out.push([g, s, b]); } return out; }
/** stock 남은 술(온라인 상대는 null), left 남은 무게(공개), chips 가진 샷, carry 비겨서 넘어온 샷, mix 이번에 섞은 술, w 그 무게, bet 이번에 건 샷
 *  phase: mix 섞기 → bet 걸기 → show 공개 대기. log 끝난 라운드 { lead, w, c, bet, pot, fold, win } */
export const initial = (first = 0) => ({ stock: [START.slice(), START.slice()], left: [49, 49], chips: [SHOTS, SHOTS], carry: 0, lead: first, turn: first, phase: 'mix', mix: [null, null], w: [0, 0], bet: [0, 0], acts: [], log: [], winner: -1, why: '', rounds: 0 });
/** p가 올릴 수 있는 무게 [최소, 최대] */
export const span = (s, p = s.turn) => (p === s.lead ? [1, Math.min(TOP, s.left[p])] : [Math.max(1, s.w[s.lead] - GAP), Math.min(s.w[s.lead] + GAP, s.left[p])]);
export const fits = (s, p, c) => { const w = weight(c), [a, b] = span(s, p); return w >= a && w <= b && c.every((n, i) => Number.isInteger(n) && n >= 0 && (!s.stock[p] || n <= s.stock[p][i])); };
/** 지난 라운드 [{ w, c(모르면 null) }]를 거치고 남을 수 있는 술 조합들. 비면 있을 수 없는 기록이다(온라인 검사) */
export function stocks(rounds) {
  let S = new Map([[START.join(), START]]);
  for (const { w, c } of rounds) { const N = new Map(); for (const st of S.values()) for (const m of c ? [c] : blends(w, st)) { const r = st.map((n, i) => n - m[i]); if (r.every((n) => n >= 0)) N.set(r.join(), r); } S = N; }
  return [...S.values()];
}
const set = (a, p, v) => a.map((x, q) => (q === p ? v : x));
/** 최종 점수: 샷 + 남은 술 1g당 1잔 + 주인 없는 샷의 절반 */
export const total = (s, p) => s.chips[p] + s.left[p] + s.carry / 2;
function close(s, why) { const a = total(s, 0), b = total(s, 1); return { ...s, winner: a === b ? 2 : a > b ? 0 : 1, why }; }
/** 술을 섞어 저울에 올린다. c를 모르면(온라인 상대) 무게 w만 넘긴다 */
export function pour(s, c, w = weight(c)) {
  const p = s.turn, q = 1 - p, first = p === s.lead;
  if (first && s.left[q] < w - GAP) return close(s, 'weight');       // 상대가 맞출 수 없는 무게: 그 자리에서 끝. 올린 술은 남은 술로 친다
  const r = { ...s, stock: set(s.stock, p, s.stock[p] && c ? s.stock[p].map((n, i) => n - c[i]) : s.stock[p]), left: set(s.left, p, s.left[p] - w), mix: set(s.mix, p, c), w: set(s.w, p, w), turn: q };
  if (first) return r;
  r.turn = s.lead; r.chips = s.chips.map((n) => n - ANTE); r.bet = [ANTE, ANTE]; r.phase = r.chips.some((n) => !n) ? 'show' : 'bet'; return r;
}
/** 지금 걸 수 있는 것: call 맞추는 데 드는 샷(0이면 그냥 넘김), max 더 올릴 수 있는 샷 */
export const limits = (s, p = s.turn) => { const call = s.bet[1 - p] - s.bet[p]; return { call, max: Math.max(0, Math.min(s.chips[p] - call, s.chips[1 - p])) }; };
/** up: -1 포기, 0 맞추기(같으면 넘김), 양수 그만큼 더 올리기 */
export function act(s, up) {
  const p = s.turn, q = 1 - p, { call } = limits(s); const acts = [...s.acts, { p, up }];
  if (up < 0) return finish({ ...s, acts }, q, true);
  const r = { ...s, acts, chips: set(s.chips, p, s.chips[p] - call - up), bet: set(s.bet, p, s.bet[p] + call + up), turn: q };
  if (!up && (call || s.acts.length)) r.phase = 'show'; return r;    // 선이 그냥 넘기면 상대에게도 한 번 기회가 간다
}
/** 공개. 두 쪽의 술을 모두 알아야 한다 */
export function show(s) { const d = compare(s.mix[0], s.mix[1]); return finish(s, d ? (d > 0 ? 0 : 1) : 2, false); }
export const reveal = (s, p, c) => ({ ...s, mix: set(s.mix, p, c) });
function finish(s, win, fold) {
  const pot = s.bet[0] + s.bet[1] + s.carry, r = { ...s, log: [...s.log, { lead: s.lead, w: s.w, c: fold ? [null, null] : s.mix, bet: s.bet, pot, fold, win, acts: s.acts }], rounds: s.rounds + 1, carry: win === 2 ? pot : 0, chips: win === 2 ? s.chips : set(s.chips, win, s.chips[win] + pot), lead: win === 2 ? s.lead : win, mix: [null, null], w: [0, 0], bet: [0, 0], acts: [], phase: 'mix' };
  r.turn = r.lead; return r.chips.some((n) => n < ANTE) ? close(r, 'shots') : r.left.some((n) => n < 1) ? close(r, 'weight') : r;
}
