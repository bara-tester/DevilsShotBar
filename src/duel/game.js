// 흑과 백 화면과 진행. 라운드마다 양쪽 잔이 하나씩 서 있고, 진 쪽이 그 라운드의 잔을 비운다
import * as R from './rules.js';
import { think, view } from './ai.js';
import { C, DRINK, MARK, bar, slab, corners, waiting, sizeOf, glow, scoreboard, beat, DRUM } from '../table.js';
import { glass, REST } from '../draw.js';
import { tr } from '../lang.js';

const hue = (n) => (R.color(n) ? tr('백', 'white') : tr('흑', 'black'));
export const meta = { id: 'duel', title: 'Black & Whiteout', blurb: () => tr('숫자 타일 아홉 장으로 겨룹니다. 보이는 것은 색뿐이고, 진 쪽이 잔을 비웁니다.', 'A duel with nine number tiles. You only see the color, and the loser of each round drinks.'), match: true, unit: () => tr('라운드', 'rounds'), diagrams: () => [],
  rules: () => tr(['짝수 타일은 흑, 홀수 타일은 백입니다. 둘 다 1부터 9까지 한 장씩 받습니다.', '선이 타일 한 장을 뒤집어 냅니다. 상대는 색만 보고 한 장을 냅니다.', '숫자가 큰 쪽이 이깁니다. 단, 1은 9를 이깁니다.', '진 쪽이 그 라운드의 잔을 비웁니다. 숫자는 게임이 끝날 때까지 공개하지 않습니다.', '이긴 쪽이 다음 라운드의 선이 됩니다. 비기면 아무도 마시지 않고 선이 그대로입니다.', '한 번 낸 타일은 다시 쓸 수 없습니다. 아홉 라운드 중 더 많이 이기면 승리하고, 뒤집을 수 없게 되면 바로 끝납니다.', '아홉 라운드가 동점으로 끝나면 타일과 잔을 새로 받아 연장전을 합니다.'], [
    'Even tiles are black and odd tiles are white. Each side gets one of each from 1 to 9.', 'The leader plays a tile face down. The other player sees only its color, then plays a tile.', 'The higher number wins. One exception: 1 beats 9.', 'The loser drinks the glass for that round. Numbers stay hidden until the game ends.', 'The winner leads the next round. On a tie, nobody drinks and the leader stays the same.', 'Each tile can be used only once. Win the most of nine rounds. The game ends early once the result cannot change.', 'If nine rounds end in a tie, both sides get new tiles and glasses for overtime.']) };

