// 그라데이션 화면과 진행. 명도가 다른 잔 일곱 개 밑에 숫자 얼음을 숨기고, 잔을 하나씩 맞세워 진 쪽이 마신다
import * as R from './rules.js';
import { think, arrange, view } from './ai.js';
import { C, DRINK, MARK, bar, slab, corners, waiting, sizeOf, glow, scoreboard, beat, DRUM } from '../table.js';
import { glass, vessel, bottle, GLASS, REST } from '../draw.js';
import { tr } from '../lang.js';

const tone = (s) => [tr('검은', 'black'), tr('은색', 'silver'), tr('회색', 'grey'), tr('흰', 'white')][s];
export const meta = { id: 'fade', title: 'Shades of Proof', blurb: () => tr('색이 다른 잔 일곱 개에 숫자 얼음을 숨깁니다. 상대에게는 잔의 색만 보이고, 작은 숫자를 낸 쪽이 마십니다.', 'Hide numbered ice in seven shaded glasses. Your opponent sees only the shade, and the lower number drinks.'), match: true, unit: () => tr('라운드', 'rounds'), diagrams: () => [],
  rules: () => tr(['0부터 9까지의 얼음 중 일곱 개를 골라 잔 일곱 개에 하나씩 넣습니다.', '같은 숫자는 두 개까지, 숫자의 합은 30 이하여야 합니다.', '얼음은 왼쪽부터 작은 순서로 들어갑니다. 고르면 저절로 정렬됩니다.', '잔의 색은 왼쪽부터 검정, 은색, 회색, 흰색, 회색, 은색, 검정입니다. 검은 잔에는 가장 작은 수나 가장 큰 수가, 흰 잔에는 가운데 수가 들어 있습니다.', '선이 잔 하나를 내면 상대는 색만 보고 잔 하나로 맞섭니다. 그다음 두 숫자를 모두 공개합니다.', '숫자가 큰 쪽이 1점을 얻고 다음 라운드의 선이 됩니다. 작은 쪽은 그 잔을 마십니다. 같으면 점수가 없고 선이 그대로입니다.', '일곱 라운드에서 점수가 많은 쪽이 이깁니다. 뒤집을 수 없게 되면 바로 끝납니다.', '동점이면 얼음을 새로 골라 다시 겨룹니다.'], [
    'Pick seven ice cubes numbered 0 to 9, one for each of your seven glasses.', 'You can use the same number at most twice, and the total must be 30 or less.', 'The ice always goes in from low to high, left to right. It is sorted for you.', 'From left to right the glasses are black, silver, grey, white, grey, silver, black. A black glass holds your lowest or highest number, and the white glass holds the middle one.', 'The leader plays a glass. The other player sees only its shade and answers with one glass. Then both numbers are revealed.', 'The higher number scores 1 point and leads the next round. The lower number drinks. On a tie, nobody scores and the leader stays the same.', 'Score the most in seven rounds to win. The game ends early once the result cannot change.', 'If it is a tie, both sides pick new ice and play again.']) };

