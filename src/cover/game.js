// Cover Charge 화면과 진행. 잔을 엎어 놓고 큰 잔으로 작은 잔을 덮는다. 덮인 잔은 보이지 않는다
import * as R from './rules.js';
import { think, score } from './ai.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, slab, well, corners, dot, sizeOf, waiting } from '../table.js';
import { cup } from '../draw.js';

const KIND = ['shot', 'rocks', 'pint'], SLOT = 36;
const sizeName = (z) => [tr('작은 잔', 'small glass'), tr('중간 잔', 'medium glass'), tr('큰 잔', 'large glass')][z], side = (p) => (p ? tr('분홍', 'Pink') : tr('초록', 'Green'));
/** 온라인 기록: 어디서(손이면 S M L, 판이면 칸), 어디로. 상대 화면은 180도 돌아가 있다 */
const enc = (m) => (m.from < 0 ? 'SML'[m.z] : m.from) + '' + m.to;
const dec = (s, tok) => { if (!/^[SML0-8][0-8]$/.test(tok)) return; const z = 'SML'.indexOf(tok[0]), to = 8 - tok[1], from = z < 0 ? 8 - tok[0] : -1; return R.moves(s).find((m) => m.to === to && m.from === from && (z < 0 || m.z === z)); };
export const meta = { id: 'cover', title: 'Cover Charge', blurb: () => tr('큰 잔을 엎어 작은 잔을 덮습니다. 내 잔 세 개로 한 줄을 만들면 상대가 세 잔을 마십니다.', 'Flip a bigger glass over a smaller one. Get three of yours in a row and your opponent drinks all three.'), match: true, dealt: true, diagrams: () => [],
  rules: () => tr(['크기가 다른 잔을 두 개씩, 모두 여섯 개를 받습니다.', '내 차례에는 손에 있는 잔을 놓거나, 판 위의 내 잔을 다른 칸으로 옮깁니다.', '잔은 빈칸이나 더 작은 잔 위에 엎을 수 있습니다. 내 잔도 상대 잔도 덮을 수 있습니다.', '덮인 잔은 보이지 않고 움직일 수도 없습니다. 무엇을 덮었는지 기억하세요.', '가로, 세로, 대각선으로 내 잔 세 개가 나란히 보이면 이깁니다. 크기는 상관없습니다.', '잔을 들었을 때 상대의 줄이 드러나면 상대가 이깁니다. 옮긴 잔으로 그 줄을 다시 덮으면 괜찮습니다.', '같은 판이 세 번 나오면 무승부입니다.', '어려움에서는 첫 잔이 무작위로 놓입니다. 그래도 나에게는 반드시 이기는 길이 있습니다.'], [
    'You get six glasses: two small, two medium and two large.', 'On your turn, place a glass from your hand or move one of your glasses on the board.', 'A glass can go on an empty square or over any smaller glass, yours or theirs.', 'A covered glass is hidden and cannot move. Remember what is under there.', 'Three of your visible glasses in a row, column or diagonal win. Size does not matter.', 'If lifting a glass uncovers a line for your opponent, they win, unless you cover that line again with the same move.', 'If the same position appears three times, the game is a draw.', 'On Hard, the first glass is placed at random. There is always a way for you to win.']) };

