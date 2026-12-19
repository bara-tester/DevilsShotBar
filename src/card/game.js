// 카드장기 화면과 진행
import * as R from './rules.js';
import { think, arrange, hide } from './ai.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, slab, well, corners, dot, drawPiece, waiting, sizeOf } from '../table.js';
import { stamp, strip } from '../draw.js';

// 온라인 기록: 'O앞카드' 순서를 정함, '어디서 어디로 다음카드' 수, 'P.다음카드' 넘김. 다음 카드는 앞면이 될 때만 알린다(묶음이 끝나면 -)
const CELL = 34, STEP = 36;
const ICON = ['mouse', 'monkey', 'giraffe', 'elephant', 'horse'];
const nm = (c) => tr(c.name, c.en[0]), how = (c) => tr(c.how, c.en[1]), side = (p) => (p ? tr('분홍', 'Pink') : tr('초록', 'Green'));
export const meta = { id: 'card', title: 'Pick Your Poison', blurb: () => tr('동물 카드 다섯 장의 순서를 몰래 정하고, 그 순서대로만 움직입니다.', 'Secretly line up five animal cards. You can only move in the order you picked.'), match: true,
  diagrams: () => R.CARDS.map((c, i) => ({ n: 5, on: R.STEPS[i].map(([r, k]) => (r + 2) * 5 + k + 2), text: `${nm(c)}: ${how(c)}` })),
  rules: () => tr(['둘 다 카드 다섯 장의 순서를 몰래 정합니다. 나중에 두는 쪽은 첫 묶음만 네 장입니다.', '맨 앞 카드는 늘 공개됩니다. 차례가 오면 그 카드의 움직임으로 내 잔 하나를 옮깁니다.', '잔을 잡히면 그 술을 마시고, 빈 잔은 판에서 빠집니다.', '기린과 코끼리는 사이에 낀 잔을 지나지 못합니다. 말 카드만 뛰어넘습니다.', '묶음의 마지막 카드를 쓰면 곧바로 다섯 장의 순서를 다시 정합니다.', '상대 왕을 잡거나, 내 왕이 상대 왕의 시작 칸에 들어가면 이깁니다.', '움직일 수 있는 잔이 없으면 그 카드는 넘어갑니다.', '양쪽 합쳐 60수가 되면 잔이 많은 쪽이 이기고, 같으면 비깁니다.'], [
    'Both players secretly set the order of five cards. Whoever goes second uses only four in the first set.', 'Your front card is always face up. On your turn, move one of your glasses the way that card says.', 'When your glass is captured, you drink it, and the empty glass leaves the board.', 'The Giraffe and the Elephant cannot pass through a glass in the way. Only the Horse card jumps over.', 'When you play the last card of a set, you set the order of all five again right away.', 'Win by capturing the enemy king, or by moving your king onto the square where the enemy king started.', 'If no glass can move, the card is skipped.', 'After 60 moves in total, the side with more glasses wins. If equal, it is a draw.']) };

