// 숨은 게임: 에타노르와 두는 체스. 로비에 나오지 않고 점수와 뱃지에도 들어가지 않는다(이 버전에만 있다)
import * as R from './rules.js';
import { think } from './ai.js';
import { chessman } from './draw.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, slab, corners, dot, sizeOf } from '../table.js';
const WORTH = [0, 1, 3, 3, 5, 9, 0], NAME = [null, ['폰', 'Pawn'], ['나이트', 'Knight'], ['비숍', 'Bishop'], ['룩', 'Rook'], ['퀸', 'Queen'], ['킹', 'King']];
const side = (p) => (p ? tr('분홍', 'Pink') : tr('초록', 'Green')), sq = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 3));
export const meta = { id: 'chess', title: 'Old Fashioned', blurb: () => tr('체스. 에타노르가 먼지를 털어 꺼낸 오래된 판입니다.', "Chess. An old board Eth'anor dusted off."), diagrams: () => [],
  rules: () => tr(['보통의 체스 규칙입니다. 상대 킹을 체크메이트하면 이깁니다.', '캐슬링과 앙파상을 쓸 수 있습니다.', '폰이 끝줄에 닿으면 퀸이 됩니다.', '둘 수 있는 수가 없는데 체크가 아니면(스테일메이트) 무승부입니다.', '같은 국면이 세 번 나오거나, 50수 동안 잡은 기물도 폰의 전진도 없으면 무승부입니다.', '이 판은 점수와 뱃지에 들어가지 않습니다.'], [
    'Standard chess. Checkmate the enemy king to win.', 'Castling and en passant are allowed.', 'A pawn that reaches the far row becomes a queen.', 'If a player has no legal move and is not in check (stalemate), the game is a draw.', 'Threefold repetition, or fifty moves without a capture or pawn move, is a draw.', 'This game does not count toward your score or badges.']) };