// 온라인 기록: 선은 색만 보낸다('b' 흑, 'w' 백). 상대가 낸 숫자를 받은 뒤에야 '=숫자'로 밝힌다. 모르는 타일은 100(흑), 101(백)
export function create(sh) {
  const [W, H] = sizeOf(sh.wide), w = sh.wide;
  const L = w ? { x: 12, y: 50, w: 314, h: 170, x0: 16, step: 34, tw: 28, th: 34, k: 1.1, g: [213, 90], t: [139, 97], foe: 9, fw: 26, fh: 32 } : { x: 2, y: 30, w: 190, h: 128, x0: 4.3, step: 20.6, tw: 18, th: 30, k: 0.64, g: [152, 57], t: [96, 62], foe: 4, fw: 17, fh: 21 };
  const col = (i) => L.x0 + i * L.step + L.step / 2, spot = (k) => (w ? [L.x0 + k * L.step + 2, 227, 30, 37] : k < 5 ? [6 + k * 37, 193, 34, 54] : [24.5 + (k - 5) * 37, 252, 34, 54]);
  let s = R.initial(), sel = null, ticket = null, wait = 0, over = false, live = false, open = false, judging = null, tied = 0, ans = null;
  const two = () => sh.cfg.mode === 'two', net = () => sh.cfg.mode === 'net', me = () => (two() ? s.turn : 0), ready = () => live && s.winner < 0 && !s.tie && judging === null && ans === null && !sh.table.busy() && (!two() ? s.turn === 0 : open);

  /** 이 판정에 승부가 걸렸는가: 앞선 쪽이 이미 4점. 점수에는 판정할 라운드가 먼저 더해져 있어 뺀다 */
  const tense = () => { const r = judging !== null && s.log[judging]; return !!r && Math.max(...s.pts.map((n, p) => n - (r.w === p ? 1 : 0))) >= 4; };
  const without = (p, n) => s.hand.map((h, q) => (q === p ? h.filter((x) => x !== n) : h));
  function commit(n) {
    const p = s.turn, i = s.log.length, from = p === me() ? spot(4) : [col(4) - 14, L.foe], on = s.on;
    if (net() && p === 0) sh.net.send(on === null ? 'bw'[R.color(n)] : String(n));
    if (on >= 100) { ans = n; s = { ...s, hand: without(0, n) }; }      // 상대 숫자를 아직 모른다. 밝힐 때까지 기다린다
    else { s = R.play(s, n); if (n >= 100) s = { ...s, hand: without(1, s.hand[1].find((x) => R.color(x) === R.color(n))) }; if (net() && p && on !== null) sh.net.send('=' + on); }
    sel = null; ticket = null; wait = 0; open = false;
    sh.table.fly({ dur: 18, x0: from[0], y0: from[1], x1: col(i) - L.tw / 2, y1: L.t[p], slot: i * 2 + p, draw: (c, x, y, lift) => tile(c, x, y - lift, L.tw, L.th, n, p, false), done: () => sh.sfx('place') });
    if (s.on === null) judging = i; refresh();
  }
  /** 상대의 기록 하나를 읽는다 */
  function hear() {
    const tok = sh.net.next(); if (tok === undefined) return; const left = R.tiles().filter((x) => !s.log.some((r) => r.t[1] === x));
    if (ans !== null) { const n = +tok[1]; if (tok[0] !== '=' || !left.includes(n) || R.color(n) !== R.color(s.on)) return sh.net.drop();
      s = R.play({ ...s, on: n, hand: [s.hand[0], left.filter((x) => x !== n)] }, ans); ans = null; judging = s.log.length - 1; wait = tense() ? 0 : 20; refresh(); return; }
    if (s.on === null) { const c = 'bw'.indexOf(tok); return c < 0 || !left.some((x) => R.color(x) === c) ? sh.net.drop() : commit(100 + c); }
    return left.includes(+tok) && tok.length === 1 ? commit(+tok) : sh.net.drop();
  }
  function settle() {                                             // 두 장이 놓이고 잠시 뒤: 진 쪽이 마신다
    const i = judging, r = s.log[i]; judging = null; wait = 0; tied = 0;
    if (r.w === 2) { sh.sfx('draw'); refresh(); return; }
    const p = 1 - r.w, size = 40 * L.k / REST.k; sh.sfx('hit');
    sh.table.drink({ piece: { p, kind: 'shot', art: 'imp', size }, x0: col(i) - size / 2, y0: L.g[p] - size * REST.y / 40, back: true, label: `${sh.name(r.w)} +1`, slot2: i * 2 + p }); refresh();
  }
  function refresh() {
    const p = s.turn, n = s.log.length, sc = `${sh.name(0)} ${s.pts[0]} : ${s.pts[1]} ${sh.name(1)}`; sh.confirm(null);
    if (judging !== null || ans !== null) return tense() ? sh.status(tr('매치포인트', 'Match point'), 'x', tr('이 판정에 승부가 걸렸습니다.', 'This one could decide it.'), '') : sh.status(tr('판정', 'Showdown'), 'x', tr('어느 쪽 숫자가 더 클까요?', 'Whose number is higher?'), '');
    if (s.winner >= 0) return sh.status(sh.wins(s.winner), s.winner, `${sc}.`, tr('낸 숫자를 모두 공개했습니다.', 'All numbers are now revealed.'));
    if (s.tie) return sh.status(tr('연장전', 'Overtime'), 'x', tr(`${sc}. 타일과 잔을 새로 받습니다.`, `${sc}. New tiles and glasses for both.`), '');
    const last = s.on === null && n ? s.log[n - 1].w : -1, head = last === 2 ? tr('비겼습니다. ', 'A tie. ') : last >= 0 ? `${sh.wins(last)}. ` : '', seen = s.on === null ? '' : hue(s.on), title = tr(`${n + 1}라운드`, `Round ${n + 1}`);
    const help = tr('짝수는 흑, 홀수는 백. 1은 9를 이깁니다.', 'Even is black, odd is white. 1 beats 9.');
    if (two() && !open) { sh.status(title, p, head + tr(`${sh.name(p)} 차례. ${sh.name(1 - p)} 쪽은 화면을 보지 마세요.`, `${sh.turnText(p)}. ${sh.name(1 - p)}, look away.`), help); return sh.confirm(tr('타일 보기', 'Show tiles'), () => { open = true; sh.sfx('deal'); refresh(); }); }
    if (!two() && p) return sh.status(title, 1, head + (seen ? tr(sh.name(1) + '가 타일을 고르는 중입니다.', sh.name(1) + ' is choosing a tile.') : tr(sh.name(1) + '가 선입니다.', sh.name(1) + ' leads.')), help);
    sh.status(title, p, head + (seen ? tr(`상대가 ${seen}을 냈습니다. 맞설 타일을 고르세요.`, `They played ${seen}. Choose a tile to answer.`) : tr('선입니다. 낼 타일을 고르세요.', 'You lead. Choose a tile.')), help); sh.confirm(tr('내기', 'Play tile'), sel === null ? null : () => { if (ready()) commit(sel); });
  }
  /** 타일 한 장. 앞면은 숫자, 뒷면은 색과 무늬만 */
  function tile(c, x, y, tw, th, n, p, face, { dim, up = 0 } = {}) {
    const white = R.color(n), ink = white ? C.ink : C.white; c.save(); if (dim) c.globalAlpha = 0.35; y -= up;
    c.beginPath(); c.roundRect(x + 1, y + 2 + up, tw, th, 3.5); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(); c.beginPath(); c.roundRect(x + 0.6, y + 0.6, tw - 1.2, th - 1.2, 3.5); c.fillStyle = white ? C.white : '#17101a'; c.fill();
    c.strokeStyle = C.ink; c.lineWidth = 2.8; c.stroke(); c.strokeStyle = DRINK[p].main; c.lineWidth = 1.4; c.stroke();
    if (face) { c.fillStyle = ink; c.font = `${Math.min(tw * 0.9, th * 0.62)}px "Black Han Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + tw / 2, y + th / 2 + th * 0.03); if (n === 6 || n === 9) c.fillRect(x + tw / 2 - tw * 0.2, y + th * 0.82, tw * 0.4, 1.4); }
    else { const u = Math.min(tw, th) * 0.26; c.beginPath(); c.moveTo(x + tw / 2, y + th / 2 - u); c.lineTo(x + tw / 2 + u * 0.8, y + th / 2); c.lineTo(x + tw / 2, y + th / 2 + u); c.lineTo(x + tw / 2 - u * 0.8, y + th / 2); c.closePath(); c.strokeStyle = white ? C.lilac : C.mauve; c.lineWidth = 1.4; c.stroke(); }
    c.restore();
  }
  /** 뒤집힌 손: 남은 장수와 색만 보인다. 자리로 숫자를 짐작하지 못하게 흑, 백 순서로 붙인다 */
  const backs = (p) => s.hand[p].map(R.color).sort();
  const faceUp = () => (two() ? open : true);
  return {
    ...meta, spots: Array.from({ length: 9 }, (_, k) => ({ key: k, at: spot(k) })), who: () => '', refresh,
    waits: () => ready(),                                         // 사람이 둘 차례인가
    ahead: (q = 1) => (judging !== null ? undefined : s.winner === q || s.winner < 0 && s.pts[q] > s.pts[1 - q]),   // 판정 전에는 표정으로 결과를 흘리지 않는다
   
    start() { s = R.initial(sh.cfg.first); sel = null; ticket = null; wait = 0; over = false; live = true; open = false; judging = null; tied = 0; ans = null; refresh(); },
    stop() { live = false; s = R.initial(); sel = null; judging = null; ans = null; open = false; sh.confirm(null); },
    tap(k) { const n = k + 1; if (!ready() || !s.hand[s.turn].includes(n)) return; if (sel === n) return commit(n); sel = n; sh.sfx('card'); refresh(); },
    describe(k) { const n = k + 1, show = live && faceUp(), has = s.hand[me()].includes(n), on = show && has && s.winner < 0 && !s.tie && judging === null && ans === null && (two() || s.turn === 0); return { on, off: !show || !has, label: show ? `${hue(n)} ${n}${has ? '' : tr(', 이미 냄', ', already played')}${sel === n ? tr(', 고름', ', selected') : ''}` : tr('뒤집힌 타일', 'Face-down tile') }; },
    tick() {
      if (!live || sh.table.busy()) return;
      if (judging !== null) { if (tense()) { if (!wait) sh.hush(3200); if (wait % 6 === 0 && wait < DRUM) sh.sfx('drum', wait / DRUM); if (++wait > DRUM) settle(); } else if (++wait > 42) settle(); return; }
      if (s.winner >= 0) { if (!over && ++wait > 70) { over = true; sh.finish(s.winner, s.rounds); } return; }
      if (s.tie) { if (++wait > 110) { s = R.extend(s); wait = 0; sh.sfx('full'); refresh(); } return; }
      if (net()) { if (ans !== null || s.turn === 1) hear(); return; }
      if (two() || s.turn === 0) return;
      wait++; const v = view(s, 1); ticket ??= sh.ask('duel', 'think', [v, sh.cfg.level], () => think(v, sh.cfg.level)); const n = ticket(); if (n !== undefined && wait > 50) commit(n);
    },
    paint(c) {
      bar(c, W, H); slab(c, L.x, L.y, L.w, L.h);
      for (let i = 0; i < 9; i++) for (const p of [0, 1]) { const x = col(i) - L.step / 2 + 1, h = L.h / 2 - 5; c.beginPath(); c.roundRect(x, p ? L.y + 4 : L.y + L.h / 2 + 1, L.step - 2, h, 4); c.fillStyle = i % 2 ? C.plum : C.plum2; c.fill(); c.beginPath(); c.roundRect(col(i) - L.tw / 2, L.t[p], L.tw, L.th, 3.5); c.fillStyle = DRINK[p].deep; c.fill(); c.strokeStyle = DRINK[p].dark; c.lineWidth = 0.9; c.stroke(); }
    },
    render(c, t) {
      const A = sh.table.anims, i0 = s.log.length;
      if (live) { const r = judging !== null && s.log[judging], duo = sh.cfg.mode !== 'ai'; scoreboard(c, ...(w ? [402, duo ? 122 : 144, duo ? 30 : 38] : [W / 2, 175, 28]), s.pts.map((n, p) => n - (r && r.w === p ? 1 : 0))); }   // 판정 중인 라운드는 아직 더하지 않는다
      if (live && judging === null && s.winner < 0 && !s.tie) { c.beginPath(); c.roundRect(col(i0) - L.step / 2 + 1, L.y + 4, L.step - 2, L.h - 8, 4); c.fillStyle = 'rgba(255,240,154,.13)'; c.fill(); c.strokeStyle = MARK.gold; c.lineWidth = 1.2; c.stroke(); }
      const floor = (i, p, k) => glow(c, col(i) - L.step / 2 + 1, p ? L.y + 4 : L.y + L.h / 2 + 1, L.step - 2, L.h / 2 - 5, L.g[p], p, k); s.log.forEach((r, i) => { if (r.w < 2 && judging !== i) floor(i, r.w); }); if (tense() && !A.length) floor(judging, beat(wait));
      for (let i = 0; i < 9; i++) for (const p of [0, 1]) {
        const r = s.log[i], a = A.find((q) => q.slot2 === i * 2 + p), lost = r && r.w === 1 - p && judging !== i; if (a && !waiting(a)) continue;
        glass(c, col(i), L.g[p], 'shot', 'imp', p, { k: L.k, t: t + i, level: lost && !a ? 0 : 0.86 });
      }
      const put = (i, p, n) => { if (A.some((a) => a.slot === i * 2 + p)) return; const mine = !two() && p === 0, r = s.log[i]; tile(c, col(i) - L.tw / 2, L.t[p], L.tw, L.th, n, p, mine || s.winner >= 0 && judging === null && !A.length, { dim: false }); if (r && r.w === 2 && judging !== i) { c.fillStyle = C.cream; c.fillRect(col(i) - 4, L.y + L.h / 2 - 2.6, 8, 1.6); c.fillRect(col(i) - 4, L.y + L.h / 2 + 1, 8, 1.6); } };
      s.log.forEach((r, i) => { for (const p of [0, 1]) put(i, p, r.t[p]); }); if (s.on !== null) put(i0, 1 - s.turn, s.on); if (ans !== null) put(i0, 0, ans);
      const q = me(), foe = backs(1 - q), fx = W === 480 ? L.x + L.w / 2 : W / 2; foe.forEach((k, i) => tile(c, fx + (i - foe.length / 2) * (L.fw + 2.5) + 1.2, L.foe, L.fw, L.fh, k, 1 - q, false));
      if (faceUp()) for (let k = 0; k < 9; k++) { const n = k + 1, [x, y, a, b] = spot(k), has = s.hand[q].includes(n); if (has) tile(c, x, y, a, b, n, q, true, { up: sel === n ? 4 : 0 }); else { c.beginPath(); c.roundRect(x + 1, y + 1, a - 2, b - 2, 3.5); c.strokeStyle = C.plum2; c.lineWidth = 1; c.stroke(); } }
      else backs(q).forEach((k, i) => tile(c, ...spot(i), k, q, false));
    },
    ui(c) { if (sel !== null) { const [x, y, a, b] = spot(sel - 1); corners(c, x - 1, y - 5, a + 2, b + 2, MARK.gold, 9); } },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; judging = null; sel = null; refresh(); }, R, get live() { return live; }, get open() { return open; }, get judging() { return judging; }, get sel() { return sel; } },
  };
}