// 온라인 기록: 배치를 마치면 'K'. 선은 색만('s색') 보내고, 답하는 쪽은 '색숫자', 그 뒤에 선이 '=숫자'로 밝힌다
export function create(sh) {
  const [W, H] = sizeOf(sh.wide), w = sh.wide, N = R.CUPS;
  const L = w ? { x: 12, y: 50, w: 314, h: 170, x0: 15, step: 44, k: 1.2, g: [214, 96], n: [155, 115], q: 25, foe: 43, fk: 0.98, fs: 38, hy: 223, hh: 45, hk: 1.16 } : { x: 2, y: 34, w: 190, h: 168, x0: 4, step: 26.6, k: 0.8, g: [196, 70], n: [139, 97], q: 20, foe: 29, fk: 0.7, fs: 24, hy: 236, hh: 72, hk: 0.82 };
  const col = (i) => L.x0 + i * L.step + L.step / 2, spot = (i) => [col(i) - L.step / 2 + 1, L.hy, L.step - 2, L.hh], base = (i) => [col(i), w ? L.hy + 43 : L.hy + 34];
  const cw = w ? 46 : 34, ch = w ? 50 : 46, gap = w ? 12 : 3, chip = (n) => [(w ? L.x + L.w / 2 : W / 2) + (n % 5 - 2.5) * (cw + gap) + gap / 2, (w ? L.y + 38 : L.y + 46) + (n / 5 | 0) * (ch + (w ? 14 : 8)), cw, ch];
  let s = R.initial(), sel = null, setup = null, ticket = null, wait = 0, over = false, live = false, open = false, judging = null, ans = null, foeSet = false, sent = false, wet = [false, false], pour = null;
  const two = () => sh.cfg.mode === 'two', net = () => sh.cfg.mode === 'net', me = () => (setup ? setup.p : two() ? s.turn : 0), set = () => s.rows[0] && s.rows[1];
  const ready = () => live && !setup && !!set() && s.winner < 0 && !s.tie && judging === null && ans === null && !sh.table.busy() && (two() ? open : s.turn === 0);
  const total = () => R.sum(setup.picks), full = () => setup.picks.length === N && total() <= R.LIMIT;

  function begin() { sel = null; ticket = null; wait = 0; open = false; judging = null; ans = null; foeSet = false; sent = false; wet = [false, false]; pour = null; setup = { p: 0, picks: [], open: !two() }; }
  // 얼음을 넣은 뒤: 술병이 왼쪽부터 잔 일곱 개를 차례로 채운다. 잔 i는 STEP * i + 10틱부터 FILL틱 동안 찬다
  const STEP = 17, FILL = 14, POUR = STEP * N + 22, pouring = (p) => sh.table.anims.find((a) => a.pour === p);
  const level = (p, i) => { const a = pouring(p); return 0.86 * (a ? Math.max(0, Math.min(1, (a.t - 10 - STEP * i) / FILL)) : wet[p] ? 1 : 0); };
  const lean = (p) => { const a = pouring(p); return 0.17 + 0.33 * (a ? Math.max(0, Math.min(1, a.t / 10, (POUR - a.t) / 10)) : 0); };   // 채우는 동안은 입구를 보여 준다
  const foeAt = (i, n) => [(w ? L.x + L.w / 2 : W / 2) + (i - (n - 1) / 2) * L.fs, L.foe];
  function pourFor(p, done) {
    const mine = p === me(), k = mine ? L.hk : L.fk, at = (i) => (mine ? base(i) : foeAt(i, N)), b = mine ? 0.5 : 0.34, a = { pour: p, dur: POUR, x0: 0, y0: 0, x1: 0, y1: 0 };
    a.draw = (c) => {
      const T = pouring(p)?.t ?? 0, q = T - 10, i = Math.max(0, Math.min(N - 1, Math.floor(q / STEP))), f = q - i * STEP, go = i < N - 1 ? Math.max(0, Math.min(1, (f - FILL) / (STEP - FILL))) : 0, [x0, y] = at(i), x = x0 + (at(Math.min(N - 1, i + 1))[0] - x0) * go;
      const on = q >= 0 && f < FILL, near = Math.min(1, T / 10) * Math.min(1, (POUR - T) / 10), lip = y - GLASS.shot.h * k * 0.94, bx = x + 3 * k + (1 - near) * 30, by = lip - 9 * k - (1 - near) * 16;
      if (on) { c.lineCap = 'round'; for (const [col, z] of [[C.ink, 5.4], [DRINK[p].main, 3.4]]) { c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(x, by + 2 * k, x, lip + 1.5 * k); c.strokeStyle = col; c.lineWidth = z * k; c.stroke(); } }
      c.save(); c.globalAlpha = Math.max(0, near); bottle(c, bx, by, on ? 1.05 : 0.8, p, b); c.restore();
    };
    a.done = () => { wet[p] = true; done?.(); }; sh.table.fly(a);
  }
  function lock() {
    if (pour) return; const u = pour = setup; pourFor(u.p, () => { if (live && setup === u) { pour = null; placed(); } }); if (!two() && foeSet) pourFor(1); refresh();
  }
  function placed() {
    s = R.place(s, setup.p, setup.picks); sh.sfx('full'); setup = two() && setup.p === 0 ? { p: 1, picks: [], open: false } : null; if (net()) sh.net.send('K'); join(); refresh();
  }
  /** 양쪽이 다 정해지면 시작한다. 온라인 상대의 숫자는 모르는 채(null)로 둔다 */
  function join() { if (!setup && s.rows[0] && foeSet && !s.rows[1]) { if (!wet[1]) pourFor(1); s = R.place(s, 1, foeSet); wait = 0; sh.sfx('deal'); } }
  const learn = (i, n) => { const row = s.rows[1].slice(); row[i] = n; s = R.place(s, 1, row); };

  function commit(i) {
    const p = s.turn, k = s.log.length, from = p === me() ? base(i) : [col(3), L.foe], lead = s.on === null, sd = R.shade(i), num = s.rows[p][i];
    if (net() && p === 0) sh.net.send(lead ? 's' + sd : `${sd}${num}`);
    if (net() && p === 0 && !lead) { ans = i; s = { ...s, left: [s.left[0].filter((x) => x !== i), s.left[1]] }; }
    else { const mine = s.on; s = R.play(s, i); if (net() && p === 1 && !lead) sh.net.send('=' + s.rows[0][mine]); }
    sel = null; ticket = null; wait = 0; open = false;
    sh.table.fly({ dur: 20, x0: from[0], y0: from[1], x1: col(k), y1: L.g[p], slot: k * 2 + p, draw: (c, x, y, lift) => glass(c, x, y - lift, 'tone' + sd, null, p, { k: L.k }), done: () => sh.sfx('place') });
    if (s.on === null) judging = k; refresh();
  }
  /** 상대의 기록 하나를 읽는다 */
  function hear() {
    const tok = sh.net.next(); if (tok === undefined) return; const at = (sd) => s.left[1].find((i) => R.shade(i) === sd), known = () => R.rows().some((r) => R.fits(r, s.log.map((g) => ({ s: R.shade(g.c[1]), n: g.t[1] }))));
    if (!foeSet) { if (tok !== 'K') return sh.net.drop(); foeSet = Array(N).fill(null); join(); refresh(); return; }
    if (ans !== null) { if (!/^=\d$/.test(tok)) return sh.net.drop(); learn(s.on, +tok[1]); const i = ans; ans = null; s = R.play({ ...s, left: [[...s.left[0], i], s.left[1]] }, i); judging = s.log.length - 1; wait = tense() ? 0 : 20; return known() ? refresh() : sh.net.drop(); }
    if (s.on === null) { const i = /^s[0-3]$/.test(tok) ? at(+tok[1]) : undefined; return i === undefined ? sh.net.drop() : commit(i); }
    const i = /^[0-3]\d$/.test(tok) ? at(+tok[0]) : undefined; if (i === undefined) return sh.net.drop(); learn(i, +tok[1]); commit(i); if (!known()) sh.net.drop();
  }
  /** 이 판정에 승부가 걸렸는가: 앞선 쪽이 이미 3점. 점수에는 판정할 라운드가 먼저 더해져 있어 뺀다 */
  const tense = () => { const r = judging !== null && s.log[judging]; return !!r && Math.max(...s.pts.map((n, p) => n - (r.w === p ? 1 : 0))) >= 3; };
  function settle() {
    const k = judging, r = s.log[k]; judging = null; wait = 0; if (r.w === 2) { sh.sfx('draw'); refresh(); return; }
    const p = 1 - r.w, size = 40 * L.k / REST.k; sh.sfx('hit');
    sh.table.drink({ piece: { p, kind: 'tone' + R.shade(r.c[p]), art: 'imp', size }, x0: col(k) - size / 2, y0: L.g[p] - size * REST.y / 40, back: true, label: `${sh.name(r.w)} +1`, slot2: k * 2 + p }); refresh();
  }
  function refresh() {
    const p = s.turn, n = s.log.length, sc = `${sh.name(0)} ${s.pts[0]} : ${s.pts[1]} ${sh.name(1)}`; sh.confirm(null); if (!live) return;
    if (setup) {
      const q = setup.p, left = N - setup.picks.length, t = total(), head = two() ? tr(`${sh.name(q)}의 얼음`, `${sh.of(q)} ice`) : tr('얼음 고르기', 'Pick your ice');
      if (pour) return sh.status(tr('한 잔씩', 'Pouring'), q, tr('얼음 위로 술을 채웁니다.', 'Filling the glasses over the ice.'), '');
      if (!setup.open) { sh.status(head, q, tr(`${sh.name(1 - q)} 쪽은 화면을 보지 마세요.`, `${sh.name(1 - q)}, look away from the screen.`), tr('서로의 숫자는 비밀입니다.', 'Keep your numbers secret.')); return sh.confirm(tr('얼음 고르기', 'Pick ice'), () => { setup.open = true; refresh(); }); }
      sh.status(head, q, t > R.LIMIT ? tr(`합이 ${t}입니다. 30 이하로 줄이세요.`, `The total is ${t}. Bring it down to 30 or less.`) : left ? tr(`숫자 ${left}개를 더 고르세요. 합 ${t} / 30`, `Pick ${left} more. Total ${t} / 30`) : tr(`합 ${t} / 30. 이대로 시작할까요?`, `Total ${t} / 30. Ready to start?`), tr('같은 숫자는 두 개까지. 잔을 누르면 뺍니다.', 'Up to two of each. Tap a glass to take its ice out.'));
      return sh.confirm(tr('얼음 넣기', 'Lock it in'), full() ? lock : null);
    }
    if (!set()) return sh.status(tr('준비 중', 'Getting ready'), 'x', tr('상대가 얼음을 고르는 중입니다.', 'Your opponent is picking ice.'), '');
    if (judging !== null || ans !== null) return tense() ? sh.status(tr('매치포인트', 'Match point'), 'x', tr('이 판정에 승부가 걸렸습니다.', 'This one could decide it.'), '') : sh.status(tr('판정', 'Showdown'), 'x', tr('어느 쪽 숫자가 더 클까요?', 'Whose number is higher?'), '');
    if (s.winner >= 0) return sh.status(sh.wins(s.winner), s.winner, `${sc}.`, '');
    if (s.tie) return sh.status(tr('동점', 'Tie'), 'x', tr(`${sc}. 얼음을 새로 고릅니다.`, `${sc}. Both sides pick new ice.`), '');
    const last = s.on === null && n ? s.log[n - 1].w : -1, head = last === 2 ? tr('비겼습니다. ', 'A tie. ') : last >= 0 ? `${sh.wins(last)}. ` : '', title = tr(`${n + 1}라운드`, `Round ${n + 1}`), seen = s.on === null ? '' : tone(R.shade(s.on));
    const help = tr('검은 잔은 끝 수, 흰 잔은 가운데 수.', 'Black hides an extreme, white the middle.');
    if (two() && !open) { sh.status(title, p, head + tr(`${sh.name(p)} 차례. ${sh.name(1 - p)} 쪽은 화면을 보지 마세요.`, `${sh.turnText(p)}. ${sh.name(1 - p)}, look away.`), help); return sh.confirm(tr('내 잔 보기', 'Show glasses'), () => { open = true; sh.sfx('deal'); refresh(); }); }
    if (!two() && p) return sh.status(title, 1, head + (seen ? tr(sh.name(1) + '가 잔을 고르는 중입니다.', sh.name(1) + ' is choosing a glass.') : tr(sh.name(1) + '가 선입니다.', sh.name(1) + ' leads.')), help);
    sh.status(title, p, head + (seen ? tr(`상대가 ${seen} 잔을 냈습니다. 맞설 잔을 고르세요.`, `They played a ${seen} glass. Choose one to answer.`) : tr('선입니다. 낼 잔을 고르세요.', 'You lead. Choose a glass.')), help); sh.confirm(tr('내기', 'Play glass'), sel === null ? null : () => { if (ready()) commit(sel); });
  }
  /** 숫자 얼음. (x, y) 가운데 */
  function ice(c, x, y, z, n, p, { dim } = {}) {
    c.save(); c.translate(x, y); if (dim) c.globalAlpha *= 0.35; const r = z / 2; c.lineJoin = 'round';
    c.beginPath(); c.roundRect(-r, -r, z, z, z * 0.24); c.fillStyle = '#d9f1ff'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = Math.max(2.4, z * 0.13); c.stroke(); c.strokeStyle = p < 0 ? '#fff' : DRINK[p].main; c.lineWidth = Math.max(1.1, z * 0.06); c.stroke();
    c.beginPath(); c.moveTo(-r * 0.62, -r * 0.3); c.lineTo(-r * 0.62, -r * 0.62); c.lineTo(-r * 0.15, -r * 0.62); c.strokeStyle = '#fff'; c.lineWidth = z * 0.09; c.lineCap = 'round'; c.stroke();
    c.fillStyle = C.ink; c.font = `${z * 0.8}px "Black Han Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, z * 0.05); if (n === 6 || n === 9) c.fillRect(-z * 0.2, r * 0.7, z * 0.4, z * 0.055); c.restore();
  }
  const coaster = (c, x, y, k, col) => { c.beginPath(); c.ellipse(x, y - 2 * k, 15 * k, 4.5 * k, 0, 0, 7); c.strokeStyle = col; c.lineWidth = 1.1; c.stroke(); };
  /** 손의 잔 하나와 그 안의 숫자 */
  function cup(c, i, p, n, up) { const [x, y] = base(i); glass(c, x, y - up, 'tone' + R.shade(i), null, p, { k: L.hk, level: level(p, i), phi: lean(p) }); if (n !== null) ice(c, x, w ? y - up - 15 : y + 19, w ? 20 : 22, n, p); }
  return {
    ...meta, spots: [...Array.from({ length: N }, (_, i) => ({ key: i, at: spot(i) })), ...Array.from({ length: 10 }, (_, n) => ({ key: 'n' + n, at: chip(n), cols: 5 }))], who: () => '', refresh,
    waits: () => ready(),                                         // 사람이 둘 차례인가
    ahead: (q = 1) => (judging !== null || ans !== null ? undefined : s.winner === q || s.winner < 0 && s.pts[q] > s.pts[1 - q]),
    start() { s = R.initial(sh.cfg.first); over = false; live = true; begin(); refresh(); },
    stop() { live = false; s = R.initial(); begin(); setup = null; sh.confirm(null); },
    tap(key) {
      if (setup) {
        if (!live || !setup.open || pour) return; const P = setup.picks;
        if (typeof key === 'string') { const n = +key[1]; if (P.length >= N || P.filter((x) => x === n).length > 1) return; P.push(n); P.sort((a, b) => a - b); sh.sfx('pick'); } else if (key < P.length) { P.splice(key, 1); sh.sfx('uncard'); } else return;
        return refresh();
      }
      if (typeof key === 'string' || !ready() || !s.left[s.turn].includes(key)) return; if (sel === key) return commit(key); sel = key; sh.sfx('pick'); refresh();
    },
    describe(key) {
      const on0 = live && !!setup && setup.open && !pour;
      if (typeof key === 'string') { const n = +key[1], u = on0 ? 2 - setup.picks.filter((x) => x === n).length : 0, on = on0 && u > 0 && setup.picks.length < N; return { on, off: !on, badge: on0 && u ? '×' + u : '', label: tr(`얼음 ${n}, ${u}개 남음`, `Ice ${n}, ${u} left`) }; }
      const name = tr(`${key + 1}번째 ${tone(R.shade(key))} 잔`, `Glass ${key + 1}, ${tone(R.shade(key))}`);
      if (setup) { const n = on0 ? setup.picks[key] : undefined; return { on: n !== undefined, off: n === undefined, label: name + (n === undefined ? tr(', 비어 있음', ', empty') : tr(`, 숫자 ${n}. 누르면 뺌`, `, number ${n}. Press to remove`)) }; }
      const p = me(), show = live && !!s.rows[p] && (two() ? open : true), has = s.left[p].includes(key), on = show && has && !!set() && s.winner < 0 && !s.tie && judging === null && ans === null && (two() || s.turn === 0);
      return { on, off: !show || !has, label: name + (show ? tr(`, 숫자 ${s.rows[p][key]}`, `, number ${s.rows[p][key]}`) + (has ? '' : tr(', 이미 냄', ', already played')) + (sel === key ? tr(', 고름', ', selected') : '') : '') };
    },
    tick() {
      const a = live && sh.table.anims.find((z) => z.pour !== undefined); if (a) { const q = a.t - 10, f = q % STEP; if (q >= 0 && q < STEP * N && f < FILL && f % 5 === 1) sh.sfx('pour', f / FILL); }
      if (!live || sh.table.busy()) return;
      if (judging !== null) { const T = tense(); if (T && !wait) sh.hush(3200); if (T && wait % 6 === 0 && wait < DRUM) sh.sfx('drum', wait / DRUM); if (++wait > (T ? DRUM + 36 : 60)) settle(); return; }
      if (s.winner >= 0) { if (!over && ++wait > 50) { over = true; sh.finish(s.winner, s.rounds); } return; }
      if (s.tie) { if (++wait > 110) { s = R.extend(s); begin(); sh.sfx('full'); refresh(); } return; }
      if (net()) { if (!foeSet || set() && (ans !== null || s.turn === 1)) hear(); return; }
      if (!two() && !foeSet) { ticket ??= sh.ask('fade', 'arrange', [sh.cfg.level], () => arrange(sh.cfg.level)); const r = ticket(); if (r) { foeSet = r; ticket = null; join(); refresh(); } return; }
      if (setup || !set() || two() || s.turn === 0) return;
      wait++; const v = view(s, 1); ticket ??= sh.ask('fade', 'think', [v, sh.cfg.level], () => think(v, sh.cfg.level)); const i = ticket(); if (i !== undefined && wait > 50) commit(i);
    },
    paint(c) {
      bar(c, W, H); slab(c, L.x, L.y, L.w, L.h);
      for (let i = 0; i < N; i++) for (const p of [0, 1]) { const h = L.h / 2 - 5; c.beginPath(); c.roundRect(col(i) - L.step / 2 + 1, p ? L.y + 4 : L.y + L.h / 2 + 1, L.step - 2, h, 4); c.fillStyle = i % 2 ? C.plum : C.plum2; c.fill(); }
    },
    render(c, t) {
      const A = sh.table.anims, k0 = s.log.length, q = me(), foe = 1 - q;
      if (live) { const r = judging !== null && s.log[judging], duo = sh.cfg.mode !== 'ai'; scoreboard(c, ...(w ? [402, duo ? 122 : 144, duo ? 30 : 38] : [W / 2, 219, 28]), s.pts.map((n, p) => n - (r && r.w === p ? 1 : 0))); }   // 판정 중인 라운드는 아직 더하지 않는다
      if (setup && !pour) {                                       // 얼음 통
        c.fillStyle = 'rgba(15,9,12,.82)'; c.beginPath(); c.roundRect(L.x + 1, L.y + 1, L.w - 2, L.h - 2, 6); c.fill();
        const sum = setup.open ? total() : 0, bad = sum > R.LIMIT, bx = L.x + (w ? 60 : 14), bw = L.w - (w ? 120 : 28), by = L.y + (w ? 14 : 22); c.beginPath(); c.roundRect(bx, by, bw, 8, 4); c.fillStyle = C.plum2; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.5; c.stroke(); if (sum) { c.beginPath(); c.roundRect(bx + 1, by + 1, Math.max(6, (bw - 2) * Math.min(1, sum / R.LIMIT)), 6, 3); c.fillStyle = bad ? C.hot : C.green; c.fill(); }
        c.font = `${w ? 13 : 12}px "Black Han Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = C.ink; c.lineWidth = 4; c.strokeText(`${sum} / ${R.LIMIT}`, bx + bw / 2, by + 4.5); c.fillStyle = bad ? DRINK[1].light : C.cream; c.fillText(`${sum} / ${R.LIMIT}`, bx + bw / 2, by + 4.5);
        for (let n = 0; n < 10; n++) { const [x, y, a, b] = chip(n), u = setup.open ? 2 - setup.picks.filter((z) => z === n).length : 2, z = w ? 40 : 27; if (u > 1) ice(c, x + a / 2 + 3, y + b / 2 - 4, z, '', -1, { dim: true }); ice(c, x + a / 2, y + b / 2 + (sh.hover === 'n' + n && u ? -2 : 0), z, setup.open ? n : '?', -1, { dim: !u || !setup.open }); }
      } else {
        if (live && set() && judging === null && ans === null && s.winner < 0 && !s.tie) { c.beginPath(); c.roundRect(col(k0) - L.step / 2 + 1, L.y + 4, L.step - 2, L.h - 8, 4); c.fillStyle = 'rgba(255,240,154,.13)'; c.fill(); c.strokeStyle = MARK.gold; c.lineWidth = 1.2; c.stroke(); }
        const floor = (i, p) => glow(c, col(i) - L.step / 2 + 1, p ? L.y + 4 : L.y + L.h / 2 + 1, L.step - 2, L.h / 2 - 5, L.g[p], p); s.log.forEach((r, i) => { if (r.w < 2 && judging !== i) floor(i, r.w); }); if (tense() && !A.length && wait < DRUM) floor(judging, beat(wait));
        for (let i = 0; i < N; i++) for (const p of [0, 1]) {
          const r = s.log[i], a = A.find((z) => z.slot2 === i * 2 + p), x = col(i), y = L.g[p], on = !r && i === k0 && (s.on !== null && p === 1 - s.turn ? s.on : ans !== null && p === 0 ? ans : null), at = r ? r.c[p] : on;
          if (at === null || at === false || at === undefined) { coaster(c, x, y, L.k, DRINK[p].dark); continue; } if (A.some((z) => z.slot === i * 2 + p)) continue;
          const done = r && judging !== i, lost = done && r.w === 1 - p && !a; 
          if (!a || waiting(a)) { if (lost) { c.save(); c.translate(x, y - GLASS.shot.h / 2 * L.k); c.scale(1, -1); c.globalAlpha = 0.6; vessel(c, 0, 0, 'tone' + R.shade(at), null, p, { k: L.k, level: 0 }); c.restore(); } else glass(c, x, y, 'tone' + R.shade(at), null, p, { k: L.k }); }   // 비운 잔은 엎어 둔다
          const own = !two() && p === 0; if (r || own) ice(c, x, L.n[p], L.q, r && !(judging === i && wait < (tense() ? DRUM : 18) && !own) ? r.t[p] : own ? s.rows[0][at] : '?', p, { dim: lost });
        }
      }
      // 상대의 남은 잔: 자리를 짐작하지 못하게 어두운 색부터 붙여 세운다
      const fs = s.left[foe].map(R.shade).sort(); fs.forEach((d, i) => glass(c, ...foeAt(i, fs.length), 'tone' + d, null, foe, { k: L.fk, level: level(foe, i), phi: lean(foe) }));
      for (let i = 0; i < N; i++) {
        const show = setup ? setup.open : two() ? open : true, row = setup ? setup.picks : s.rows[q]; if (!setup && !s.left[q].includes(i)) { coaster(c, ...base(i), L.hk, C.plum2); continue; }
        cup(c, i, q, live && show && row && row[i] !== undefined && row[i] !== null ? row[i] : null, sel === i ? 4 : 0);
      }
    },
    ui(c) { if (sel !== null && !setup) { const [x, y, a, b] = spot(sel); corners(c, x - 1, y - 4, a + 2, b + 3, MARK.gold, 9); } },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; judging = null; sel = null; refresh(); }, R, get live() { return live; }, get open() { return open; }, get judging() { return judging; }, get sel() { return sel; }, get setup() { return setup; } },
  };
}