export function create(sh) {
  const [W, H] = sizeOf(sh.wide), Z = sh.wide ? 23 : 22, bx = (W - Z * 8) / 2, by = (H - Z * 8) / 2 + (sh.wide ? 4 : 0);
  const cell = (i) => [bx + (i & 7) * Z, by + (i >> 3) * Z], foot = (i) => { const [x, y] = cell(i); return [x + Z / 2, y + Z - 3]; };
  const man = (c, x, y, v, lift) => chessman(c, x, y, Z * 0.8, Math.abs(v), DRINK[R.owner(v)], lift);
  let s = R.initial(0), sel = -1, targets = [], last = [], ticket = null, wait = 0, over = false, live = false, list = null;
  const human = () => s.turn === 0, legal = () => (list ??= R.moves(s)), ready = () => live && s.winner < 0 && human() && !sh.table.busy();
  function select(v) { sel = v; targets = v < 0 ? [] : legal().filter((m) => m.from === v).map((m) => m.to); if (v >= 0) sh.sfx('pick'); refresh(); }
  function commit(m) {
    const b4 = s, v = b4.b[m.from], [x0, y0] = foot(m.from), [x1, y1] = foot(m.to); s = R.play(b4, m); list = null; sel = -1; targets = []; last = [m.from, m.to]; ticket = null; wait = 0;
    sh.table.fly({ dur: 18, x0, y0, x1, y1, hide: m.to, draw: (c, x, y, lift) => man(c, x, y, v, lift), done: () => sh.sfx(m.cap ? 'hit' : 'place') }); refresh();
  }
  function refresh() {
    if (s.winner >= 0) { const lost = s.winner === 1;
      return sh.status(s.winner === 2 ? tr('무승부', 'Draw') : sh.wins(s.winner), s.winner, { mate: lost ? tr('체크메이트를 당했습니다.', 'You were checkmated.') : tr('체크메이트!', 'Checkmate!'), stale: tr('둘 수 있는 수가 없습니다(스테일메이트).', 'No legal moves (stalemate).'), repeat: tr('같은 국면이 세 번 나왔습니다.', 'The same position came up three times.'), fifty: tr('50수 동안 진전이 없었습니다.', 'Fifty moves passed without progress.'), bare: tr('메이트를 낼 기물이 남지 않았습니다.', 'Not enough pieces left to checkmate.') }[s.reason]); }
    const check = R.inCheck(s);
    sh.status(sh.turnText(s.turn), s.turn, !human() ? (check ? tr('체크! 에타노르가 수를 고르는 중입니다.', "Check! Eth'anor is thinking...") : tr('수를 고르는 중입니다.', 'Thinking...')) : check ? tr('체크! 킹을 지켜야 합니다.', 'Check! Protect your king.') : sel >= 0 ? tr('노란 점이나 노란 테두리 칸으로 옮깁니다.', 'Move to a yellow dot or a yellow frame.') : tr('움직일 기물을 고르세요.', 'Choose a piece to move.'),
      sel >= 0 ? tr(...NAME[Math.abs(s.b[sel])]) + ' ' + sq(sel) : tr('폰이 끝줄에 닿으면 퀸이 됩니다.', 'A pawn that reaches the far row becomes a queen.'));
  }
  return {
    ...meta, spots: Array.from({ length: 64 }, (_, i) => ({ key: i, at: [...cell(i), Z, Z], cols: 8 })),
    waits: () => ready(), unit: () => tr('수', 'moves'),
    ahead: (q = 1) => s.winner === q || s.winner < 0 && [...s.b].reduce((v, x) => v + (x ? (R.owner(x) === q ? 1 : -1) * WORTH[Math.abs(x)] : 0), 0) >= 3,
    who: (p) => sh.name(p), refresh,
    start() { s = R.initial(sh.cfg.first); list = null; sel = -1; targets = []; last = []; ticket = null; wait = 0; over = false; live = true; refresh(); },
    stop() { live = false; s = R.initial(0); list = null; last = []; sel = -1; targets = []; },
    tap(key) {
      if (!ready()) return;
      if (sel >= 0 && targets.includes(key)) return commit(legal().find((m) => m.from === sel && m.to === key));
      const v = s.b[key]; select(v && R.owner(v) === s.turn && sel !== key ? key : -1);
    },
    describe(key) { const v = s.b[key], on = live && s.winner < 0 && human(); return { on: on && (!!v && R.owner(v) === s.turn || targets.includes(key)), label: sq(key) + ', ' + (v ? side(R.owner(v)) + ' ' + tr(...NAME[Math.abs(v)]) : tr('빈칸', 'empty')) + (targets.includes(key) ? tr(', 갈 수 있음', ', can move here') : '') }; },
    tick() {
      if (!live || sh.table.busy()) return;
      if (s.winner >= 0) { if (!over && ++wait > 40) { over = true; sh.finish(s.winner, s.ply); } return; }
      if (human()) return; wait++;
      ticket ??= sh.ask('chess', 'think', [{ b: s.b, turn: s.turn, castle: s.castle, ep: s.ep, half: s.half }, 'hard'], () => think(s, 'hard'));
      const m = ticket(); if (m && wait > 30) commit(legal().find((x) => x.from === m.from && x.to === m.to) || legal()[0]);
    },
    paint(c) {
      bar(c, W, H); slab(c, bx - 6, by - 6, Z * 8 + 12, Z * 8 + 12);
      for (let i = 0; i < 64; i++) { const [x, y] = cell(i); c.fillStyle = ((i >> 3) + i) % 2 ? '#3a2330' : '#8d6a7e'; c.fillRect(x, y, Z, Z); }
      c.strokeStyle = C.ink; c.lineWidth = 1.5; c.strokeRect(bx, by, Z * 8, Z * 8);
    },
    render(c) { const A = sh.table.anims; for (let i = 0; i < 64; i++) if (s.b[i] && !A.some((a) => a.hide === i)) { const [x, y] = foot(i); man(c, x, y, s.b[i], sel === i ? 3 : 0); } },
    ui(c, blink) {
      for (const i of last) corners(c, ...cell(i), Z, Z, MARK.last, 6);
      for (const i of targets) { const [x, y] = cell(i); if (s.b[i]) corners(c, x, y, Z, Z, MARK.hit, 9); else dot(c, x + Z / 2, y + Z / 2, sh.hover === i ? 5 : 3.2); }
      if (sel >= 0) corners(c, ...cell(sel), Z, Z, MARK.gold, 8);
      if (live && s.winner < 0 && blink && R.inCheck(s)) corners(c, ...cell(R.kingAt(s.b, s.turn)), Z, Z, MARK.danger, 11);
    },
    debug: { get s() { return s; }, set s(v) { s = v; list = null; over = false; ticket = null; wait = 0; select(-1); }, R, get live() { return live; } },
  };
}
