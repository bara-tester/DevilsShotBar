// 에타노르의 섞기와 걸기. 상대 술은 무게로만 안다. 한 라운드 전체(섞기 → 걸기)를 작은 게임으로 보고
// 후회 최소화(CFR+)로 풀어, 허세까지 포함한 확률로 고른다. 상대의 버릇(너무 자주 접는가)은 걸기에만 조금 얹는다.
import { START, ANTE, TOP, GAP, weight, compare, blends } from './rules.js';
/** 한쪽이 알 수 있는 것만 남긴다(워커에도 이것만 넘긴다). 0이 나 */
export function view(s, me) {
  const o = [me, 1 - me], two = (a) => o.map((p) => a[p]);
  return { stock: s.stock[me], left: two(s.left), chips: two(s.chips), carry: s.carry, lead: s.lead === me ? 0 : 1, phase: s.phase, mix: s.mix[me], w: two(s.w), bet: two(s.bet), acts: s.acts.map(({ p, up }) => [p === me ? 0 : 1, up]),
    log: s.log.map((r) => ({ w: two(r.w), c: r.fold ? null : two(r.c), fold: r.fold, win: r.win === 2 ? 2 : r.win === me ? 0 : 1, acts: r.acts.map(({ p, up }) => [p === me ? 0 : 1, up]) })) };
}
const pick = (p, rnd) => { let x = rnd() * p.reduce((a, b) => a + b, 0); for (let i = 0; i < p.length; i++) if ((x -= p[i]) < 0) return i; return p.length - 1; };
export const TUNE = { gold: 2.5, silver: 0.5 };
/** 상대에게 남은 술의 짐작: [{ c, p }] 가능성 순. 접은 라운드는 공개되지 않으므로 무게에 맞는 조합을 확률로 나눈다 */
export function belief(v) {
  let B = new Map([['3,10', 1]]), left = 49;
  for (const r of v.log) {
    const N = new Map(), w = r.w[1]; left -= w;
    for (const [k, p] of B) { const [g, s] = k.split(',').map(Number), st = [g, s, left + w - g * 3 - s * 2], list = r.c ? [r.c[1]] : blends(w, st), n = list.length;
      list.forEach((c, i) => { if (c.some((x, j) => x > st[j])) return; const z = `${g - c[0]},${s - c[1]}`, q = r.c ? 1 : (r.win === 0 ? n - i * 0.8 : n) / n; N.set(z, (N.get(z) || 0) + p * q / (r.c ? 1 : n)); }); }
    if (N.size) B = N;
  }
  if (v.w[1]) { const ok = [...B].filter(([k]) => { const [g, s] = k.split(',').map(Number); return blends(v.w[1], [g, s, left - g * 3 - s * 2]).length; }); if (ok.length) B = new Map(ok); }   // 지금 저울에 오른 무게를 만들 수 있는 것만
  const sum = [...B.values()].reduce((a, b) => a + b, 0); return [...B].map(([k, p]) => { const [g, s] = k.split(',').map(Number); return { c: [g, s, left - g * 3 - s * 2], p: p / sum }; }).filter((x) => x.c[2] >= 0).sort((a, b) => b.p - a.p);
}

