// Wallbanger 화면과 진행. 말을 옮기고 그 말 옆에 벽을 세운다. 땅이 모두 갈리면 넓은 쪽이 이기고 진 쪽이 마신다
import * as R from './rules.js';
import { think, estimate } from './ai.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, slab, corners, dot, sizeOf } from '../table.js';
import { glass } from '../draw.js';

const SIDE = [['위', 'up'], ['오른쪽', 'right'], ['아래', 'down'], ['왼쪽', 'left']], FILL = 3;   // FILL: 끝난 뒤 한 칸을 칠하는 틱
export const meta = { id: 'wall', title: 'Wallbanger', blurb: () => tr('잔을 옮기고 그 옆에 벽을 세웁니다. 벽으로 땅이 모두 갈리면 더 넓은 쪽이 이기고, 진 쪽이 마십니다.', 'Move a glass, then put up a wall beside it. When the walls split the board, the bigger territory wins and the loser drinks.'), match: true, diagrams: () => [],
  rules: () => tr(['7×7 판에서 원형 잔 둘, 사각 잔 둘로 겨룹니다. 원형 잔은 놓인 채로 시작합니다.', '먼저 사각 잔을 하나씩, 선, 후, 후, 선의 순서로 빈칸에 놓습니다.', '내 차례에는 잔 하나를 옮기고, 그 잔의 상하좌우 중 한 곳에 벽을 반드시 세웁니다.', '사각 잔은 한 방향으로 1~2칸 갑니다.', '원형 잔은 한 칸 갑니다. 이어서 왼쪽이나 오른쪽으로 꺾어 한 칸 더 갈 수 있습니다.', '벽과 다른 잔은 지나갈 수 없습니다. 벽이 있는 자리에 또 세울 수 없습니다.', '초록과 분홍의 잔이 같은 땅에 하나도 남지 않으면 바로 끝납니다.', '내 잔이 있는 땅의 칸을 모두 더해 많은 쪽이 이깁니다. 같으면 가장 넓은 땅 하나를 견줍니다.', '에타노르와는 어려움으로만 둡니다. 이기면 금 뱃지와 점수를 받습니다.'], [
    'Two round glasses and two square ones each, on a 7×7 board. The round ones start in place.', 'First, place the square glasses one at a time, in the order first, second, second, first.', 'On your turn, move one glass, then you must put up a wall on one of its four sides.', 'A square glass goes 1 or 2 squares in a straight line.', 'A round glass goes 1 square, and may then turn left or right and go 1 more.', 'You cannot pass through walls or other glasses, or build on top of a wall.', 'The game ends as soon as no Green and Pink glasses share a territory.', 'Add up the squares of every territory your glasses stand in. More wins. If tied, compare the single biggest one.', "Against Eth'anor this game is played on Hard only. A win earns the gold badge and points."]) };
const flip = (c) => (R.N - 1 - (c / R.N | 0)) * R.N + c % R.N, turnD = (d) => (d < 0 || d % 2 ? d : 2 - d);
/** 온라인 기록: 말, 칸(36진수 두 자리), 벽 쪽(없으면 x). 상대 화면은 위아래가 뒤집혀 있다 */
const enc = (m) => (m.i < 0 ? 'pass' : `${m.i % 4}${m.to.toString(36).padStart(2, '0')}${m.d < 0 ? 'x' : m.d}`);
const dec = (s, t) => { const l = R.moves(s); if (t === 'pass') return l.find((m) => m.i < 0); if (!/^[0-3][0-9a-z]{2}[0-3x]$/.test(t)) return; const to = flip(parseInt(t.slice(1, 3), 36)), d = t[3] === 'x' ? -1 : turnD(+t[3]), i = +t[0] + s.turn * 4; return l.find((m) => m.i === i && m.to === to && m.d === d); };

