// 체스 규칙. 판은 64칸(0 = 왼쪽 위), 아래가 0번(나), 위가 1번. 0번 기물은 양수, 1번은 음수. 선은 어느 쪽이든 될 수 있다
// 지원: 캐슬링, 앙파상, 승급(퀸으로만), 체크메이트, 스테일메이트, 같은 국면 세 번, 50수, 기물 부족
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
const BACK = [R, N, B, Q, K, B, N, R];
const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]], ALL = [...DIAG, ...ORTH];
export const owner = (x) => (x > 0 ? 0 : 1);
const key = (s) => { let k = '' + s.turn + s.castle + ',' + s.ep + ','; for (let i = 0; i < 64; i++) k += String.fromCharCode(70 + s.b[i]); return k; };
export function initial(first = 0) {
  const b = new Int8Array(64); for (let c = 0; c < 8; c++) { b[c] = -BACK[c]; b[8 + c] = -P; b[48 + c] = P; b[56 + c] = BACK[c]; }
  const s = { b, turn: first, castle: 15, ep: -1, half: 0, ply: 0, seen: {}, winner: -1, reason: '' }; s.seen[key(s)] = 1; return s;
}
export const kingAt = (b, p) => b.indexOf(p ? -K : K);
/** by 쪽 기물이 sq를 노리는가 */
export function attacked(b, sq, by) {
  const r = sq >> 3, c = sq & 7, g = by ? -1 : 1, pr = r + (by ? -1 : 1);
  if (pr >= 0 && pr < 8) { if (c > 0 && b[pr * 8 + c - 1] === g * P) return true; if (c < 7 && b[pr * 8 + c + 1] === g * P) return true; }
  for (const [dr, dc] of KN) { const y = r + dr, x = c + dc; if (y >= 0 && y < 8 && x >= 0 && x < 8 && b[y * 8 + x] === g * N) return true; }
  for (let d = 0; d < 8; d++) { const [dr, dc] = ALL[d], line = d < 4 ? B : R; let y = r + dr, x = c + dc, n = 1;
    while (y >= 0 && y < 8 && x >= 0 && x < 8) { const v = b[y * 8 + x] * g; if (v) { if (v === Q || v === line || n === 1 && v === K) return true; break; } y += dr; x += dc; n++; } }
  return false;
}
export const inCheck = (s, p = s.turn) => attacked(s.b, kingAt(s.b, p), 1 - p);
/** 둘 수 있을 듯한 수(왕이 잡히는지는 아직 보지 않는다). caps면 잡는 수와 승급만 */
export function gen(s, caps = false) {
  const { b } = s, p = s.turn, g = p ? -1 : 1, out = [], fw = p ? 1 : -1;
  const add = (from, to, type, flag = 0) => out.push({ from, to, type, cap: Math.abs(b[to]), flag, promo: type === P && (to >> 3) === (p ? 7 : 0) ? Q : 0 });
  for (let i = 0; i < 64; i++) {
    const v = b[i] * g; if (v <= 0) continue; const r = i >> 3, c = i & 7;
    if (v === P) {
      const y = r + fw, one = y * 8 + c;
      if (!b[one] && (!caps || y === (p ? 7 : 0))) { add(i, one, P); if (r === (p ? 1 : 6) && !b[one + fw * 8] && !caps) add(i, one + fw * 8, P, 4); }
      for (const dc of [-1, 1]) { const x = c + dc; if (x < 0 || x > 7) continue; const to = y * 8 + x; if (b[to] * g < 0) add(i, to, P); else if (to === s.ep) out.push({ from: i, to, type: P, cap: P, flag: 1, promo: 0 }); }
    } else if (v === N || v === K) {
      for (const [dr, dc] of v === N ? KN : ALL) { const y = r + dr, x = c + dc; if (y < 0 || y > 7 || x < 0 || x > 7) continue; const to = y * 8 + x; if (b[to] * g <= 0 && (!caps || b[to])) add(i, to, v); }
    } else {
      for (const [dr, dc] of v === B ? DIAG : v === R ? ORTH : ALL) { let y = r + dr, x = c + dc;
        while (y >= 0 && y < 8 && x >= 0 && x < 8) { const to = y * 8 + x; if (!b[to]) { if (!caps) add(i, to, v); } else { if (b[to] * g < 0) add(i, to, v); break; } y += dr; x += dc; } }
    }
  }
  if (!caps) { const k = p ? 4 : 60, bit = p ? 4 : 1;                 // 캐슬링: 사이가 비고, 왕이 지나는 칸이 안전해야 한다
    if (b[k] === g * K) {
      if (s.castle & bit && !b[k + 1] && !b[k + 2] && b[k + 3] === g * R && !attacked(b, k, 1 - p) && !attacked(b, k + 1, 1 - p) && !attacked(b, k + 2, 1 - p)) out.push({ from: k, to: k + 2, type: K, cap: 0, flag: 2, promo: 0 });
      if (s.castle & bit * 2 && !b[k - 1] && !b[k - 2] && !b[k - 3] && b[k - 4] === g * R && !attacked(b, k, 1 - p) && !attacked(b, k - 1, 1 - p) && !attacked(b, k - 2, 1 - p)) out.push({ from: k, to: k - 2, type: K, cap: 0, flag: 3, promo: 0 });
    } }
  return out;
}
const RIGHT = { 60: ~3, 63: ~1, 56: ~2, 4: ~12, 7: ~4, 0: ~8 };
/** s를 그 자리에서 바꾼다. 되돌릴 값을 돌려준다 */
export function make(s, m) {
  const { b } = s, g = s.turn ? -1 : 1, u = { castle: s.castle, ep: s.ep, half: s.half, was: b[m.to] };
  b[m.to] = m.promo ? g * m.promo : b[m.from]; b[m.from] = 0;
  if (m.flag === 1) b[(m.from & 56) + (m.to & 7)] = 0; else if (m.flag === 2) { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = 0; } else if (m.flag === 3) { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = 0; }
  s.castle &= (RIGHT[m.from] ?? -1) & (RIGHT[m.to] ?? -1); s.ep = m.flag === 4 ? (m.from + m.to) >> 1 : -1; s.half = m.type === P || m.cap ? 0 : s.half + 1; s.turn = 1 - s.turn; return u;
}
export function unmake(s, m, u) {
  const { b } = s; s.turn = 1 - s.turn; const g = s.turn ? -1 : 1; s.castle = u.castle; s.ep = u.ep; s.half = u.half;
  b[m.from] = m.promo ? g * P : b[m.to]; b[m.to] = u.was;
  if (m.flag === 1) b[(m.from & 56) + (m.to & 7)] = -g * P; else if (m.flag === 2) { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = 0; } else if (m.flag === 3) { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = 0; }
}
/** 둘 수 있는 수 */
export function moves(s) { if (s.winner >= 0) return []; const p = s.turn; return gen(s).filter((m) => { const u = make(s, m), ok = !attacked(s.b, kingAt(s.b, p), 1 - p); unmake(s, m, u); return ok; }); }
/** 왕과 나이트 하나, 왕과 비숍 하나까지는 메이트를 낼 수 없다 */
const bare = (b) => { let minor = 0; for (let i = 0; i < 64; i++) { const v = Math.abs(b[i]); if (v === P || v === R || v === Q) return false; if (v === N || v === B) minor++; } return minor < 2; };
/** 한 수를 둔 새 상태. 끝났으면 winner(0, 1, 무승부 2)와 reason */
export function play(s, m) {
  const n = { ...s, b: s.b.slice(), seen: m.type === P || m.cap ? {} : { ...s.seen } }; make(n, m); n.ply = s.ply + 1; const k = key(n); n.seen[k] = (n.seen[k] || 0) + 1;
  if (!moves(n).length) { if (inCheck(n)) { n.winner = s.turn; n.reason = 'mate'; } else { n.winner = 2; n.reason = 'stale'; } }
  else if (n.seen[k] >= 3) { n.winner = 2; n.reason = 'repeat'; } else if (n.half >= 100) { n.winner = 2; n.reason = 'fifty'; } else if (bare(n.b)) { n.winner = 2; n.reason = 'bare'; }
  return n;
}