// ---- 걸기 나무. 쪽 0이 선. 샷은 이번 라운드에 건 양으로 센다
function tree(bet, stack, path, sizes, x, p = 0, depth = 0, opened = false) {
  const call = bet[1 - p] - bet[p], max = Math.max(0, Math.min(stack[p] - call, stack[1 - p])), ups = [];
  if (call) ups.push(-1); ups.push(0); const add = (u) => { u = Math.min(u, max); if (u > 0 && !ups.includes(u)) ups.push(u); };
  if (depth < 4) { if (depth < 3) for (const u of sizes[Math.min(depth, sizes.length - 1)]) add(u); if (max && (p === x.me ? max <= x.cap : depth || max <= 12 || sizes.all)) add(max); }
  if (p === x.me) for (let i = ups.length - 1; i > 0; i--) if (ups[i] > x.cap) ups.splice(i, 1); if (path && path.length && path[0] > 0) add(path[0]);
  const node = { p, ups, kids: [] };
  for (const u of ups) {
    if (u < 0) { node.kids.push({ end: 'fold', win: 1 - p, bet }); continue; }
    const b = bet.slice(), st = stack.slice(); b[p] += call + u; st[p] -= call + u;
    if (!u && (call || opened)) { node.kids.push({ end: 'show', bet: b }); continue; }
    node.kids.push(tree(b, st, path && path[0] === u ? path.slice(1) : null, sizes, x, 1 - p, depth + (u ? 1 : 0), true));
  }
  return node;
}
/** 한 라운드를 푼다. A, B = 선과 후의 손 [{ c, q: 남는 술의 값, e: 다 쓰면 끝인가 }] 를 무게쌍마다 엮는다 */
function worth(D, scale) { return Math.tanh(D / scale) * scale; }
function leaves(node, f) { if (node.end) f(node); else for (const k of node.kids) leaves(k, f); }
function prepare(node, A, B, x) {
  const z = (w) => (w > 0) === (x.me === 1) ? w * x.fear : w;                // 내가 크게 지는 결과는 더 무겁게 본다
  leaves(node, (t) => {
    const n = A.length, m = B.length, U = t.U = new Float64Array(n * m), pot = t.bet[0] + t.bet[1] + x.carry;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const d = t.end === 'fold' ? (t.win ? -1 : 1) : Math.sign(compare(A[i].c, B[j].c)), a = x.chips[0] - t.bet[0] + (d > 0 ? pot : 0), b = x.chips[1] - t.bet[1] + (d < 0 ? pot : 0), over = a < ANTE || b < ANTE || A[i].left < 1 || B[j].left < 1;
      U[i * m + j] = over ? z(worth(a + A[i].left - b - B[j].left, 1)) * x.prize : worth(a - b + A[i].q - B[j].q, x.scale);
    }
  });
  const init = (k) => { if (k.end) return; const s = (k.p ? B : A).length * k.ups.length; k.R = new Float64Array(s); k.S = new Float64Array(s); k.kids.forEach(init); }; init(node);
}
function strat(R, n, a, i, out) { let z = 0; for (let k = 0; k < a; k++) z += R[i * a + k]; for (let k = 0; k < a; k++) out[k] = z > 0 ? R[i * a + k] / z : 1 / a; }
/** me 쪽 손마다의 값. ra, rb는 두 쪽이 여기까지 올 확률 */
function walk(k, me, ra, rb, t, x) {
  const n = ra.length, m = rb.length;
  if (k.end) {
    const v = new Float64Array(me ? m : n), U = k.U; if (me) { for (let i = 0; i < n; i++) if (ra[i]) for (let j = 0; j < m; j++) v[j] -= ra[i] * U[i * m + j]; } else for (let i = 0; i < n; i++) { let z = 0; for (let j = 0; j < m; j++) z += rb[j] * U[i * m + j]; v[i] = z; }
    if (k.end === 'fold' && k.win !== me && x.lean && x.foe === me) { let z = 0; for (const r of me ? ra : rb) z += r; for (let i = 0; i < v.length; i++) v[i] += x.lean * z; } return v;
  }
  const a = k.ups.length, mine = k.p === me, N = k.p ? m : n, r = k.p ? rb : ra, P = new Float64Array(N * a), one = new Float64Array(a); for (let i = 0; i < N; i++) { strat(k.R, N, a, i, one); P.set(one, i * a); }
  const out = new Float64Array(me ? m : n), vs = [];
  for (let u = 0; u < a; u++) { const q = new Float64Array(N); for (let i = 0; i < N; i++) q[i] = r[i] * P[i * a + u]; const v = walk(k.kids[u], me, k.p ? ra : q, k.p ? q : rb, t, x); vs.push(v); if (mine) for (let i = 0; i < N; i++) out[i] += P[i * a + u] * v[i]; else for (let i = 0; i < out.length; i++) out[i] += v[i]; }
  if (mine) for (let i = 0; i < N; i++) for (let u = 0; u < a; u++) { const e = i * a + u; k.R[e] = Math.max(0, k.R[e] + vs[u][i] - out[i]); k.S[e] += t * r[i] * P[e]; }
  return out;
}
const hands = (stock, lo, hi, left, x) => { const out = []; for (let w = lo; w <= hi; w++) for (const c of blends(w, stock)) out.push({ c, w, left: left - w, q: left - w + x.fade * (TUNE.gold * (stock[0] - c[0]) + TUNE.silver * (stock[1] - c[1])) }); return out; };
const SIZES = [[4, 10], [8], []], FINE = Object.assign([[3, 7, 13], [6, 14], [10]], { all: true });
/** 선의 섞기부터 푼다. only가 있으면 그 무게만, fix가 있으면 선의 손 확률은 고정. 선의 손 확률과 후의 손 확률을 준다 */
function* round(LS, FS, x, N, only, fix) {
  const lo = only || 1, hi = only || Math.min(TOP, x.left[0]), groups = [], A = [];
  for (let w = lo; w <= hi; w++) {
    const a = hands(LS, w, w, x.left[0], x); if (!a.length) continue; const g = { w, a, at: A.length, pairs: [] }; A.push(...a); groups.push(g); if (x.left[1] < w - GAP) { g.over = worth(x.chips[0] + x.left[0] - x.chips[1] - x.left[1], 1) * x.prize; continue; }
    g.b = hands(FS, Math.max(1, w - GAP), Math.min(w + GAP, x.left[1]), x.left[1], x); if (!g.b.length) { g.over = -1e3; continue; } g.R = new Float64Array(0);
    for (let z = Math.max(1, w - GAP); z <= Math.min(w + GAP, x.left[1]); z++) { const at = g.b.findIndex((h) => h.w === z); if (at < 0) continue; const b = g.b.filter((h) => h.w === z), k = tree([ANTE, ANTE], [x.chips[0] - ANTE, x.chips[1] - ANTE], null, SIZES, x); if (x.chips.some((n) => n <= ANTE)) Object.assign(k, { end: 'show', bet: [ANTE, ANTE], kids: null }); prepare(k, a, b, x); g.pairs.push({ at, b, k }); }
    const m = g.b.length; g.rb = new Float64Array(m); g.sb = new Float64Array(m); g.pb = new Float64Array(m);
  }
  const n = A.length, ra = new Float64Array(n), sa = new Float64Array(n), pa = new Float64Array(n), norm = (R, P) => { let z = 0; for (const r of R) z += r; for (let i = 0; i < R.length; i++) P[i] = z > 0 ? R[i] / z : 1 / R.length; };
  for (let t = 1; t <= N; t++) for (const me of [0, 1]) {
    if (fix) pa.set(fix); else norm(ra, pa); const va = new Float64Array(n);
    for (const g of groups) {
      const r = pa.subarray(g.at, g.at + g.a.length); if (g.over !== undefined) { if (!me) va.fill(g.over, g.at, g.at + g.a.length); continue; } norm(g.rb, g.pb);
      const vb = me ? new Float64Array(g.b.length) : null; for (const q of g.pairs) { const v = walk(q.k, me, r, g.pb.subarray(q.at, q.at + q.b.length), t, x); if (me) vb.set(v, q.at); else for (let i = 0; i < v.length; i++) va[g.at + i] += v[i]; }
      if (me) { let z = 0, mass = 0; for (const y of r) mass += y; for (let j = 0; j < vb.length; j++) z += vb[j] * g.pb[j]; for (let j = 0; j < vb.length; j++) { g.rb[j] = Math.max(0, g.rb[j] + vb[j] - z); g.sb[j] += t * mass * g.pb[j]; } }
    }
    if (!me && !fix) { let z = 0; for (let i = 0; i < n; i++) z += va[i] * pa[i]; for (let i = 0; i < n; i++) { ra[i] = Math.max(0, ra[i] + va[i] - z); sa[i] += t * pa[i]; } }
    if (me && t % 12 === 0) yield;
  }
  const avg = (S) => { let z = 0; for (const s of S) z += s; return Array.from(S, (s) => (z > 0 ? s / z : 1 / S.length)); };
  return { A, pa: fix || avg(sa), groups: new Map(groups.map((g) => [g.w, { b: g.b, pb: g.sb && avg(g.sb) }])) };
}
/** 무게를 본 뒤의 손 확률: 푼 값에 고른 분포를 섞는다(사람은 정답대로만 섞지 않는다) */
const mixIn = (list, p, B, e) => { const ok = list.map((h) => (B ? B.reduce((z, { c, p: q }) => z + (h.c.every((n, i) => n <= c[i]) ? q : 0), 0) : 1)), z = p.reduce((a, b) => a + b, 0) || 1, n = ok.reduce((a, b) => a + b, 0) || 1; const r = list.map((_, i) => ((1 - e) * p[i] / z + e * ok[i] / n) * (ok[i] > 0 ? 1 : 0)), s = r.reduce((a, b) => a + b, 0) || 1; return r.map((v) => v / s); };
export const LEVELS = { easy: {}, normal: { n: 40, blur: 0.5, slip: 0.5 }, hard: { n: 160, blur: 0.15, adapt: 1, cap: 8, fear: 1 } };
const memo = new Map();
/** 상대가 걸린 샷 앞에서 얼마나 접는가. 양수면 잘 접는 사람이다(샷 단위) */
export function habit(v) { let fold = 0, all = 0; for (const r of v.log) r.acts.forEach(([p, up], i) => { if (p === 1 && i && r.acts[i - 1][1] > 0) { all++; if (up < 0) fold++; } }); return Math.max(-4, Math.min(4, ((fold + 2) / (all + 4) - 0.5) * 12)); }