export function create(sh) {
  const [W, H] = sizeOf(sh.wide), bx = (W - 190) / 2, by = (H - 226) / 2, CW = sh.wide ? 40 : 32, CH = sh.wide ? 42 : 40;
  const cell = (i) => [bx + 6 + (i % 5) * STEP, by + 6 + (i / 5 | 0) * STEP];
  const spot = (p, k) => (sh.wide ? (p ? [8 + (k % 3) * 44, by + (k / 3 | 0) * 46] : [344 + (k % 3) * 44, by + 138 + (k / 3 | 0) * 46]) : [9 + k * 36, p ? 2 : H - 42]);
  const piece = (v) => ({ p: R.owner(v), kind: Math.abs(v) === R.KING ? 'king' : 'shot', art: Math.abs(v) === R.KING ? 'crown' : 'imp', size: Math.abs(v) === R.KING ? 31 : 28 });
  const inset = (v) => (Math.abs(v) === R.KING ? 1.5 : 3);
  let s = R.initial(0), sel = null, targets = [], last = [], dangerAt = -1, ticket = null, wait = 0, over = false, live = false, ord = null, foeOrder = null, note = () => '';

  const two = () => sh.cfg.mode === 'two', net = () => sh.cfg.mode === 'net', human = (p) => two() || p === 0, busyOrder = () => R.ordering(s).length > 0;
  const ready = () => live && s.winner < 0 && human(s.turn) && !sh.table.busy() && !busyOrder() && !R.moves(s)[0].pass;
  function select(i) { sel = i; targets = i === null ? [] : R.moves(s).filter((m) => m.from === i).map((m) => m.to); if (i !== null) sh.sfx('pick'); refresh(); }
  function openOrder() {                                          // 사람이 순서를 정할 차례면 연다
    const p = R.ordering(s).find(human); ord = p === undefined ? null : { p, picks: [], open: !two() };
  }
  function commit(m, next) {
    const b4 = s, p = s.turn; s = R.play(b4, m); if (next !== undefined && s.q[p].length) s.q[p][0] = next;
    if (net() && p === 0) sh.net.send((m.pass ? 'P.' : m.from.toString(36) + m.to.toString(36)) + (s.q[0][0] ?? '-')); sel = null; targets = []; ticket = null; wait = 0; note = () => '';
    if (m.pass) { last = []; note = () => tr(`${sh.name(p)}${two() ? '은' : '는'} 움직일 잔이 없어 카드를 넘겼습니다. `, `${sh.name(p)} had no move and skipped a card. `); sh.sfx('skip'); }
    else {
      last = [m.from, m.to]; const v = b4.b[m.from], cap = b4.b[m.to], [x0, y0] = cell(m.from), [x1, y1] = cell(m.to), d = inset(v);
      sh.table.fly({ dur: 20, piece: piece(v), x0: x0 + d, y0: y0 + d, x1: x1 + d, y1: y1 + d, hide: m.to, done: () => sh.sfx(cap ? 'hit' : 'place') });
      if (cap) { const e = inset(cap); sh.table.drink({ piece: piece(cap), x0: x1 + e, y0: y1 + e }); }
    }
    openOrder(); refresh();
  }
  function refresh() {
    const p = s.turn, lost = !two() && s.winner === 1; dangerAt = -1;
    sh.confirm(null);
    if (s.winner >= 0) return sh.status(s.winner === 2 ? tr('무승부', 'Draw') : sh.wins(s.winner), s.winner, { capture: lost ? tr('왕이 잡혔습니다.', 'Your king was captured.') : tr('왕을 잡았습니다.', 'The enemy king was captured.'), home: lost ? tr(sh.name(1) + '의 왕이 내 왕의 시작 칸에 들어왔습니다.', 'The enemy king reached the square where yours started.') : tr('왕이 상대 왕의 시작 칸에 들어갔습니다.', "The king reached the enemy king's starting square."), limit: s.winner === 2 ? tr('60수가 지났고 남은 잔 수가 같습니다.', '60 moves are up with equal glasses left.') : tr('60수가 지나 남은 잔이 많은 쪽이 이겼습니다.', '60 moves are up. The side with more glasses wins.') }[s.reason]);
    if (ord) {
      const n = s.need[ord.p], left = n - ord.picks.length, who = (two() ? sh.of(ord.p) : tr('', 'Your')) + ' ';
      if (!ord.open) { sh.status((who + tr('카드 순서', 'cards')).trim(), ord.p, tr(`${sh.name(1 - ord.p)} 쪽은 화면을 보지 마세요.`, `${sh.name(1 - ord.p)}, look away from the screen.`), tr('서로의 카드 순서는 비밀입니다.', 'Keep your card order secret.')); return sh.confirm(tr('카드 펼치기', 'Show cards'), () => { ord.open = true; refresh(); }); }
      sh.status((who + tr('카드 순서', 'cards')).trim(), ord.p, left ? tr(`쓸 순서대로 카드 ${n}장을 누르세요. ${left}장 남았습니다.`, `Tap ${n} cards in the order you will play them. ${left} left.`) : tr('이 순서로 시작할까요? 카드를 다시 누르면 뺍니다.', 'Go with this order? Tap a card again to remove it.'), n === 4 ? tr('나중에 두는 쪽은 첫 묶음에 한 장을 빼고 네 장만 씁니다.', 'Going second, you leave one card out and use four in the first set.') : tr('맨 앞 카드만 상대에게 보입니다.', 'Your opponent sees only the front card.'));
      return sh.confirm(tr('순서 확정', 'Lock it in'), left ? null : () => { s = R.setOrder(s, ord.p, ord.picks); if (net()) sh.net.send('O' + ord.picks[0]); sh.sfx('deal'); openOrder(); settle(); refresh(); });
    }
    if (busyOrder()) return sh.status(sh.turnText(1), 1, tr('카드 순서를 정하는 중입니다.', 'Setting the card order...'));
    const c = R.CARDS[s.q[p][0]], pass = R.moves(s)[0].pass;
    dangerAt = human(p) ? R.danger(s, p) : -1;
    sh.status(sh.turnText(p), p, note() + (pass ? tr(`${c.name} 카드로 움직일 잔이 없어 넘깁니다.`, `No glass can move with the ${nm(c)} card. Skipping.`) : !human(p) ? tr(`${c.name} 카드로 둘 수를 고르는 중입니다.`, `Thinking with the ${nm(c)} card...`) : sel !== null ? tr('노란 점이나 노란 테두리 칸으로 옮깁니다.', 'Move to a yellow dot or a yellow frame.') : dangerAt >= 0 ? tr(`장군! 상대의 ${R.CARDS[s.q[1 - p][0]].name} 카드가 깜빡이는 칸을 노립니다.`, `Check! The enemy ${nm(R.CARDS[s.q[1 - p][0]])} card threatens the blinking square.`) : tr(`${c.name} 카드로 움직일 잔을 고르세요.`, `Choose a glass to move with the ${nm(c)} card.`)), `${nm(c)}${tr(' 카드', '')}: ${how(c)}`);
  }
  function settle() { if (foeOrder && s.need[1] && !s.need[0]) { s = R.setOrder(s, 1, foeOrder); foeOrder = null; ticket = null; wait = 0; } }   // 첫 묶음은 둘 다 정한 뒤 함께 공개
  /** 자리 k에 보일 카드: { c: 번호 | -1(뒷면) | null(빈자리), state } */
  function shown(p, k) {
    if (ord && ord.p === p) return ord.open ? { c: k, state: ord.picks.includes(k) ? 'pick' : 'free' } : { c: -1, state: 'next' };
    if (s.need[p] || !live) return k < (s.need[p] || 5) ? { c: -1, state: 'next' } : { c: null };
    const u = s.used[p].length, seq = [...s.used[p], ...s.q[p]]; if (k >= seq.length) return { c: null };
    if (k < u) return { c: seq[k], state: 'used' };
    if (k === u) return s.ply === 0 && busyOrder() && two() ? { c: -1, state: 'next' } : { c: seq[k], state: 'cur' };
    return { c: !two() && p === 0 ? seq[k] : -1, state: 'next' };
  }
  function drawCard(c, x, y, p, { c: n, state }) {
    if (n === null) return;
    const d = DRINK[p], used = state === 'used', face = used ? '#6d5566' : C.white, ink = C.ink; c.save(); if (state === 'cur') y -= 2;
    c.beginPath(); c.roundRect(x + 1, y + 2.5, CW, CH, 4); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(); c.beginPath(); c.roundRect(x + 0.5, y + 0.5, CW - 1, CH - 1, 4); c.fillStyle = n < 0 ? d.dark : face; c.fill(); c.strokeStyle = ink; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = used ? d.dark : d.main; c.lineWidth = 1.5; c.stroke();
    if (n < 0) { c.beginPath(); c.roundRect(x + 4, y + 4, CW - 8, CH - 8, 2.5); c.strokeStyle = d.main; c.lineWidth = 0.9; c.stroke(); for (const u of [-1, 1]) { c.beginPath(); c.moveTo(x + CW / 2, y + CH / 2 + u * 15); c.lineTo(x + CW / 2 - 3, y + CH / 2 + u * 12); c.lineTo(x + CW / 2 + 3, y + CH / 2 + u * 12); c.fillStyle = d.light; c.fill(); } stamp(c, 'imp', x + CW / 2, y + CH / 2, 20); c.restore(); return; }
    if (used) c.globalAlpha = 0.45;
    if (!used) strip(c, x + 3, y + 3, CW - 6, 16, d.deep, n + 3);
    stamp(c, ICON[n], x + CW / 2, y + 11.5, 20.5);
    const dx = x + CW / 2 - 9, dy = y + CH - 20.5;                // 갈 수 있는 칸 5×5
    for (let i = 0; i < 25; i++) { const on = R.STEPS[n].some(([q, w]) => (q + 2) * 5 + w + 2 === i); c.fillStyle = i === 12 ? ink : on ? d.dark : 'rgba(146,97,131,.28)'; c.beginPath(); c.roundRect(dx + (i % 5) * 3.7, dy + (i / 5 | 0) * 3.7, 3, 3, i === 12 ? 1.5 : 0.7); c.fill(); }
    c.restore();
  }
  return {
    ...meta, spots: [...Array.from({ length: 30 }, (_, i) => ({ key: i, at: [...cell(i), CELL, CELL], cols: 5 })), ...[0, 1].flatMap((p) => [0, 1, 2, 3, 4].map((k) => ({ key: `c${p}${k}`, at: [...spot(p, k), CW, CH] })))],
    waits: () => ready(),                                         // 사람이 둘 차례인가
    ahead: (q = 1) => s.winner === q || s.winner < 0 && s.b.reduce((v, x) => v + (x ? (R.owner(x) === q ? 1 : -1) : 0), 0) > 0,
    who: (p) => sh.of(p) + tr(' 카드', ' cards'), refresh,
    start() { s = R.initial(sh.cfg.first); sel = null; targets = []; last = []; ticket = null; wait = 0; over = false; live = true; foeOrder = null; note = () => ''; openOrder(); refresh(); },
    stop() { live = false; s = R.initial(0); ord = null; last = []; sel = null; targets = []; dangerAt = -1; sh.confirm(null); },
    tap(key) {
      if (typeof key === 'string') {
        const p = +key[1], k = +key[2]; if (!ord || !ord.open || ord.p !== p) return;
        const at = ord.picks.indexOf(k); if (at >= 0) ord.picks.splice(at, 1); else if (ord.picks.length < s.need[p]) ord.picks.push(k); else return;
        sh.sfx(at >= 0 ? 'uncard' : 'card'); return refresh();
      }
      if (!ready()) return;
      if (sel !== null && targets.includes(key)) return commit({ from: sel, to: key });
      const v = s.b[key]; select(v && R.owner(v) === s.turn && sel !== key ? key : null);
    },
    describe(key) {
      if (typeof key === 'string') { const p = +key[1], k = +key[2], v = shown(p, k), mine = !!ord && ord.open && ord.p === p, at = mine ? ord.picks.indexOf(k) : -1;
        return { on: mine, off: !mine, badge: at >= 0 ? at + 1 : '', label: `${side(p)} ${tr('카드', 'card')} ${k + 1}: ${v.c === null ? tr('없음', 'none') : v.c < 0 ? tr('뒷면', 'face down') : nm(R.CARDS[v.c]) + ', ' + how(R.CARDS[v.c])}${{ used: tr(', 사용함', ', used'), cur: tr(', 지금 쓸 카드', ', current card') }[v.state] || ''}${at >= 0 ? tr(`, ${at + 1}번째로 고름`, `, picked number ${at + 1}`) : ''}` }; }
      const v = s.b[key], own = !!v && R.owner(v) === s.turn;
      return { on: live && s.winner < 0 && !busyOrder() && human(s.turn) && (targets.includes(key) || own), label: tr(`${(key / 5 | 0) + 1}행 ${key % 5 + 1}열, `, `Row ${(key / 5 | 0) + 1}, column ${key % 5 + 1}, `) + (v ? side(R.owner(v)) + ' ' + (Math.abs(v) === 2 ? tr('왕 잔', 'king glass') : tr('작은 잔', 'small glass')) : tr('빈칸', 'empty')) + (targets.includes(key) ? tr(', 갈 수 있음', ', can move here') : '') };
    },
    tick() {
      if (!live || sh.table.busy()) return;
      if (s.winner >= 0) { if (!over && ++wait > 40) { over = true; sh.finish(s.winner, s.ply); } return; }
      if (net() && s.need[1] && !foeOrder) {                      // 상대의 순서는 앞 카드만 온다. 나머지는 모르는 카드(음수)로 둔다
        const tok = sh.net.next(); if (tok === undefined) return; const f = +tok[1]; if (tok[0] !== 'O' || !R.CARDS[f]) return sh.net.drop();
        foeOrder = Array.from({ length: s.need[1] }, (_, i) => (i ? -i : f)); if (!s.need[0]) { settle(); sh.sfx('deal'); refresh(); } return;
      }
      if (!two() && s.need[1] && !foeOrder) {
        wait++; const h = hide(s, 1); ticket ??= sh.ask('card', 'arrange', [h, 1, sh.cfg.level], () => arrange(h, 1, sh.cfg.level));
        const o = ticket(); if (o && wait > 30) { foeOrder = o; ticket = null; wait = 0; if (!s.need[0]) { settle(); sh.sfx('deal'); refresh(); } }
        return;
      }
      if (busyOrder()) return;
      if (net() && s.turn === 1) {
        const tok = sh.net.next(); if (tok === undefined) return; const pass = tok[0] === 'P', m = pass ? { pass } : { from: 29 - parseInt(tok[0], 36), to: 29 - parseInt(tok[1], 36) }, last = s.q[1].length === 1, next = tok[2] === '-' ? undefined : +tok[2];
        if (!R.moves(s).some((x) => (pass ? x.pass : x.from === m.from && x.to === m.to)) || last !== (next === undefined) || !last && (!R.CARDS[next] || s.used[1].includes(next) || s.q[1][0] === next)) return sh.net.drop(); return commit(m, next);
      }
      wait++;
      if (R.moves(s)[0].pass) { if (wait > 80) commit({ pass: true }); return; }
      if (human(s.turn)) return;
      const h = hide(s, 1); ticket ??= sh.ask('card', 'think', [h, sh.cfg.level], () => think(h, sh.cfg.level));
      const m = ticket(); if (m && wait > 45) commit(m);
    },
    paint(c) {
      bar(c, W, H); slab(c, bx, by, 190, 226);
      for (let i = 0; i < 30; i++) { const home = i === R.HOME[0] ? DRINK[0] : i === R.HOME[1] ? DRINK[1] : null; well(c, ...cell(i), CELL, CELL, home ? home.dark : i % 2 ? C.plum2 : C.plum, home ? home.main : '#5a4252'); }
      if (sh.wide) for (const p of [0, 1]) for (let k = 0; k < 5; k++) { const [x, y] = spot(p, k); well(c, x - 1, y - 1, CW + 2, CH + 2, DRINK[p].deep, DRINK[p].dark); }
    },
    render(c, t) {
      const A = sh.table.anims; for (const a of A) if (waiting(a)) drawPiece(c, a.x0, a.y0, a.piece, 0, t);
      for (let i = 0; i < 30; i++) if (s.b[i] && !A.some((a) => a.hide === i)) { const [x, y] = cell(i), d = inset(s.b[i]); drawPiece(c, x + d, y + d, piece(s.b[i]), sel === i ? 4 : 0, t); }
      for (const p of [0, 1]) for (let k = 0; k < 5; k++) drawCard(c, ...spot(p, k), p, shown(p, k));
    },
    ui(c, blink) {
      for (const i of last) corners(c, ...cell(i), CELL, CELL, MARK.last, 7);
      for (const i of targets) { const [x, y] = cell(i); if (s.b[i]) corners(c, x, y, CELL, CELL, MARK.hit, 12); else dot(c, x + 17, y + 17, sh.hover === i ? 6 : 4); }
      if (sel !== null) corners(c, ...cell(sel), CELL, CELL, MARK.gold, 10);
      if (dangerAt >= 0 && blink) corners(c, ...cell(dangerAt), CELL, CELL, MARK.danger, 14);
      for (const p of [0, 1]) for (let k = 0; k < 5; k++) { const v = shown(p, k), [x, y] = spot(p, k); if (v.state === 'pick') corners(c, x, y, CW, CH, MARK.gold, 10); else if (v.state === 'cur' && live && s.winner < 0 && p === s.turn) corners(c, x - 1, y - 3, CW + 2, CH + 2, MARK.gold, 12); }
    },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; openOrder(); select(null); }, R, get ord() { return ord; }, get live() { return live; } },
  };
}
