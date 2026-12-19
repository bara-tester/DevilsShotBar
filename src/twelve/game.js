// 십이장기 화면과 진행
import * as R from './rules.js';
import { think } from './ai.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, slab, well, corners, dot, drawPiece, waiting, sizeOf } from '../table.js';

const CELL = 46, STEP = 50, SLOT = 36, HAND = [1, 2, 4];
// 잔 번호 → 동물 스티커와 잔 모양. 왕은 편마다 다르다: 초록은 청룡, 분홍은 적룡
const artOf = (type, p) => (type === R.WANG ? (p ? 'red' : 'blue') : { [R.JANG]: 'tiger', [R.SANG]: 'phoenix', [R.JA]: 'horse', [R.HU]: 'qilin' }[type]);
const KIND = { [R.JANG]: 'shot', [R.SANG]: 'shot', [R.WANG]: 'king', [R.JA]: 'shot', [R.HU]: 'deluxe' };
/** 온라인 기록: 두 글자(어디서, 어디로). 손에서 놓으면 앞 글자가 J, S, A. 상대 화면은 180도 돌아가 있다 */
const enc = (m) => (m.from < 0 ? 'JSA'[[1, 2, 4].indexOf(m.type)] : m.from.toString(36)) + m.to.toString(36);
const dec = (s, tok) => { const k = 'JSA'.indexOf(tok[0]), to = 11 - parseInt(tok[1], 36), from = k < 0 ? 11 - parseInt(tok[0], 36) : -1; return R.moves(s).find((m) => m.to === to && m.from === from && (k < 0 || m.type === [1, 2, 4][k])); };
const WORTH = { [R.JANG]: 5, [R.SANG]: 4, [R.WANG]: 0, [R.JA]: 1.5, [R.HU]: 2 };   // 초상의 표정을 정할 때만 쓴다
const HELP = { 1: ['백호(장): 앞뒤좌우로 한 칸', 'Tiger: one square forward, back, left or right'], 2: ['봉황(상): 대각선으로 한 칸', 'Phoenix: one square diagonally'], 3: ['용(왕): 모든 방향으로 한 칸', 'Dragon (king): one square in any direction'], 4: ['말(자): 앞으로 한 칸. 상대 진영에 들어가면 기린', 'Horse: one square forward. Becomes a Qilin in the enemy camp'], 5: ['기린(후): 뒤쪽 대각선을 뺀 모든 방향으로 한 칸', 'Qilin: one square in any direction except diagonally back'] };
const NAME = { 1: 'Tiger', 2: 'Phoenix', 3: 'Dragon', 4: 'Horse', 5: 'Qilin' }, nameOf = (t) => tr(R.NAMES[t], NAME[t]), side = (p) => (p ? tr('분홍', 'Pink') : tr('초록', 'Green'));
export const meta = { id: 'twelve', title: 'Frenemy Shots', blurb: () => tr('열두 칸, 술잔 여덟 개. 잡힌 잔은 마시고, 상대 술로 다시 채웁니다.', 'Twelve squares, eight glasses. Lose a glass and you drink it, then it is refilled and fights for the other side.'),
  diagrams: () => [1, 2, 3, 4, 5].map((t) => ({ n: 3, on: R.DIRS[t].map(([r, c]) => (r + 1) * 3 + c + 1), text: tr(...HELP[t]), art: (t === R.WANG ? ['blue', 'red'] : [artOf(t)]) })),
  rules: () => tr(['한 번에 잔 하나를 한 칸 움직이거나, 잡아 둔 잔을 빈칸에 놓습니다.', '잔을 잡히면 그 술을 마십니다. 빈 잔은 잡은 쪽 술로 채워져 잡은 쪽 잔이 됩니다.', '잡은 잔은 상대 진영(끝줄)에 놓을 수 없습니다.', '말(자)이 상대 진영에 들어가면 뒤집혀 기린(후)이 됩니다. 잡힌 기린은 다시 말(자)이 됩니다.', '상대 왕을 잡으면 이깁니다.', '내 왕이 상대 진영에 들어가 상대의 한 턴을 버텨도 이깁니다.', '같은 국면이 세 번 나오면 무승부입니다.'], [
    'On your turn, move one glass one square, or place a captured glass on an empty square.', 'When your glass is captured, you drink it. The empty glass is refilled by the captor and joins their side.', 'You cannot place a captured glass in the enemy camp (the far row).', 'A Horse that enters the enemy camp flips into a Qilin. A captured Qilin turns back into a Horse.', 'Capture the enemy king to win.', 'You also win if your king enters the enemy camp and survives one enemy turn.', 'If the same position appears three times, the game is a draw.']) };

