// One for the Road 화면과 진행. 걷거나 벽을 세우며 반대편 끝줄(문)까지 먼저 간다. 진 쪽이 마신다
import * as R from './rules.js';
import { think, estimate } from './ai.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, slab, corners, dot, sizeOf } from '../table.js';
import { pawn } from '../draw.js';

const WALL = 60;                                                    // 단추 번호: 칸 0~48, 벽을 세우는 점 60~95
export const meta = { id: 'road', title: 'One for the Road', blurb: () => tr('반대편 끝줄에 있는 문까지 먼저 걸어가면 이깁니다. 걷는 대신 벽을 세워 상대의 길을 늘릴 수 있습니다. 진 쪽이 마십니다.', 'Be first to reach the door on the far side. Instead of walking, you can put up a wall to make the other way longer. The loser drinks.'), match: true, diagrams: () => [],
  rules: () => tr(['7×7 판에서 내 말이 맞은편 끝줄에 먼저 닿으면 이깁니다. 나는 위로, 에타노르는 아래로 갑니다.', '내 차례에는 한 칸 걷거나 벽을 하나 세웁니다. 걷는 것은 상하좌우입니다.', `벽은 ${R.WALLS}개씩 있습니다. 두 칸 길이이고, 한번 세우면 치울 수 없습니다.`, '벽은 겹치거나 엇갈릴 수 없습니다. 끝을 잇대는 것은 됩니다.', '상대의 길을 완전히 막는 벽은 세울 수 없습니다. 문으로 가는 길이 하나는 남아야 합니다.', '두 말이 맞닿으면 상대를 뛰어넘을 수 있습니다. 상대 바로 뒤가 벽이나 판 끝이면 상대의 옆 칸으로 비켜 갑니다.', `${R.LIMIT}수가 되도록 아무도 닿지 못하면 무승부입니다.`, '에타노르와는 어려움으로만 둡니다. 이기면 금 뱃지와 점수를 받습니다.'], [
    "On a 7×7 board, be first to reach the far row. You walk up, Eth'anor walks down.", 'On your turn, walk one square or build one wall. You walk up, down, left or right.', `Each side has ${R.WALLS} walls. A wall is two squares long and stays for good.`, 'Walls cannot overlap or cross. They may touch end to end.', 'You cannot wall anyone in. At least one way to the door must stay open.', 'When the two meet, you can jump over the other. If a wall or the edge is right behind them, step to their side instead.', `If nobody gets there in ${R.LIMIT} moves, it is a draw.`, "Against Eth'anor this game is played on Hard only. A win earns the gold badge and points."]) };
const flipC = (c) => (R.M - R.row(c)) * R.N + c % R.N, flipK = (k) => (R.M - 1 - (k / R.M | 0)) * R.M + k % R.M, two = (n) => n.toString(36).padStart(2, '0');
/** 온라인 기록: m 걷기, h 가로 벽, v 세로 벽 뒤에 자리(36진수 두 자리). 상대 화면은 위아래가 뒤집혀 있다 */
const enc = (m) => (m.pass ? 'pass' : m.to !== undefined ? 'm' + two(m.to) : (m.o === R.H ? 'h' : 'v') + two(m.k));
const dec = (s, t) => { const l = R.moves(s); if (t === 'pass') return l.find((m) => m.pass); if (!/^[mhv][0-9a-z]{2}$/.test(t)) return; const n = parseInt(t.slice(1), 36); return t[0] === 'm' ? l.find((m) => m.to === flipC(n)) : l.find((m) => m.k === flipK(n) && m.o === (t[0] === 'h' ? R.H : R.V)); };

export const wire = { enc, dec };