/** 쉬움: 좋은 술이면 걸고 나쁘면 접는다. 상대가 무엇이든 고르게 섞는다고 본다 */
function simple(v, rnd) {
  if (v.phase === 'mix') {
    const most = v.lead ? Math.min(v.w[1] + GAP, v.left[0]) : Math.min(9, v.left[0]), list = []; for (let w = v.lead ? Math.max(1, v.w[1] - GAP) : 1; w <= most; w++) list.push(...blends(w, v.stock));
    const want = v.lead ? 0 : Math.min(2 + Math.floor(rnd() * 8), Math.max(...list.map(weight))), near = list.filter((c) => Math.abs(weight(c) - want) < 2 || !want); return near[Math.floor(rnd() * near.length)];
  }
  const opp = blends(v.w[1], belief(v)[0].c), p = opp.reduce((a, c) => a + (compare(v.mix, c) > 0 ? 1 : compare(v.mix, c) ? 0 : 0.5), 0) / (opp.length || 1), call = v.bet[1] - v.bet[0], max = Math.max(0, Math.min(v.chips[0] - call, v.chips[1])), pot = v.bet[0] + v.bet[1] + v.carry;
  if (p > 0.72 && max && v.acts.length < 4) return Math.min(max, 2 + Math.floor(rnd() * 5)); return !call || p > call / (pot + call) + 0.12 ? 0 : -1;
}
/** 섞을 차례면 조합 [g, s, b], 걸 차례면 -1 접기 / 0 맞추기 / 올릴 샷 수 */
export function* think(v, level, rnd = Math.random) {
  if (level === 'easy' || rnd() < (LEVELS[level].slip || 0)) return simple(v, rnd);   // 보통은 가끔 쉬움처럼 생각한다
  const L = LEVELS[level], first = !v.lead, B = belief(v), foe = B[0].c, mine = v.mix ? v.stock.map((n, i) => n + v.mix[i]) : v.stock, left = [v.left[0] + v.w[0], v.left[1] + v.w[1]], chips = [v.chips[0] + v.bet[0], v.chips[1] + v.bet[1]], o = first ? [0, 1] : [1, 0];
  const low = Math.min(...left), x = { left: o.map((p) => left[p]), chips: o.map((p) => chips[p]), carry: v.carry, fade: Math.min(1, low / 30), scale: 6 + low * 0.6, prize: 6 + low * 0.6, foe: first ? 1 : 0, lean: 0, me: first ? 0 : 1, cap: L.cap ? Math.max(6, Math.round(L.cap * (1 + (30 - low) / 15))) : 99, fear: L.fear && low > 12 ? L.fear : 1 };
  // prize: 끝난 판은 이겼는가만 중요하므로 이기고 지는 값을 크게 매긴다
  const S = first ? [mine, foe] : [foe, mine], key = JSON.stringify([level, S, x]); let R = memo.get(key); if (!R) { R = yield* round(S[0], S[1], x, L.n); if (memo.size > 6) memo.clear(); memo.set(key, R); }
  const trim = (p) => { const m = Math.max(...p); return p.map((q) => (q < m * 0.08 ? 0 : q)); };
  if (v.phase === 'mix' && first) return R.A[pick(trim(R.pa), rnd)].c;
  const w1 = v.w[o[0]], ia = R.A.map((h, i) => i).filter((i) => R.A[i].w === w1), a = ia.map((i) => R.A[i]), ra = mixIn(a, ia.map((i) => R.pa[i]), first ? null : B, first ? L.blur / 2 : L.blur);
  const key2 = key + w1; let F = memo.get(key2); if (!F) { F = (yield* round(S[0], S[1], x, L.n * 2, w1, ra)).groups.get(w1); memo.set(key2, F); }
  if (v.phase === 'mix') return F.b[pick(trim(F.pb), rnd)].c;
  const w2 = v.w[o[1]], ib = F.b.map((h, i) => i).filter((i) => F.b[i].w === w2), b = ib.map((i) => F.b[i]), rb = mixIn(b, ib.map((i) => F.pb[i]), first ? B : null, first ? L.blur : L.blur / 2);
  const path = v.acts.map((q) => q[1]), k = tree([ANTE, ANTE], x.chips.map((n) => n - ANTE), path, FINE, x); if (L.adapt) x.lean = habit(v); prepare(k, a, b, x);
  const fa = Float64Array.from(ra), fb = Float64Array.from(rb); for (let t = 1; t <= L.n * 3; t++) { walk(k, 0, fa, fb, t, x); walk(k, 1, fa, fb, t, x); if (t % 40 === 0) yield; }
  let at = k; for (const u of path) at = at.kids[at.ups.indexOf(u)]; const list = first ? a : b, i = list.findIndex((h) => !compare(h.c, v.mix)), n = at.ups.length, p = []; for (let u = 0; u < n; u++) p.push(i < 0 ? 0 : at.S[i * n + u]);
  if (!p.some((q) => q > 0)) return path.at(-1) > 0 ? -1 : 0; return at.ups[pick(trim(p), rnd)];
}
export const run = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
/** 같은 무게의 조합들 가운데 얼마나 센가(0~1). 표정에 쓴다 */
export const power = (c) => { const l = blends(weight(c)); return l.length < 2 ? 0.3 : l.findIndex((x) => !compare(x, c)) / (l.length - 1); };