export function create(sh) {
  const [W, H] = sizeOf(sh.wide), bx = (W - 162) / 2, by = (H - 212) / 2;
  const tray = sh.wide ? [[W - 142, by + 166], [14, by]] : [[33, H - 48], [33, 2]];
  const cell = (i) => [bx + 8 + (i % 3) * STEP, by + 8 + (i / 3 | 0) * STEP], slot = (p, k) => [tray[p][0] + 5 + k * 41, tray[p][1] + 5];
  const piece = (type, p, size = 40) => ({ p, kind: KIND[type], art: artOf(type, p), size, dots: R.DIRS[type] });
  let s = R.initial(0), sel = null, targets = [], last = [], dangerAt = -1, ticket = null, wait = 0, over = false, live = false;

  const human = () => sh.cfg.mode === 'two' || s.turn === 0;
  const legal = () => R.moves(s), ready = () => live && s.winner < 0 && human() && !sh.table.busy();
  function select(v) {
    sel = v; targets = v === null ? [] : legal().filter((m) => (v >= 0 ? m.from === v : m.from < 0 && m.type === -v)).map((m) => m.to);
    if (v !== null) sh.sfx('pick'); refresh();
  }
  function commit(m) {
    const b4 = s, p = s.turn, cap = m.from < 0 ? 0 : Math.abs(b4.b[m.to]);
    s = R.play(b4, m); sel = null; if (sh.cfg.mode === 'net' && p === 0) sh.net.send(enc(m)); targets = []; last = m.from < 0 ? [m.to] : [m.from, m.to]; ticket = null; wait = 0;
    const [cx, cy] = cell(m.to), [sx, sy] = m.from < 0 ? slot(p, HAND.indexOf(m.type)) : cell(m.from), o = m.from < 0 ? 0 : 1;
    sh.table.fly({ dur: 20, piece: piece(m.type, p), x0: sx + o * 3, y0: sy + o * 3, x1: cx + 3, y1: cy + 3, hide: m.to, done: () => sh.sfx(cap ? 'hit' : 'place') });
    if (cap) { const t = cap === R.HU ? R.JA : cap, k = HAND.indexOf(t), to = k < 0 ? [0, 0] : slot(p, k);        // 왕은 마시고 끝, 나머지는 채워서 손으로
      sh.table.drink({ piece: piece(cap, 1 - p), x0: cx + 3, y0: cy + 3, refill: k >= 0, x1: to[0] + 1, y1: to[1] + 1, size: 34, hand: p * 10 + t }); }
    refresh();
  }
  function refresh() {
    const p = s.turn, foe = 1 - p, k = R.kingAt(s.b, p), fk = R.kingAt(s.b, foe), lost = sh.cfg.mode !== 'two' && s.winner === 1;
    if (s.winner >= 0) { dangerAt = -1;
      return sh.status(s.winner === 2 ? tr('무승부', 'Draw') : sh.wins(s.winner), s.winner, { capture: lost ? tr('왕이 잡혔습니다.', 'Your king was captured.') : tr('왕을 잡았습니다.', 'The enemy king was captured.'), camp: lost ? tr(sh.name(1) + '의 왕이 내 진영에서 버텼습니다.', 'The enemy king held out in your camp.') : tr('왕이 상대 진영에서 버텼습니다.', 'The king held out in the enemy camp.'), repeat: tr('같은 국면이 세 번 나왔습니다.', 'The same position came up three times.') }[s.reason]); }
    const invaded = (fk / 3 | 0) === R.campRow(foe);
    dangerAt = invaded ? fk : R.attacked(s.b, k, p) ? k : -1;
    sh.status(sh.turnText(p), p, invaded ? (human() ? tr('상대 왕이 진영에 들어왔습니다. 지금 잡지 못하면 집니다.', 'The enemy king is in your camp. Capture it now or you lose.') : tr('왕이 진영에 들어갔습니다. 이번 턴을 버티면 이깁니다.', 'Your king is in the enemy camp. Survive this turn to win.'))
      : !human() ? tr('수를 고르는 중입니다.', 'Thinking...') : dangerAt >= 0 ? tr('장군! 왕이 잡힐 수 있습니다.', 'Check! Your king is in danger.') : sel !== null ? tr('노란 점이나 노란 테두리 칸으로 옮깁니다.', 'Move to a yellow dot or a yellow frame.') : tr('움직일 잔을 고르세요.', 'Choose a glass to move.'),
    sel !== null ? tr(...HELP[sel < 0 ? -sel : Math.abs(s.b[sel])]) : tr('잔 받침의 화살표가 갈 수 있는 방향입니다.', 'Arrows on the coaster show where a glass can go.'));
  }
  return {
    ...meta, spots: [...Array.from({ length: 12 }, (_, i) => ({ key: i, at: [...cell(i), CELL, CELL], cols: 3 })), ...[0, 1].flatMap((p) => HAND.map((t, k) => ({ key: `h${p}${t}`, at: [...slot(p, k), SLOT, SLOT] })))],
    waits: () => ready(),                                         // 사람이 둘 차례인가
    ahead: (q = 1) => s.winner === q || s.winner < 0 && [...s.b].reduce((v, x) => v + (x ? (R.owner(x) === q ? 1 : -1) * WORTH[Math.abs(x)] : 0), 0) + HAND.reduce((v, t) => v + (s.h[q][t] - s.h[1 - q][t]) * WORTH[t], 0) >= 2,
    who: (p) => sh.name(p) + tr(' / 잡은 잔', ' / captured'), refresh,
    start() { s = R.initial(sh.cfg.first); sel = null; targets = []; last = []; ticket = null; wait = 0; over = false; live = true; refresh(); },
    stop() { live = false; s = R.initial(0); last = []; sel = null; targets = []; dangerAt = -1; },
    tap(key) {
      if (!ready()) return;
      if (typeof key === 'string') { const p = +key[1], t = +key[2]; if (p === s.turn && s.h[p][t]) select(sel === -t ? null : -t); return; }
      if (sel !== null && targets.includes(key)) return commit(legal().find((m) => m.to === key && (sel >= 0 ? m.from === sel : m.from < 0 && m.type === -sel)));
      const v = s.b[key]; select(v && R.owner(v) === s.turn && sel !== key ? key : null);
    },
    describe(key) {
      const on = live && s.winner < 0 && human();
      if (typeof key === 'string') { const p = +key[1], t = +key[2], n = s.h[p][t]; return { on: on && p === s.turn && n > 0, off: !n, badge: n > 1 ? n : '', label: tr(`${side(p)} 손의 ${nameOf(t)} ${n}개`, `${side(p)} hand: ${nameOf(t)} x${n}`) }; }
      const v = s.b[key], own = !!v && R.owner(v) === s.turn;
      return { on: on && (own || targets.includes(key)), label: tr(`${(key / 3 | 0) + 1}행 ${key % 3 + 1}열, `, `Row ${(key / 3 | 0) + 1}, column ${key % 3 + 1}, `) + (v ? side(R.owner(v)) + ' ' + nameOf(Math.abs(v)) : tr('빈칸', 'empty')) + (targets.includes(key) ? tr(', 갈 수 있음', ', can move here') : '') };
    },
    tick() {
      if (!live || sh.table.busy()) return;
      if (s.winner >= 0) { if (!over && ++wait > 40) { over = true; sh.finish(s.winner, s.ply); } return; }
      if (human()) return;
      if (sh.cfg.mode === 'net') { const tok = sh.net.next(); if (tok === undefined) return; const m = dec(s, tok); return m ? commit(m) : sh.net.drop(); }
      wait++;
      ticket ??= sh.ask('twelve', 'think', [{ ...s }, sh.cfg.level], () => think(s, sh.cfg.level === 'hard' ? 'normal' : sh.cfg.level));
      const m = ticket(); if (m && wait > 36) commit(m);
    },
    paint(c) {
      bar(c, W, H); slab(c, bx, by, 162, 212);
      for (let i = 0; i < 12; i++) { const r = i / 3 | 0, home = r === 0 ? DRINK[1] : r === 3 ? DRINK[0] : null; well(c, ...cell(i), CELL, CELL, home ? home.deep : (r + i % 3) % 2 ? C.plum2 : C.plum, home ? home.dark : '#5a4252'); }
      tray.forEach(([x, y], p) => { slab(c, x, y, 128, 46); for (let k = 0; k < 3; k++) well(c, ...slot(p, k), SLOT, SLOT, DRINK[p].deep, DRINK[p].dark); });
    },
    render(c, t) {
      const A = sh.table.anims;
      for (const a of A) if (waiting(a)) drawPiece(c, a.x0, a.y0, a.piece, 0, t);
      for (let i = 0; i < 12; i++) if (s.b[i] && !A.some((a) => a.hide === i)) { const [x, y] = cell(i); drawPiece(c, x + 3, y + 3, piece(Math.abs(s.b[i]), R.owner(s.b[i])), sel === i ? 4 : 0, t); }
      for (const p of [0, 1]) HAND.forEach((type, k) => {
        const n = s.h[p][type] - A.filter((a) => a.hand === p * 10 + type).length; if (n < 1) return;
        const [x, y] = slot(p, k); if (n > 1) drawPiece(c, x + 3, y - 1, { ...piece(type, p, 34), under: true }); drawPiece(c, x + 1, y + 1, piece(type, p, 34), p === s.turn && sel === -type ? 4 : 0, t);
      });
    },
    ui(c, blink) {
      for (const i of last) corners(c, ...cell(i), CELL, CELL, MARK.last, 8);
      for (const i of targets) { const [x, y] = cell(i); if (s.b[i]) corners(c, x, y, CELL, CELL, MARK.hit, 15); else dot(c, x + 23, y + 23, sh.hover === i ? 7 : 4.5); }
      if (sel !== null) { const [x, y] = sel >= 0 ? cell(sel) : slot(s.turn, HAND.indexOf(-sel)), w = sel >= 0 ? CELL : SLOT; corners(c, x, y, w, w, MARK.gold, 12); }
      if (dangerAt >= 0 && blink) corners(c, ...cell(dangerAt), CELL, CELL, MARK.danger, 18);
    },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; select(null); }, R, get live() { return live; } },
  };
}