export function create(sh) {
  const [W, H] = sizeOf(sh.wide), Z = sh.wide ? 35 : 26, side = Z * R.N + 8, bx = sh.wide ? 44 : (W - side) / 2, by = sh.wide ? (H - side) / 2 : 44, K = Z / 35;
  const cell = (c) => [bx + 4 + (c % R.N) * Z, by + 4 + (c / R.N | 0) * Z], mid = (c) => { const [x, y] = cell(c); return [x + Z / 2, y + Z / 2]; };
  let s = R.initial(0), sel = null, pend = null, targets = [], last = null, ticket = null, wait = 0, over = false, live = false, tint = [], painted = 0, drank = false, guess = null;   // pend: 옮겼지만 벽을 아직 안 세운 잔 { i, to }
  const human = () => sh.cfg.mode === 'two' || s.turn === 0, ready = () => live && s.winner < 0 && human() && !sh.table.busy(), dropping = () => s.put < 4;
  const where = (i) => (pend && pend.i === i ? pend.to : s.p[i]), who = (c) => [0, 1, 2, 3, 4, 5, 6, 7].find((i) => where(i) === c) ?? -1;
  const free = () => { const l = R.moves(s); return l[0].i < 0 ? 'pass' : !dropping() && l[0].to === s.p[l[0].i] ? 'stay' : ''; };
  function token(c, x, y, i, lift = 0) {                           // 받침 모양이 곧 움직이는 법이다: 둥근 것은 꺾고, 네모는 곧게 간다
    const p = R.owner(i), d = DRINK[p]; c.save(); c.translate(x, y); c.scale(K, K); c.beginPath(); if (R.round(i)) c.arc(0, 0, 13.4, 0, 7); else c.roundRect(-12.6, -12.6, 25.2, 25.2, 4);
    c.fillStyle = d.deep; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = d.main; c.lineWidth = 1.8; if (p) c.setLineDash([4.5, 2.2]); c.stroke(); c.setLineDash([]);
    glass(c, 0, 10 - lift, R.round(i) ? 'shot' : 'rocks', 'imp', p, { k: R.round(i) ? 0.66 : 0.62 }); c.restore();
  }
  function plank(c, at, d, p, k = 1) {                             // 칸 at의 d쪽에 선 벽. p는 세운 편
    const [x, y] = mid(at), h = Z / 2, L = (Z - 3) * k, q = DRINK[p]; c.save(); c.translate(x + [0, h, 0, -h][d], y + [-h, 0, h, 0][d]); if (d % 2) c.rotate(Math.PI / 2);
    c.beginPath(); c.roundRect(-L / 2, -2.9, L, 5.8, 2); c.fillStyle = q.main; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.8; c.stroke(); c.beginPath(); c.moveTo(-L / 2 + 3, -1); c.lineTo(L / 2 - 3, -1); c.strokeStyle = q.light; c.lineWidth = 1.2; c.stroke(); c.restore();
  }
  const slide = (i, from, to) => { const [x0, y0] = mid(from), [x1, y1] = mid(to); sh.table.fly({ dur: 18, x0, y0, x1, y1, hide: i, draw: (c, x, y, lift) => token(c, x, y, i, lift), done: () => sh.sfx('place') }); };
  function select(i) { sel = i; pend = null; targets = i === null ? [] : R.reach(s.p, s.w, i); if (i !== null) sh.sfx('pick'); refresh(); }
  function commit(m, moved) {
    const p = s.turn, from = m.i < 0 ? -1 : s.p[m.i]; if (sh.cfg.mode === 'net' && p === 0) sh.net.send(enc(m));
    s = R.play(s, m); sel = null; pend = null; targets = []; ticket = null; wait = 0; last = { ...m, from }; guess = null;
    if (m.i >= 0 && !moved) { if (from < 0) { const [x, y] = mid(m.to); sh.table.fly({ dur: 16, x0: x, y0: p ? -20 : H + 20, x1: x, y1: y, hide: m.i, draw: (c, u, v, lift) => token(c, u, v, m.i, lift), done: () => sh.sfx('place') }); } else if (from !== m.to) slide(m.i, from, m.to); }
    if (moved) sh.sfx('hit'); mark(); refresh();
  }
  function mark() { tint = R.regions(s).filter((g) => g.who === 1 || g.who === 2).flatMap((g) => g.cells.map((c) => [c, g.who - 1])); if (s.put < 4) tint = []; }
  function refresh() {
    const p = s.turn, f = live && s.winner < 0 && human() ? free() : ''; sh.confirm(null); guess = null;
    if (s.winner >= 0) { const [a, b] = s.area; return sh.status(s.winner === 2 ? tr('무승부', 'Draw') : sh.wins(s.winner), s.winner === 2 ? 'x' : s.winner, tr(`${sh.name(0)} ${a}칸, ${sh.name(1)} ${b}칸.`, `${sh.name(0)} ${a}, ${sh.name(1)} ${b} squares.`) + (s.why === 'big' ? tr(' 가장 넓은 땅으로 갈렸습니다.', ' Decided by the biggest territory.') : '')); }
    if (f === 'pass') sh.confirm(tr('넘기기', 'Pass'), () => commit({ i: -1, to: -1, d: -1 }));
    sh.status(sh.turnText(p), p, !human() ? tr('벽을 세울 자리를 살피는 중입니다.', 'Looking for a place to build...') : f === 'pass' ? tr('움직일 잔도 세울 벽도 없습니다.', 'No moves and nowhere to build.') : dropping() ? tr('사각 잔을 놓을 빈칸을 고르세요.', 'Choose an empty square for a square glass.') : pend ? tr('벽을 세울 쪽의 옆 칸을 누르세요.', 'Tap the neighbouring square where the wall goes.') : f === 'stay' ? tr('움직일 잔이 없습니다. 잔을 골라 벽만 세우세요.', 'No glass can move. Pick one and just build.') : sel !== null ? tr('노란 점으로 옮깁니다.', 'Move to a yellow dot.') : tr('옮길 잔을 고르세요.', 'Choose a glass to move.'),
      pend ? tr('잔을 다시 누르면 옮긴 것을 되돌립니다.', 'Tap the glass again to take the move back.') : dropping() ? tr('선, 후, 후, 선의 순서로 놓습니다.', 'Placing order: first, second, second, first.') : sel !== null && !R.round(sel) ? tr('사각 잔: 한 방향으로 1~2칸', 'Square: 1 or 2 squares straight') : sel !== null ? tr('원형 잔: 한 칸, 꺾어서 한 칸 더', 'Round: 1 square, then turn for 1 more') : tr('벽이 두 색의 땅을 모두 가르면 끝납니다.', 'It ends when walls separate the two colours.'));
  }
  const build = () => (pend ? R.sides(s.w, pend.to) : []), toward = (key) => build().find((d) => pend.to + R.D[d] === key);
  return {
    ...meta, spots: Array.from({ length: R.CELLS }, (_, c) => ({ key: c, at: [...cell(c), Z, Z], cols: R.N })), who: () => '', waits: () => ready(), refresh,
    ahead: (q = 1) => { if (s.winner >= 0) return s.winner === q; guess ??= s.put < 4 ? 0 : estimate(s); return (q ? -guess : guess) >= 4; },
    start() { s = R.initial(sh.cfg.first); sel = null; pend = null; targets = []; last = null; ticket = null; wait = 0; over = false; live = true; tint = []; painted = 0; drank = false; refresh(); },
    stop() { live = false; s = R.initial(0); sel = null; pend = null; targets = []; last = null; tint = []; painted = 0; },
    tap(key) {
      if (!ready()) return; if (dropping()) { const m = R.moves(s).find((x) => x.to === key); if (m) commit(m); return; }
      if (pend) { const d = toward(key); if (d !== undefined) return commit({ ...pend, d }, true); if (key === pend.to) { sh.sfx('tick'); return select(null); } return; }
      if (sel !== null && targets.includes(key)) { const from = s.p[sel]; pend = { i: sel, to: key }; slide(sel, from, key); targets = []; return refresh(); }
      const i = who(key); if (i < 0 || R.owner(i) !== s.turn || i === sel) return select(null); if (free() === 'stay') { if (!R.sides(s.w, key).length) return; sel = i; pend = { i, to: key }; sh.sfx('pick'); return refresh(); } select(i);
    },
    describe(key) {
      const on = live && s.winner < 0 && human(), i = who(key), go = targets.includes(key), d = toward(key), r = key / R.N | 0, c = key % R.N, own = i >= 0 && R.owner(i) === s.turn, shut = [0, 1, 2, 3].filter((e) => R.edge(key, e) >= 0 && s.w[R.edge(key, e)]);
      return { on: on && (dropping() ? i < 0 : pend ? d !== undefined || key === pend.to : go || own), label: tr(`${r + 1}행 ${c + 1}열, `, `Row ${r + 1}, column ${c + 1}, `) + (i < 0 ? tr('빈칸', 'empty') : (R.owner(i) ? tr('분홍', 'Pink') : tr('초록', 'Green')) + ' ' + (R.round(i) ? tr('원형 잔', 'round glass') : tr('사각 잔', 'square glass'))) + (shut.length ? tr(', 벽: ', ', walls: ') + shut.map((e) => tr(...SIDE[e])).join(tr(', ', ' and ')) : '') + (sel === i && i >= 0 ? tr(', 고름', ', selected') : '') + (go ? tr(', 갈 수 있음', ', can move here') : '') + (d !== undefined ? tr(', 이쪽에 벽 세우기', ', build a wall on this side') : '') };
    },
    tick() {
      if (!live || sh.table.busy()) return;
      if (s.winner >= 0) {
        wait++; if (painted < tint.length) { if (wait > 30 && wait % FILL === 0) { painted++; if (painted % 3 === 1) sh.sfx('tick'); } if (painted === tint.length) wait = 0; return; }
        if (!drank && s.winner < 2) { if (wait > 40) { drank = true; wait = 0; const l = 1 - s.winner, i = l * 4 + 2, [x, y] = mid(s.p[i]), z = 26 * K; sh.table.drink({ piece: { p: l, kind: 'rocks', art: 'imp', size: z }, tone: s.winner, x0: x - z / 2, y0: y - z / 2, label: tr(`${Math.abs(s.area[0] - s.area[1]) || 1}칸 차이!`, `By ${Math.abs(s.area[0] - s.area[1]) || 1}!`) }); } return; }
        if (!over && wait > 40) { over = true; sh.finish(s.winner, s.ply); } return;
      }
      if (human()) return;
      if (sh.cfg.mode === 'net') { const tok = sh.net.next(); if (tok === undefined) return; const m = dec(s, tok); return m ? commit(m) : sh.net.drop(); }
      wait++; ticket ??= sh.ask('wall', 'think', [{ p: s.p, w: s.w, first: s.first, turn: s.turn, put: s.put }, sh.cfg.level], () => think(s, sh.cfg.level)); const m = ticket(); if (m && wait > 36) commit(m);
    },
    paint(c) {
      bar(c, W, H); slab(c, bx, by, side, side);
      for (let i = 0; i < R.CELLS; i++) { const [x, y] = cell(i); c.beginPath(); c.roundRect(x + 1.4, y + 1.4, Z - 2.8, Z - 2.8, 3); c.fillStyle = ((i / R.N | 0) + i % R.N) % 2 ? C.plum2 : C.plum; c.fill(); }
    },
    render(c) {
      const A = sh.table.anims, flying = (i) => A.some((a) => a.hide === i), full = s.winner >= 0;
      tint.forEach(([i, p], k) => { const [x, y] = cell(i), hit = full && k < painted; c.beginPath(); c.roundRect(x + 1.4, y + 1.4, Z - 2.8, Z - 2.8, 3); c.fillStyle = hit ? DRINK[p].dark : DRINK[p].deep; c.globalAlpha = hit ? 1 : 0.85; c.fill(); c.globalAlpha = 1; });
      for (let i = 0; i < R.CELLS; i++) for (const d of [1, 2]) { const e = R.edge(i, d); if (e < 0 || !s.w[e]) continue; const now = last && last.i >= 0 && last.d >= 0 && R.edge(last.to, last.d) === e && flying(last.i); if (!now) plank(c, i, d, s.w[e] - 1); }
      for (let i = 0; i < 8; i++) { const at = where(i); if (at >= 0 && !flying(i)) token(c, ...mid(at), i, sel === i && !pend ? 4 : 0); }
    },
    ui(c, blink) {
      if (last && last.i >= 0 && s.winner < 0 && sel === null) corners(c, ...cell(last.to), Z, Z, MARK.last, 7); for (const i of targets) { const [x, y] = mid(i); dot(c, x, y, sh.hover === i ? 6 : 4); }
      if (pend && !sh.table.busy()) { for (const d of build()) { const n = pend.to + R.D[d], hot = sh.hover === n, [x, y] = mid(n); c.globalAlpha = hot ? 1 : blink ? 0.75 : 0.4; plank(c, pend.to, d, s.turn); c.globalAlpha = 1; if (who(n) < 0) { c.save(); c.translate(x, y); c.rotate(d * Math.PI / 2); c.beginPath(); c.moveTo(0, 5 * K); c.lineTo(-6 * K, -4 * K); c.lineTo(6 * K, -4 * K); c.closePath(); c.fillStyle = MARK.gold; c.strokeStyle = C.ink; c.lineWidth = 1.6; c.fill(); c.stroke(); c.restore(); } } corners(c, ...cell(pend.to), Z, Z, MARK.gold, 8); }
      else if (sel !== null) corners(c, ...cell(s.p[sel]), Z, Z, MARK.gold, 8);
    },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; drank = false; painted = 0; pend = null; sel = null; targets = []; s.area ??= v.winner >= 0 ? [20, 20] : null; mark(); refresh(); }, R, get live() { return live; }, get judging() { return s.winner >= 0 && !drank && s.winner < 2 ? 1 : undefined; } },
  };
}
