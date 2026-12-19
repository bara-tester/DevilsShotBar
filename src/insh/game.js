// Flip Your Lid 화면과 진행. 잔을 옮기면 지나간 병뚜껑이 뒤집힌다. 내 뚜껑 다섯이 이어지면 잔 하나를 상대에게 먹인다
import * as R from './rules.js';
import { think, estimate } from './ai.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, dot, sizeOf } from '../table.js';
import { glass } from '../draw.js';

export const meta = { id: 'insh', title: 'Flip Your Lid', blurb: () => tr('잔을 옮기면 지나간 병뚜껑이 모두 뒤집힙니다. 내 색 뚜껑 다섯 개를 이으면 잔 하나를 상대에게 먹입니다. 세 잔을 먼저 먹이면 이깁니다.', 'Move a glass and every cap it passes flips over. Line up five caps of your colour to make the other drink. First to serve three glasses wins.'), match: false, diagrams: () => [],
  rules: () => tr(['먼저 각자 잔 다섯 개를 빈 점에 번갈아 놓습니다.', '내 차례에는 옮길 잔을 고릅니다. 그 자리에 내 색 병뚜껑이 놓이고, 잔은 곧은 선을 따라 움직입니다.', '빈 점은 몇 개든 지나갑니다. 병뚜껑을 만나면 이어진 만큼 넘어, 바로 뒤의 빈 점에 섭니다.', '넘은 병뚜껑은 누구 것이든 뒤집혀 색이 바뀝니다. 다른 잔은 넘을 수 없습니다.', '내 색 다섯 개가 곧게 이어지면 그 뚜껑을 걷고, 내 잔 하나를 골라 상대에게 먹입니다.', '상대가 둔 수로 내 줄이 만들어져도 내가 걷습니다.', `세 잔을 먼저 먹이면 이깁니다. 병뚜껑 ${R.CAPS}개를 다 쓰면 더 많이 먹인 쪽이 이기고, 같으면 무승부입니다.`, '에타노르와는 어려움으로만 둡니다. 이기면 금 뱃지와 점수를 받습니다.'], [
    'First, take turns placing five glasses each on empty points.', 'On your turn, pick a glass. A cap of your colour goes down where it stood, and the glass moves along a straight line.', 'It can pass any number of empty points. When it meets caps, it jumps the whole run and lands on the empty point right behind.', 'Every cap it jumps flips to the other colour, whoever it belongs to. Glasses cannot be jumped.', 'Five of your caps in a straight line: clear them, then pick one of your glasses for the other side to drink.', 'If their move completes your line, you still get it.', `First to serve three glasses wins. If all ${R.CAPS} caps run out, whoever served more wins. Equal is a draw.`, "Against Eth'anor this game is played on Hard only. A win earns the gold badge and points."]) };
const two = (n) => n.toString(36).padStart(2, '0'), num = (t, i) => R.FLIP[parseInt(t.slice(i, i + 2), 36)];
/** 온라인 기록: p 놓기, g 옮기기(처음, 끝), r 줄(양 끝), x 먹일 잔. 점은 36진수 두 자리. 상대 화면은 위아래가 뒤집혀 있다 */
const enc = (m) => (m.pass ? 'pass' : m.row ? 'r' + two(m.row[0]) + two(m.row[4]) : m.ring !== undefined ? 'x' + two(m.ring) : m.from === undefined ? 'p' + two(m.to) : 'g' + two(m.from) + two(m.to));
const dec = (s, t) => { const l = R.moves(s), a = num(t, 1), b = num(t, 3); if (t === 'pass') return l.find((m) => m.pass); if (!/^([px][0-9a-z]{2}|[gr][0-9a-z]{4})$/.test(t)) return;
  return l.find((m) => (t[0] === 'p' ? m.from === undefined && m.to === a && !m.row : t[0] === 'x' ? m.ring === a : t[0] === 'g' ? m.from === a && m.to === b : !!m.row && m.row.includes(a) && m.row.includes(b) && a !== b && [m.row[0], m.row[4]].includes(a) && [m.row[0], m.row[4]].includes(b))); };
export const wire = { enc, dec };

