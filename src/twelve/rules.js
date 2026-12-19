// 십이장기 규칙. 화면과 무관한 순수 함수만 둔다.
// 판: 길이 12 배열, 칸 = 행*3+열, 행 0이 위(상대 진영), 행 3이 아래(내 진영).
// 값: 0 빈칸, 양수 = 0번(아래), 음수 = 1번(위).
export const JANG = 1, SANG = 2, WANG = 3, JA = 4, HU = 5;
export const NAMES = { [JANG]: '백호', [SANG]: '봉황', [WANG]: '용', [JA]: '말', [HU]: '기린' };
const O = [[-1, 0], [1, 0], [0, -1], [0, 1]], D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
// 0번 기준 방향(앞 = 행 -1). 1번은 행과 열을 뒤집는다.
export const DIRS = { [JANG]: O, [SANG]: D, [WANG]: [...O, ...D], [JA]: [[-1, 0]], [HU]: [...O, [-1, -1], [-1, 1]] };
const REACH = [0, 1].map((p) => Object.fromEntries(Object.entries(DIRS).map(([t, ds]) => [t,
  Array.from({ length: 12 }, (_, i) => ds.map(([dr, dc]) => (p ? [-dr, -dc] : [dr, dc]))
    .map(([dr, dc]) => [(i / 3 | 0) + dr, i % 3 + dc]).filter(([r, c]) => r >= 0 && r < 4 && c >= 0 && c < 3).map(([r, c]) => r * 3 + c))])));
export const owner = (v) => (v > 0 ? 0 : 1);
/** 상대 진영의 행 */
export const campRow = (p) => (p === 0 ? 0 : 3);
export const reach = (p, type, i) => REACH[p][type][i];

export function initial(first = 0) {
  const s = { b: new Int8Array([-JANG, -WANG, -SANG, 0, -JA, 0, 0, JA, 0, SANG, WANG, JANG]),
    h: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], turn: first, winner: -1, reason: '', seen: {}, ply: 0 };
  s.seen[key(s)] = 1;
  return s;
}
export const key = (s) => s.b.join() + '|' + s.h[0].join('') + s.h[1].join('') + s.turn;

/** 수: { from: 칸 | -1(놓기), to, type } */
export function moves(s) {
  const out = [], p = s.turn;
  if (s.winner !== -1) return out;
  for (let i = 0; i < 12; i++) {
    const v = s.b[i];
    if (!v || owner(v) !== p) continue;
    for (const to of REACH[p][Math.abs(v)][i]) if (!s.b[to] || owner(s.b[to]) !== p) out.push({ from: i, to, type: Math.abs(v) });
  }
  const camp = campRow(p);
  for (const type of [JANG, SANG, JA]) if (s.h[p][type]) {
    for (let i = 0; i < 12; i++) if (!s.b[i] && (i / 3 | 0) !== camp) out.push({ from: -1, to: i, type });
  }
  return out;
}
/** 칸 i가 상대(p의 적)에게 잡힐 수 있는가 */
export function attacked(b, i, p) {
  for (let j = 0; j < 12; j++) if (b[j] && owner(b[j]) !== p && REACH[1 - p][Math.abs(b[j])][j].includes(i)) return true;
  return false;
}
export const kingAt = (b, p) => b.indexOf(p ? -WANG : WANG);

/** 수를 두고 새 상태를 돌려준다. track=false면 반복 기록을 생략한다(탐색용). */
export function play(s, m, track = true) {
  const p = s.turn, sign = p ? -1 : 1, b = s.b.slice(), h = [s.h[0].slice(), s.h[1].slice()];
  const n = { b, h, turn: 1 - p, winner: -1, reason: '', seen: s.seen, ply: s.ply + 1 };
  let type = m.type;
  if (m.from < 0) h[p][type]--;
  else {
    const cap = Math.abs(b[m.to]);
    b[m.from] = 0;
    if (cap === WANG) { n.winner = p; n.reason = 'capture'; }
    else if (cap) h[p][cap === HU ? JA : cap]++;
    if (type === JA && (m.to / 3 | 0) === campRow(p)) type = HU;
  }
  b[m.to] = sign * type;
  // 상대 진영에 들어간 왕이 상대의 한 턴을 버티고 자기 차례를 맞으면 승리
  if (n.winner < 0) {
    const k = kingAt(b, 1 - p);
    if ((k / 3 | 0) === campRow(1 - p)) { n.winner = 1 - p; n.reason = 'camp'; }
  }
  if (track) {
    const k = key(n);
    n.seen = { ...s.seen, [k]: (s.seen[k] || 0) + 1 };
    if (n.winner < 0 && n.seen[k] >= 3) { n.winner = 2; n.reason = 'repeat'; }
  }
  return n;
}