export function create(sh) {
  const [W, H] = sizeOf(sh.wide), CELL = 54, STEP = CELL + 4, side0 = CELL * 3 + 24, bx = (W - side0) / 2, by = (H - side0) / 2;
  const tray = sh.wide ? [[W - 142, 195], [14, 29]] : [[33, H - 48], [33, 2]], K = CELL / 56;
  const cell = (i) => [bx + 8 + (i % 3) * STEP, by + 8 + (i / 3 | 0) * STEP], foot = (i) => { const [x, y] = cell(i); return [x + CELL / 2, y + CELL - 7]; };
  const slot = (p, z) => [tray[p][0] + 5 + z * 41, tray[p][1] + 5], base = (p, z) => { const [x, y] = slot(p, z); return [x + SLOT / 2, y + SLOT - 4]; };
  let s = R.initial(0), sel = null, targets = [], last = [], ticket = null, wait = 0, over = false, live = false, cups = null, dealt = false;   // sel: 판의 칸(0~8) 또는 손의 크기(-1~-3)
  const human = () => sh.cfg.mode === 'two' || s.turn === 0, ready = () => live && s.winner < 0 && human() && !sh.table.busy();
  const row = () => { const w = s.winner; return w === 0 || w === 1 ? R.lineOf(R.seenBy(s.m[w], s.m[1 - w])) : 0; }, cellsOf = (l) => Array.from({ length: 9 }, (_, i) => i).filter((i) => l >> i & 1);
  function select(v) { sel = v; targets = v === null ? [] : R.moves(s).filter((m) => (v >= 0 ? m.from === v : m.from < 0 && m.z === -v - 1)).map((m) => m.to); if (v !== null) sh.sfx('pick'); refresh(); }
  function slide(m, p, was) {                                     // 엎은 잔이 날아가 덮는다. 닿을 때까지 밑에 있던 잔을 보여 준다
    const [x0, y0] = m.from < 0 ? base(p, m.z) : foot(m.from), [x1, y1] = foot(m.to), k0 = m.from < 0 ? 0.7 : K;
    sh.table.fly({ dur: 20, x0, y0, x1, y1, hide: m.to, was, draw: (c, x, y, lift) => cup(c, x, y - lift * 1.6, m.z, p, { k: k0 + (K - k0) * Math.min(1, Math.hypot(x - x0, y - y0) / (Math.hypot(x1 - x0, y1 - y0) || 1)) }), done: () => sh.sfx(was ? 'hit' : 'place') });
  }
  function commit(m) {
    const p = s.turn, was = R.top(s.m, m.to); if (sh.cfg.mode === 'net' && p === 0) sh.net.send(enc(m));
    s = R.play(s, m); sel = null; targets = []; last = m.from < 0 ? [m.to] : [m.from, m.to]; ticket = null; wait = 0; dealt = false; slide(m, p, was);
    cups = s.winner < 2 && s.winner >= 0 ? cellsOf(row()) : null; refresh();
  }
  /** 이긴 줄의 잔을 진 쪽이 하나씩 비운다 */
  function serve() {
    const i = cups.shift(), z = R.top(s.m, i).z, [x, y] = foot(i), size = 40 * K, n = 3 - cups.length;
    sh.table.drink({ piece: { p: 1 - s.winner, kind: KIND[z], art: 'imp', size }, tone: s.winner, x0: x - size / 2, y0: y - size * 0.85, label: n < 3 ? tr(`${n}잔째!`, `${n} down!`) : tr('끝!', 'Empty!'), gone: i });
  }
  function refresh() {
    const p = s.turn, lost = sh.cfg.mode !== 'two' && s.winner === 1; sh.confirm(null);
    if (s.winner >= 0) return sh.status(s.winner === 2 ? tr('무승부', 'Draw') : sh.wins(s.winner), s.winner === 2 ? 'x' : s.winner, s.why === 'repeat' ? tr('같은 판이 세 번 나왔습니다.', 'The same position came up three times.') : s.why === 'reveal' ? (lost ? tr('잔을 들자 상대의 줄이 드러났습니다.', 'Lifting that glass uncovered their line.') : tr('상대가 잔을 들어 줄이 드러났습니다.', 'A lifted glass uncovered the line.')) : lost ? tr('상대가 세 잔을 나란히 놓았습니다.', 'They got three in a row.') : tr('세 잔이 나란히 섰습니다.', 'Three in a row.'));
    sh.status(sh.turnText(p), p, dealt && human() ? tr('첫 잔은 무작위입니다. 이기는 길이 반드시 있습니다.', 'The first glass was random. You can always win from here.') : !human() ? tr('수를 고르는 중입니다.', 'Thinking...') : sel !== null ? tr('노란 표시가 있는 칸에 엎으세요.', 'Flip it onto a marked square.') : tr('놓거나 옮길 잔을 고르세요.', 'Choose a glass to place or move.'),
      sel >= 0 && sel !== null ? tr('이 잔을 들면 밑에 있던 잔이 드러납니다.', 'Lifting it uncovers whatever is underneath.') : tr('큰 잔은 더 작은 잔을 덮습니다. 덮인 잔을 기억하세요.', 'A bigger glass covers a smaller one. Remember what is hidden.'));
  }
  return {
    ...meta, spots: [...Array.from({ length: 9 }, (_, i) => ({ key: i, at: [...cell(i), CELL, CELL], cols: 3 })), ...[0, 1].flatMap((p) => R.SIZES.map((z) => ({ key: `h${p}${z}`, at: [...slot(p, z), SLOT, SLOT] })))],
    waits: () => ready(),
    ahead: (q = 1) => s.winner === q || s.winner < 0 && score(s.m[q], s.m[1 - q]) >= 4,
    who: (p) => sh.name(p) + tr(' / 남은 잔', ' / in hand'), refresh,
    start() {
      s = R.initial(sh.cfg.first); sel = null; targets = []; last = []; ticket = null; wait = 0; over = false; live = true; cups = null; dealt = false;
      if (sh.cfg.mode === 'ai' && sh.cfg.level === 'hard') { const d = R.deal(); s = d.s; last = [d.mv.to]; dealt = true; slide(d.mv, d.p, null); } refresh();
    },
    stop() { live = false; s = R.initial(0); last = []; sel = null; targets = []; cups = null; dealt = false; },
    tap(key) {
      if (!ready()) return;
      if (typeof key === 'string') { const p = +key[1], z = +key[2]; if (p === s.turn && R.hand(s, p)[z]) select(sel === -z - 1 ? null : -z - 1); return; }
      if (sel !== null && targets.includes(key)) return commit(R.moves(s).find((m) => m.to === key && (sel >= 0 ? m.from === sel : m.from < 0 && m.z === -sel - 1)));
      const t = R.top(s.m, key); select(t && t.p === s.turn && sel !== key ? key : null);
    },
    describe(key) {
      const on = live && s.winner < 0 && human();
      if (typeof key === 'string') { const p = +key[1], z = +key[2], n = R.hand(s, p)[z]; return { on: on && p === s.turn && n > 0, off: !n, badge: n > 1 ? n : '', label: tr(`${side(p)} 손의 ${sizeName(z)} ${n}개`, `${side(p)} hand: ${sizeName(z)} x${n}`) + (sel === -z - 1 && p === s.turn ? tr(', 고름', ', selected') : '') }; }
      const t = R.top(s.m, key), go = targets.includes(key);
      return { on: on && (go || !!t && t.p === s.turn), label: tr(`${(key / 3 | 0) + 1}행 ${key % 3 + 1}열, `, `Row ${(key / 3 | 0) + 1}, column ${key % 3 + 1}, `) + (t ? side(t.p) + ' ' + sizeName(t.z) : tr('빈칸', 'empty')) + (sel === key ? tr(', 고름', ', selected') : '') + (go ? tr(', 갈 수 있음', ', can move here') : '') };
    },
    tick() {
      if (!live || sh.table.busy()) return;
      if (s.winner >= 0) { wait++; if (cups) { if (cups.length) { if (wait > (cups.length === 3 ? 45 : 1)) { wait = 0; serve(); } } else cups = null; return; } if (!over && wait > 40) { over = true; sh.finish(s.winner, s.ply); } return; }
      if (human()) return;
      if (sh.cfg.mode === 'net') { const tok = sh.net.next(); if (tok === undefined) return; const m = dec(s, tok); return m ? commit(m) : sh.net.drop(); }
      wait++; ticket ??= sh.ask('cover', 'think', [s, sh.cfg.level], () => think(s, sh.cfg.level)); const m = ticket(); if (m && wait > 36) commit(m);
    },
    paint(c) {
      bar(c, W, H); slab(c, bx, by, side0, side0);
      for (let i = 0; i < 9; i++) { const [x, y] = cell(i); well(c, x, y, CELL, CELL, i % 2 ? C.plum : C.plum2, '#5a4252'); c.beginPath(); c.ellipse(x + CELL / 2, y + CELL - 9, 21 * K, 6 * K, 0, 0, 7); c.strokeStyle = 'rgba(218,185,205,.16)'; c.lineWidth = 1; c.stroke(); }
      tray.forEach(([x, y], p) => { slab(c, x, y, 128, 46); for (const z of R.SIZES) well(c, ...slot(p, z), SLOT, SLOT, DRINK[p].deep, DRINK[p].dark); });
    },
    render(c) {
      const A = sh.table.anims, win = s.winner >= 0 && !A.some((a) => a.hide !== undefined) ? row() : 0;
      for (let i = 0; i < 9; i++) {
        const a = A.find((q) => q.hide === i), t = a ? a.was : R.top(s.m, i), g = A.find((q) => q.gone === i); if (win >> i & 1) { const [x, y] = cell(i); c.beginPath(); c.roundRect(x + 1, y + 1, CELL - 2, CELL - 2, 4); c.fillStyle = DRINK[s.winner].main; c.globalAlpha = 0.28; c.fill(); c.globalAlpha = 1; }
        if (t && (!g || waiting(g))) cup(c, ...foot(i), t.z, t.p, { k: K, lift: sel === i ? 5 : 0 });
      }
      for (const p of [0, 1]) R.hand(s, p).forEach((n, z) => { if (!n) return; const [x, y] = base(p, z); if (n > 1) cup(c, x + 3.5, y - 3, z, p, { k: 0.7 }); cup(c, x - (n > 1 ? 1.5 : 0), y, z, p, { k: 0.7, lift: p === s.turn && sel === -z - 1 ? 4 : 0 }); });
    },
    ui(c) {
      for (const i of last) corners(c, ...cell(i), CELL, CELL, MARK.last, 9);
      for (const i of targets) { const [x, y] = cell(i); if (R.top(s.m, i)) corners(c, x, y, CELL, CELL, MARK.hit, 17); else dot(c, x + CELL / 2, y + CELL / 2, sh.hover === i ? 7.5 : 5); }
      if (sel !== null) { const z = sel >= 0 ? CELL : SLOT; corners(c, ...(sel >= 0 ? cell(sel) : slot(s.turn, -sel - 1)), z, z, MARK.gold, 12); }
      if (s.winner >= 0 && !sh.table.busy()) for (const i of cellsOf(row())) corners(c, ...cell(i), CELL, CELL, MARK.gold, 17);
    },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; cups = null; select(null); }, R, get live() { return live; }, get judging() { return cups ? 1 : undefined; } },
  };
}