export function create(sh) {
  const [W, H] = sizeOf(sh.wide), G = sh.wide ? 26.2 : 20.8, cx = sh.wide ? 190 : W / 2, cy = sh.wide ? H / 2 + 1 : 140, K = G / 26, XY = R.POINTS.map(([q, r]) => [cx + q * G * 0.866, cy + (r + q / 2) * G]);
  let s = R.initial(0), sel = null, go = [], pick = null, last = null, ticket = null, wait = 0, over = false, live = false, served = [0, 0], guess = null;   // pick: 걷을 줄
  const human = () => sh.cfg.mode === 'two' || s.turn === 0, ready = () => live && s.winner < 0 && human() && !sh.table.busy(), who = (i) => (s.ring[0].includes(i) ? 0 : s.ring[1].includes(i) ? 1 : -1);
  function cap(c, x, y, p, k = 1, squash = 1) {                    // 병뚜껑. 색과 무늬를 함께 다르게 한다: 초록은 동그라미, 분홍은 마름모
    const d = DRINK[p]; c.save(); c.translate(x, y); c.scale(K * k, K * k * Math.max(0.08, squash)); c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, r = 7.9 + Math.cos(a * 12) * 0.8; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = d.main; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke();
    c.beginPath(); if (p) { c.moveTo(0, -4.4); c.lineTo(4.4, 0); c.lineTo(0, 4.4); c.lineTo(-4.4, 0); c.closePath(); } else c.arc(0, 0, 3.8, 0, 7); c.fillStyle = d.dark; c.fill(); c.beginPath(); c.arc(0, 0, 6, Math.PI * 1.05, Math.PI * 1.5); c.strokeStyle = d.light; c.lineWidth = 1.2; c.stroke(); c.restore();
  }
  function token(c, x, y, p, lift = 0) {                           // 잔과 받침
    const d = DRINK[p]; c.save(); c.translate(x, y); c.scale(K, K); c.beginPath(); c.arc(0, 0, 11.2, 0, 7); c.fillStyle = d.deep; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = d.main; c.lineWidth = 2; if (p) c.setLineDash([4.2, 2.2]); c.stroke(); c.setLineDash([]); glass(c, 0, 8.6 - lift, 'shot', null, p, { k: 0.56 }); c.restore();
  }
  const fly = (p, a, b, hide, flips = []) => { const [x0, y0] = a, [x1, y1] = b; sh.table.fly({ dur: 14 + flips.length * 4, x0, y0, x1, y1, hide, flips, draw: (c, x, y, lift) => token(c, x, y, p, lift), done: () => sh.sfx('place') }); };
  function commit(m) {
    const p = s.turn, was = s; if (sh.cfg.mode === 'net' && p === 0) sh.net.send(enc(m)); s = R.play(s, m); sel = null; go = []; pick = null; ticket = null; wait = 0; guess = null;
    if (m.ring !== undefined) { const [x, y] = XY[m.ring], z = 24 * K; served = [...s.out]; sh.table.drink({ piece: { p: 1 - p, kind: 'shot', art: 'imp', size: z }, tone: p, x0: x - z / 2, y0: y - z / 2, label: tr(`${s.out[p]}잔째!`, `Glass ${s.out[p]}!`) }); }
    else if (m.row) { sh.sfx('full'); last = null; }
    else if (m.to !== undefined && m.from === undefined) { const [x, y] = XY[m.to]; last = { to: m.to }; fly(p, [x, p ? -20 : H + 20], [x, y], m.to); }
    else if (m.to !== undefined) { const f = R.between(m.from, m.to).filter((i) => was.cap[i]); last = { from: m.from, to: m.to }; if (f.length) sh.sfx('card'); fly(p, XY[m.from], XY[m.to], m.to, f); }
    refresh();
  }
  const tally = () => tr(`먹인 잔 ${sh.name(0)} ${s.out[0]}, ${sh.name(1)} ${s.out[1]} / 남은 뚜껑 ${s.pool}`, `Served: ${sh.name(0)} ${s.out[0]}, ${sh.name(1)} ${s.out[1]} / Caps left: ${s.pool}`);
  function refresh() {
    const p = s.turn, on = live && s.winner < 0 && human(); sh.confirm(null);
    if (s.winner >= 0) return sh.status(s.winner === 2 ? tr('무승부', 'Draw') : sh.wins(s.winner), s.winner === 2 ? 'x' : s.winner, tr(`먹인 잔 ${sh.name(0)} ${s.out[0]}, ${sh.name(1)} ${s.out[1]}.`, `Glasses served: ${sh.name(0)} ${s.out[0]}, ${sh.name(1)} ${s.out[1]}.`) + (s.why === 'caps' ? tr(' 병뚜껑을 다 썼습니다.', ' The caps ran out.') : ''));
    if (on && s.phase === 'row' && pick) sh.confirm(tr('이 줄 걷기', 'Clear this line'), () => { if (pick && ready()) commit({ row: pick }); });
    if (on && s.phase === 'go' && R.moves(s)[0].pass) sh.confirm(tr('넘기기', 'Pass'), () => commit({ pass: 1 }));
    sh.status(sh.turnText(p), p, !human() ? (s.phase === 'put' ? tr('잔을 놓을 자리를 고르는 중입니다.', 'Choosing a spot for a glass...') : tr('뚜껑을 세어 보는 중입니다.', 'Counting the caps...')) : s.phase === 'put' ? tr(`잔을 놓을 점을 고르세요. ${R.RINGS - s.ring[p].length}개 남았습니다.`, `Choose a point for a glass. ${R.RINGS - s.ring[p].length} left.`) : s.phase === 'row' ? (pick ? tr('이 줄을 걷을까요? 다른 줄은 그 뚜껑을 누르세요.', 'Clear this line? Tap a cap in another line to switch.') : tr('걷을 줄의 뚜껑을 누르세요.', 'Tap a cap in the line to clear.')) : s.phase === 'ring' ? tr('다섯 줄 완성! 상대에게 먹일 내 잔을 고르세요.', 'Five in a row! Pick one of your glasses to serve.') : sel !== null ? tr('노란 점으로 옮깁니다. 지나는 뚜껑이 뒤집힙니다.', 'Move to a yellow dot. Caps on the way flip.') : tr('옮길 잔을 고르세요.', 'Choose a glass to move.'), tally());
  }
  const hitRows = (i) => R.rows(s, s.turn).filter((f) => f.includes(i));
  return {
    ...meta, spots: XY.map(([x, y], i) => ({ key: i, at: [x - G * 0.45, y - G / 2, G * 0.9, G] })), who: () => '', waits: () => ready(), refresh,
    ahead: (q = 1) => { if (s.winner >= 0) return s.winner === q; guess ??= s.phase === 'go' ? estimate(s) : 0; return (q ? -guess : guess) >= 150; },
    start() { s = R.initial(sh.cfg.first); sel = null; go = []; pick = null; last = null; ticket = null; wait = 0; over = false; live = true; served = [0, 0]; guess = null; refresh(); },
    stop() { live = false; s = R.initial(0); sel = null; go = []; pick = null; last = null; served = [0, 0]; },
    tap(i) {
      if (!ready()) return; const p = s.turn;
      if (s.phase === 'put') { if (who(i) < 0) commit({ to: i }); return; }
      if (s.phase === 'ring') { if (who(i) === p) commit({ ring: i }); return; }
      if (s.phase === 'row') { const l = hitRows(i); if (l.length) { pick = l[(l.indexOf(pick) + 1) % l.length]; sh.sfx('pick'); refresh(); } return; }
      if (sel !== null && go.includes(i)) return commit({ from: sel, to: i }); if (who(i) === p && i !== sel) { go = R.reach(s, i); if (!go.length) return sh.toast(tr('갈 곳이 없는 잔입니다.', 'That glass has nowhere to go.')); sel = i; sh.sfx('pick'); } else { sel = null; go = []; } refresh();
    },
    describe(i) {
      const on = live && s.winner < 0 && human(), w = who(i), [q, r] = R.POINTS[i], ok = on && (s.phase === 'put' ? w < 0 : s.phase === 'ring' ? w === s.turn : s.phase === 'row' ? hitRows(i).length > 0 : w === s.turn || go.includes(i));
      return { on: ok, label: tr(`${q + 6}열 ${r + (q >> 1) + 6}째 점, `, `Column ${q + 6}, point ${r + (q >> 1) + 6}, `) + (w >= 0 ? tr(w ? '분홍 잔' : '초록 잔', w ? 'pink glass' : 'green glass') : s.cap[i] ? tr(s.cap[i] > 1 ? '분홍 뚜껑' : '초록 뚜껑', s.cap[i] > 1 ? 'pink cap' : 'green cap') : tr('빈 점', 'empty')) + (sel === i ? tr(', 고름', ', selected') : '') + (go.includes(i) ? tr(', 갈 수 있음', ', can move here') : '') + (pick?.includes(i) ? tr(', 걷을 줄', ', in the line to clear') : '') };
    },
    tick() {
      if (!live || sh.table.busy()) return; if (s.winner >= 0) { if (!over && ++wait > 50) { over = true; sh.finish(s.winner, s.ply); } return; }
      if (s.phase === 'row' && human() && !pick) { const l = R.rows(s, s.turn); if (l.length === 1) { pick = l[0]; refresh(); } }   // 줄이 하나뿐이면 골라 둔다
      if (human()) return; if (sh.cfg.mode === 'net') { const tok = sh.net.next(); if (tok === undefined) return; const m = dec(s, tok); return m ? commit(m) : sh.net.drop(); }
      wait++; ticket ??= sh.ask('insh', 'think', [s, sh.cfg.level], () => think(s, sh.cfg.level)); const m = ticket(); if (m?.row && !pick) { pick = m.row; wait = 0; } if (m && wait > (s.phase === 'put' ? 22 : 40)) commit(m);
    },
    paint(c) {
      bar(c, W, H); const r = G * 5.35, hy = r * 0.866, hx = Math.min(r, W / 2 - 10), cut = (r - hx) * 1.732, P = new Path2D();   // 좁은 화면에서는 좌우 꼭짓점을 잘라 낸다
      for (const [x, y] of [[r / 2, -hy], [hx, -cut], [hx, cut], [r / 2, hy], [-r / 2, hy], [-hx, cut], [-hx, -cut], [-r / 2, -hy]]) P.lineTo(cx + x, cy + y); P.closePath(); c.save(); c.lineJoin = 'round'; c.translate(3, 5); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 12; c.stroke(P); c.translate(-3, -5);
      for (const [col, lw] of [[C.mauve, 12.6], [C.ink, 10], [C.plum, 4]]) { c.strokeStyle = col; c.lineWidth = lw; c.stroke(P); } c.fillStyle = C.plum; c.fill(P); c.restore();
      c.strokeStyle = '#6d4c5f'; c.lineWidth = 1; c.beginPath(); R.POINTS.forEach((_, i) => { for (const d of [0, 1, 2]) { const j = R.RAY[i][d][0]; if (j !== undefined) { c.moveTo(...XY[i]); c.lineTo(...XY[j]); } } }); c.stroke(); c.fillStyle = C.lilac; for (const [x, y] of XY) { c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill(); }
    },
    render(c) {
      const A = sh.table.anims, f = A.find((a) => a.flips), prog = f ? f.t / f.dur : 1;
      for (let i = 0; i < R.SIZE; i++) if (s.cap[i]) { const k = f ? f.flips.indexOf(i) : -1; if (k < 0) { cap(c, ...XY[i], s.cap[i] - 1); continue; } const t = Math.max(0, Math.min(1, prog * 1.6 - k / f.flips.length * 0.6)); cap(c, ...XY[i], t < 0.5 ? 2 - s.cap[i] : s.cap[i] - 1, 1 + Math.sin(t * Math.PI) * 0.25, Math.abs(Math.cos(t * Math.PI))); }
      for (const p of [0, 1]) for (const i of s.ring[p]) if (!A.some((a) => a.hide === i)) token(c, ...XY[i], p, sel === i ? 4 : 0);
      for (const p of [0, 1]) for (let k = 0; k < R.GOAL; k++) {     // 먹인 잔 세 칸
        const x = sh.wide ? 24 : p ? W - 16 - k * 21 : 16 + k * 21, y = sh.wide ? (p ? 30 + k * 27 : H - 30 - k * 27) : p ? 24 : H - 42; c.beginPath(); c.arc(x, y, 9.5, 0, 7); c.fillStyle = k < served[p] ? DRINK[p].deep : 'rgba(15,9,12,.6)'; c.fill(); c.strokeStyle = k < served[p] ? DRINK[p].main : '#6d4c5f'; c.lineWidth = 1.4; if (k >= served[p]) c.setLineDash([3, 2.4]); c.stroke(); c.setLineDash([]); if (k < served[p]) glass(c, x, y + 7, 'shot', null, p, { k: 0.46, level: 0 });
      }
    },
    ui(c, blink) {
      const halo = (i, col, r) => { c.beginPath(); c.arc(...XY[i], r * K, 0, 7); c.strokeStyle = C.ink; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); };
      if (last && s.winner < 0 && sel === null && !sh.table.busy()) halo(last.to, MARK.last, 13.4); if (pick) for (const i of pick) if (blink) halo(i, MARK.gold, 9.6);
      if (s.phase === 'ring' && ready()) for (const i of s.ring[s.turn]) if (blink) halo(i, MARK.gold, 13.4);
      if (sel !== null) { halo(sel, MARK.gold, 13.4); for (const i of go) dot(c, ...XY[i], sh.hover === i ? 5.6 * K + 0.6 : 3.9 * K + 0.4); if (go.includes(sh.hover)) for (const i of R.between(sel, sh.hover)) if (s.cap[i] && blink) cap(c, ...XY[i], 2 - s.cap[i]); }   // 옮길 곳을 가리키면 뒤집힌 모습을 미리 보인다
    },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; pick = null; sel = null; go = []; last = null; served = [...v.out]; guess = null; refresh(); }, R, get live() { return live; } },
  };
}