export function create(sh) {
  const [W, H] = sizeOf(sh.wide), Z = sh.wide ? 35 : 26, side = Z * R.N + 8, bx = sh.wide ? 50 : (W - side) / 2, by = sh.wide ? (H - side) / 2 + 2 : 46, K = Z / 35, TALL = Z * 1.2, CORE = 0.74;
  const cell = (c) => [bx + 4 + (c % R.N) * Z, by + 4 + R.row(c) * Z], foot = (c) => { const [x, y] = cell(c); return [x + Z / 2, y + Z - 2.5 * K]; }, point = (k) => [bx + 4 + (k % R.M + 1) * Z, by + 4 + ((k / R.M | 0) + 1) * Z];
  let s = R.initial(0), pend = null, go = [], last = null, ticket = null, wait = 0, over = false, live = false, drank = false, guess = null;   // pend: 세우기 전의 벽 { k, o }
  const human = () => sh.cfg.mode === 'two' || s.turn === 0, ready = () => live && s.winner < 0 && human() && !sh.table.busy();
  function plank(c, x, y, o, p, L = 2 * Z - 3, alpha = 1) {
    const q = DRINK[p]; c.save(); c.globalAlpha = alpha; c.translate(x, y); if (o === R.V) c.rotate(Math.PI / 2); c.beginPath(); c.roundRect(-L / 2, -3, L, 6, 2); c.fillStyle = q.main; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.moveTo(-L / 2 + 3, -1); c.lineTo(L / 2 - 3, -1); c.strokeStyle = q.light; c.lineWidth = 1.2; c.stroke(); c.restore();
  }
  /** 스토리 7일째: 뒤집어 엎은 판 둘레에 쓰러진 잔들. 장식일 뿐 길을 막지 않는다 */
  const SPILL = [[-0.03, 0.12, 0.5, 1], [1.03, 0.3, 2.5, 0], [0.22, 1.035, 1.3, 1], [0.8, -0.035, -1.2, 0], [1.03, 0.84, 0.3, 1], [-0.03, 0.72, 2.9, 0], [0.5, 1.04, -0.2, 0], [0.42, -0.04, 3.4, 1]];
  function spill(c) {
    for (const [u, v, rot, p] of SPILL) { const q = DRINK[p]; c.save(); c.translate(bx + u * side, by + v * side); c.rotate(rot); c.scale(K, K);
      c.beginPath(); c.ellipse(-13, 3, 9, 4.5, 0.2, 0, 7); c.ellipse(-20, -2, 3.5, 2, 0, 0, 7); c.fillStyle = q.dark; c.fill();
      c.beginPath(); c.moveTo(-8, -6); c.lineTo(6, -4.4); c.lineTo(6, 4.4); c.lineTo(-8, 6); c.closePath(); c.fillStyle = '#b9a3b4'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.7; c.lineJoin = 'round'; c.stroke(); c.beginPath(); c.moveTo(-5, -3.4); c.lineTo(3.5, -2.6); c.strokeStyle = '#fdf3f8'; c.lineWidth = 1.3; c.stroke(); c.strokeStyle = C.ink; c.lineWidth = 1.7;
      c.beginPath(); c.ellipse(-8, 0, 2.4, 6, 0, 0, 7); c.fillStyle = q.main; c.fill(); c.stroke(); c.restore(); }
  }
  const turns = (k) => [R.H, R.V].filter((o) => R.can(s, k, o));
  function commit(m) {
    const p = s.turn, from = s.p[p]; if (sh.cfg.mode === 'net' && p === 0) sh.net.send(enc(m)); s = R.play(s, m); pend = null; ticket = null; wait = 0; guess = null; last = m.to === undefined ? null : { p, from };
    if (m.to !== undefined) { const [x0, y0] = foot(from), [x1, y1] = foot(m.to); sh.table.fly({ dur: 18, x0, y0, x1, y1, hide: p, draw: (c, x, y, lift) => pawn(c, x, y - lift, p, TALL), done: () => sh.sfx('place') }); }
    else if (m.k !== undefined) { const [x, y] = point(m.k); sh.table.fly({ dur: 12, x0: x, y0: y - 16, x1: x, y1: y, wall: m.k, draw: (c, u, v) => plank(c, u, v, m.o, p), done: () => sh.sfx('hit') }); }
    refresh();
  }
  function refresh() {
    const p = s.turn, on = live && s.winner < 0 && human(); go = on ? R.steps(s.p, s.w, p) : []; sh.confirm(null);
    if (s.winner >= 0) return sh.status(s.winner === 2 ? tr('무승부', 'Draw') : sh.wins(s.winner), s.winner === 2 ? 'x' : s.winner, s.winner === 2 ? tr(`${R.LIMIT}수가 지났습니다.`, `${R.LIMIT} moves have passed.`) : tr(`${sh.name(s.winner)}, 문에 먼저 닿았습니다.`, `${sh.name(s.winner)} reached the door.`));
    const stuck = on && !go.length && R.moves(s)[0].pass; if (stuck) sh.confirm(tr('넘기기', 'Pass'), () => commit({ pass: 1 })); else if (on && pend) sh.confirm(tr('벽 세우기', 'Build wall'), () => { if (pend && ready()) commit(pend); });
    const far = [0, 1].map((q) => R.field(s.w, q)[s.p[q]]);
    sh.status(sh.turnText(p), p, !human() ? tr('길을 살피는 중입니다.', 'Studying the way...') : stuck ? tr('걸을 곳도 세울 벽도 없습니다.', 'Nowhere to walk and no wall to build.') : pend ? (turns(pend.k).length > 1 ? tr('다시 누르면 방향이 바뀝니다.', 'Tap it again to turn it.') : tr('이 방향으로만 세울 수 있습니다.', 'It only fits this way.')) : s.left[p] ? tr('노란 점으로 걷거나, 칸 사이 모서리를 눌러 벽을 세우세요.', 'Walk to a yellow dot, or tap a corner between squares to build.') : tr('벽을 다 썼습니다. 노란 점으로 걸으세요.', 'No walls left. Walk to a yellow dot.'),
      tr(`문까지 ${sh.name(0)} ${far[0]}걸음, ${sh.name(1)} ${far[1]}걸음`, `Steps to the door: ${sh.name(0)} ${far[0]}, ${sh.name(1)} ${far[1]}`));
  }
  const slots = Array.from({ length: R.SLOTS }, (_, k) => { const [x, y] = point(k); return { key: WALL + k, at: [x - Z / 2, y - Z / 2, Z, Z], cols: R.M }; }), cells = Array.from({ length: R.CELLS }, (_, c) => { const [x, y] = cell(c), m = Z * (1 - CORE) / 2; return { key: c, at: [x + m, y + m, Z * CORE, Z * CORE], cols: R.N }; });
  return {
    ...meta, spots: [...slots, ...cells], who: () => '', waits: () => ready(), refresh,
    ahead: (q = 1) => { if (s.winner >= 0) return s.winner === q; guess ??= s.ply < 4 ? 0 : estimate(s); return (q ? -guess : guess) >= 2.2; },
    start() { s = R.initial(sh.cfg.first); pend = null; last = null; ticket = null; wait = 0; over = false; live = true; drank = false; guess = null; refresh(); },
    stop() { live = false; s = R.initial(0); pend = null; go = []; last = null; },
    tap(key) {
      if (!ready()) return; if (key < WALL) { if (go.includes(key)) commit({ to: key }); else if (pend) { pend = null; refresh(); } return; }
      const k = key - WALL, l = turns(k); if (!l.length) { if (pend) pend = null; sh.toast(s.left[s.turn] ? tr('여기에는 벽을 세울 수 없습니다.', 'No wall fits here.') : tr('벽을 다 썼습니다.', 'No walls left.')); return refresh(); }
      pend = { k, o: pend?.k === k ? l.find((o) => o !== pend.o) || pend.o : l[0] }; sh.sfx('pick'); refresh();
    },
    describe(key) {
      const on = live && s.winner < 0 && human(); if (key >= WALL) { const k = key - WALL, here = s.w[k], set = pend?.k === k; return { on: on && s.left[s.turn] > 0, off: !on || !s.left[s.turn], label: tr(`${(k / R.M | 0) + 1}행과 ${(k / R.M | 0) + 2}행, ${k % R.M + 1}열과 ${k % R.M + 2}열 사이 모서리`, `Corner between rows ${(k / R.M | 0) + 1} and ${(k / R.M | 0) + 2}, columns ${k % R.M + 1} and ${k % R.M + 2}`) + (here ? tr(here === R.H ? ', 가로 벽' : ', 세로 벽', here === R.H ? ', horizontal wall' : ', vertical wall') : set ? tr(pend.o === R.H ? ', 가로로 세우려는 중' : ', 세로로 세우려는 중', pend.o === R.H ? ', about to build horizontally' : ', about to build vertically') : '') }; }
      const i = s.p.indexOf(key), can = go.includes(key); return { on: on && can, off: !can && i < 0, label: tr(`${R.row(key) + 1}행 ${key % R.N + 1}열`, `Row ${R.row(key) + 1}, column ${key % R.N + 1}`) + (i < 0 ? '' : ', ' + sh.name(i)) + (can ? tr(', 걸을 수 있음', ', can walk here') : '') };
    },
    tick() {
      if (!live || sh.table.busy()) return;
      if (s.winner >= 0) {
        wait++; if (!drank && s.winner < 2) { if (wait > 45) { drank = true; wait = 0; const l = 1 - s.winner, [x, y] = foot(s.p[l]), z = 26 * K; sh.table.drink({ piece: { p: l, kind: 'rocks', art: 'imp', size: z }, tone: s.winner, x0: x - z / 2, y0: y - z, label: tr('문 앞에서 끝!', 'Out the door!') }); } return; }
        if (!over && wait > 40) { over = true; sh.finish(s.winner, s.ply); } return;
      }
      if (human()) return; if (sh.cfg.mode === 'net') { const tok = sh.net.next(); if (tok === undefined) return; const m = dec(s, tok); return m ? commit(m) : sh.net.drop(); }
      wait++; ticket ??= sh.ask('road', 'think', [{ p: s.p, w: s.w, left: s.left, turn: s.turn }, sh.cfg.level], () => think(s, sh.cfg.level)); const m = ticket(); if (m && wait > 36) commit(m);
    },
    paint(c) {
      bar(c, W, H); slab(c, bx, by, side, side);
      for (let i = 0; i < R.CELLS; i++) { const [x, y] = cell(i), q = R.GOAL.indexOf(R.row(i)); c.beginPath(); c.roundRect(x + 1.6, y + 1.6, Z - 3.2, Z - 3.2, 3); c.fillStyle = q >= 0 ? DRINK[q].deep : (R.row(i) + i % R.N) % 2 ? C.plum2 : C.plum; c.fill();
        if (q >= 0) { c.strokeStyle = DRINK[q].dark; c.lineWidth = 1.2; c.stroke(); } }
      for (const q of [0, 1]) { const y = q ? by + side - 2 : by + 2; c.beginPath(); c.moveTo(bx + 8, y); c.lineTo(bx + side - 8, y); c.strokeStyle = DRINK[q].main; c.lineWidth = 2.6; c.lineCap = 'round'; c.stroke(); }   // 문이 있는 끝줄
    },
    render(c) {
      const A = sh.table.anims; if (sh.spill) spill(c); for (const q of [0, 1]) for (let i = 0; i < s.left[q]; i++) { if (sh.wide) plank(c, 27, q ? 22 + i * 10 : H - 18 - i * 10, R.H, q, 28); else plank(c, q ? W - 14 - i * 17 : 14 + i * 17, q ? by - 12 : by + side + 11, R.H, q, 14); }
      for (let k = 0; k < R.SLOTS; k++) if (s.w[k] && !A.some((a) => a.wall === k)) plank(c, ...point(k), s.w[k], s.by[k]);
      for (const q of R.row(s.p[0]) <= R.row(s.p[1]) ? [0, 1] : [1, 0]) if (!A.some((a) => a.hide === q)) pawn(c, ...foot(s.p[q]), q, TALL);
    },
    ui(c, blink) {
      if (last && s.winner < 0) corners(c, ...cell(last.from), Z, Z, MARK.last, 7);
      if (ready()) { for (const i of go) { const [x, y] = cell(i); dot(c, x + Z / 2, y + Z / 2, sh.hover === i ? 6.5 : 4.5); } const k = sh.hover - WALL; if (s.left[s.turn]) for (let i = 0; i < R.SLOTS; i++) if (!s.w[i] && i !== pend?.k) { const [x, y] = point(i); c.beginPath(); c.arc(x, y, i === k ? 3.4 : 1.5, 0, 7); c.fillStyle = i === k ? DRINK[s.turn].light : C.lilac; c.fill(); } }
      if (pend) plank(c, ...point(pend.k), pend.o, s.turn, undefined, sh.hover >= 0 && sh.hover < WALL ? 0.16 : blink ? 0.95 : 0.6);   // 칸(걷기)을 가리키는 동안은 세우려던 벽을 흐리게 해 길을 가리지 않는다
    },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; drank = false; pend = null; last = null; guess = null; refresh(); }, R, get live() { return live; }, get judging() { return s.winner >= 0 && !drank && s.winner < 2 ? 1 : undefined; } },
  };
}
