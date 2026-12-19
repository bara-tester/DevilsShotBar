// Top Shelf 화면과 진행. 술 세 등급을 섞어 저울에 올리고, 무게만 보고 샷을 건다. 공개하면 좋은 술이 많은 쪽이 이긴다
import * as R from './rules.js';
import { think, view, power } from './ai.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, slab, well, corners, sizeOf, glow, beat } from '../table.js';
import { glass, liquor, shaker } from '../draw.js';

const GRADE = [{ main: '#ffc933', dark: '#9a5f00' }, { main: '#c3cde0', dark: '#5b6478' }, { main: '#d07f45', dark: '#6b3113' }], gName = (i) => [tr('최고급', 'Top shelf'), tr('중급', 'House'), tr('싸구려', 'Well')][i];
const ROLL = 60;                                                  // 공개 앞의 뜸 1초: 두구두구와 함께 양쪽 조명이 번갈아 켜진다
const HONEST = { easy: 1, normal: 0.8, hard: 0.55 };                 // 에타노르의 표정이 패와 맞을 확률
export const meta = { id: 'rack', title: 'Top Shelf', blurb: () => tr('술을 섞어 저울에 올립니다. 상대에게는 무게만 보입니다. 샷을 걸고, 좋은 술이 많은 쪽이 판돈을 가져갑니다.', 'Mix a drink and put it on the scale. Your rival sees only the weight. Bet shots, and the better booze takes the pot.'), match: false, unit: () => tr('라운드', 'rounds'), diagrams: () => [],
  rules: () => tr(['최고급(3g) 3개, 중급(2g) 10개, 싸구려(1g) 20개와 샷 30잔으로 시작합니다.', '선이 술을 섞어 12g까지 저울에 올립니다. 후는 그 무게를 보고 2g 안쪽 차이로 맞춰 올립니다.', '서로 무게만 볼 수 있습니다. 각자 샷 3잔을 걸고, 선부터 올리기, 맞추기, 접기를 합니다.', '맞추면 공개합니다. 무게와 상관없이 최고급이 많은 쪽이 이깁니다. 같으면 중급, 그다음 싸구려 수를 견줍니다.', '접으면 서로 무엇을 섞었는지 공개하지 않고 상대가 판돈을 가져갑니다.', '이긴 쪽이 다음 라운드의 선입니다. 비기면 건 샷은 다음 라운드의 판돈에 더해집니다.', '올린 술은 돌아오지 않습니다. 무게를 맞출 술이 없거나 기본 샷 3잔을 걸 수 없으면 바로 끝납니다.', '끝나면 남은 술을 1g당 샷 1잔으로 바꿔 더하고, 많은 쪽이 이깁니다.', '에타노르의 표정을 잘 보세요. 어려울수록 거짓말을 자주 합니다.'], [
    'You start with 3 Top shelf (3g), 10 House (2g) and 20 Well (1g) measures, plus 30 shots.', 'The leader mixes up to 12g and puts it on the scale. The other player sees the weight and answers within 2g of it.', 'You only see weights. Each side antes 3 shots, then raise, call or fold, starting with the leader.', 'On a call, both mixes are revealed. Weight does not matter: more Top shelf wins, then more House, then more Well.', 'If someone folds, the mixes stay secret and the other player takes the pot.', 'The winner leads the next round. On a tie, the pot carries over to the next round.', 'Booze on the scale is gone for good. The game ends when someone cannot match a weight or cannot ante 3 shots.', 'At the end, leftover booze counts as 1 shot per gram. The higher total wins.', "Watch Eth'anor's face. The harder the level, the more often it lies."]) };

export function create(sh) {
  const [W, H] = sizeOf(sh.wide), w = sh.wide;
  const L = w ? { x: 12, y: 12, w: 314, h: 188, row: [108, 16], rh: 88, sc: 46, base: 82, jar: 102, jw: 26, u: 4.1, tag: 128, bet: 148, step: 12.4, k: 0.4, py: 206, ph: 60 } : { x: 2, y: 2, w: 190, h: 206, row: [106, 5], rh: 99, sc: 30, base: 93, jar: 74, jw: 22, u: 4, tag: 95, bet: 108, step: 9, k: 0.3, py: 213, ph: 97 };
  const tw = (L.w - 8) / 3, bh = w ? 28 : 32, tileAt = (i) => [L.x + i * (tw + 4), L.py, tw, L.ph];
  const minus = (i) => { const [x, y, a, b] = tileAt(i); return w ? [x + 3, y + 16, 22, 40] : [x + 2, y + b - 34, a / 2 - 3, 32]; }, plus = (i) => { const [x, y, a, b] = tileAt(i); return w ? [x + a - 25, y + 16, 22, 40] : [x + a / 2 + 1, y + b - 34, a / 2 - 3, 32]; };
  const fw = (L.w - 16) / 5, sz = (i) => [L.x + i * (fw + 4), L.py + (w ? 0 : 14), fw, bh], bt = (i) => [L.x + i * (tw + 4), L.py + bh + (w ? 4 : 22), tw, bh], STEP = { a: -5, b: -1, c: 1, d: 5 };
  let s = R.initial(), pick = [0, 0, 0], up = 1, ticket = null, wait = 0, over = false, live = false, open = false, peek = false, face = false, told = false, hold = null;   // hold: 끝난 라운드의 결과. 다음 라운드 버튼을 누를 때까지 세워 둔다
  const two = () => sh.cfg.mode === 'two', net = () => sh.cfg.mode === 'net', me = () => (two() ? s.turn : 0), able = () => live && !hold && s.winner < 0 && s.phase !== 'show' && (two() ? open : s.turn === 0), ready = () => able() && !sh.table.busy();
  const spot = (p) => [L.x + L.sc, L.row[p] + L.base], pile = (p) => [L.x + L.bet + 4 * L.step, L.row[p] + L.base - 10], stash = (p) => (w ? [L.x + 278, L.row[p] + 40] : [L.x + 60, L.row[p] + 10]);

  function shots(p, n, back, done) {                              // 샷 n잔이 p 쪽에서 판돈으로, back이면 판돈에서 p 쪽으로
    if (!n) return; const a = stash(p), b = back ? [pile(0)[0], (pile(0)[1] + pile(1)[1]) / 2] : pile(p), [f, t] = back ? [b, a] : [a, b], m = Math.min(n, 10);
    sh.table.fly({ dur: back ? 30 : 22, x0: f[0], y0: f[1], x1: t[0], y1: t[1], bets: back ? undefined : p, n, draw: (c, x, y, lift) => { for (let i = 0; i < m; i++) glass(c, x + (i % 5 - 2) * L.step, y - lift * 1.5 - (i / 5 | 0) * 11, 'shot', null, p, { k: L.k }); }, done: () => { sh.sfx(back ? 'full' : 'hit'); done?.(); } });
  }
  function pour(c, g) {
    const p = s.turn, [x, y] = spot(p); if (net() && p === 0) sh.net.send('w' + g); if (p === 1 && c && !net()) face = (power(c) > 0.5) === (Math.random() < (HONEST[sh.cfg.level] ?? 1));
    s = R.pour(s, c, g); ticket = null; wait = 0; open = false; pick = [0, 0, 0]; up = 1; peek = false;
    sh.table.fly({ dur: 22, x0: x, y0: p ? -30 : H + 30, x1: x, y1: y - 17, scale: p, draw: (c, X, Y) => shaker(c, X, Y, p, w ? 1 : 0.9), done: () => sh.sfx('place') });
    if (s.winner < 0 && s.bet[0]) for (const q of [0, 1]) shots(q, R.ANTE); tell(); refresh();
  }
  function act(n) {
    const p = s.turn, { call } = R.limits(s); if (net() && p === 0) sh.net.send(n < 0 ? 'f' : n ? 'u' + n : 'c');
    const mix = s.mix; s = R.act(s, n); ticket = null; wait = 0; open = false; up = 1;
    if (n < 0) { sh.sfx('uncard'); settle(two() ? [null, null] : [mix[0], null]); } else { if (call + n) shots(p, call + n); else sh.sfx('tick'); tell(); refresh(); }
  }
  /** 온라인: 공개할 차례가 되면 내 조합을 밝힌다. 접은 판의 조합은 끝까지 보내지 않는다 */
  function tell() { if (net() && s.phase === 'show' && !told) { told = true; sh.net.send('=' + s.mix[0].join('.')); } }
  const key = (a, b) => [0, 1, 2].find((i) => a[i] !== b[i]);        // 승부를 가른 등급
  function settle(mix) {                                             // 라운드가 끝났다: 진 쪽이 한 잔 마시고 판돈이 이긴 쪽으로 간다
    const r = s.log.at(-1), v = r.win; hold = { ...r, mix, gain: [0, 1].map((p) => (v === p ? r.pot : 0) - r.bet[p]), at: r.fold ? undefined : key(...mix), ready: false }; wait = 0; peek = false; told = false; if (v === 2) { sh.sfx('draw'); refresh(); return; }
    const q = 1 - v, [x, y] = stash(q), size = 34; sh.sfx('hit');
    sh.table.drink({ piece: { p: q, kind: 'shot', art: 'imp', size }, x0: x - size / 2, y0: y - size / 2, label: `${sh.name(v)} +${r.pot}`, done: () => shots(v, r.pot, true) }); refresh();
  }
  function hear() {
    const tok = sh.net.next(); if (tok === undefined) return; const n = +tok.slice(1), ok = /^[wu]\d{1,2}$/.test(tok);
    if (s.phase === 'show') {
      const c = /^=\d{1,2}\.\d{1,2}\.\d{1,2}$/.test(tok) && tok.slice(1).split('.').map(Number); if (!c || R.weight(c) !== s.w[1] || !R.stocks([...s.log.map((r) => ({ w: r.w[1], c: r.c[1] })), { w: s.w[1], c }]).length) return sh.net.drop();
      s = R.reveal(s, 1, c); wait = 0; refresh(); return;
    }
    if (s.phase === 'mix') { const [a, b] = R.span(s); return ok && tok[0] === 'w' && n >= a && n <= b ? pour(null, n) : sh.net.drop(); }
    const { call, max } = R.limits(s); if (tok === 'f' && call) return act(-1); if (tok === 'c') return act(0); return ok && tok[0] === 'u' && n > 0 && n <= max ? act(n) : sh.net.drop();
  }
  const sums = () => `${sh.name(0)} ${R.total(s, 0)} : ${R.total(s, 1)} ${sh.name(1)}`;
  const verdict = () => { const [a, b] = s.mix, i = key(a, b); return i === undefined ? tr('똑같이 섞었습니다. 비겼습니다.', 'The same mix. A tie.') : tr(`${sh.wins(a[i] > b[i] ? 0 : 1)}. ${gName(i)} ${Math.max(a[i], b[i])} 대 ${Math.min(a[i], b[i])}.`, `${sh.wins(a[i] > b[i] ? 0 : 1)}. ${gName(i)} ${Math.max(a[i], b[i])} to ${Math.min(a[i], b[i])}.`); };
  function refresh() {
    const p = s.turn, q = 1 - p, r = s.log.at(-1), title = tr(`${s.rounds + 1}라운드`, `Round ${s.rounds + 1}`); sh.confirm(null); if (!live) return;
    if (hold) {
      const v = hold.win, i = hold.at, [a, b] = hold.mix, why = hold.fold ? tr(`${sh.name(1 - v)} 접음. 술은 공개하지 않습니다.`, `${sh.name(1 - v)} folded. The mixes stay secret.`) : v === 2 ? tr(`똑같이 섞었습니다. 판돈 ${hold.pot}잔은 다음 라운드로 넘어갑니다.`, `The same mix. The pot of ${hold.pot} carries over.`) : tr(`${gName(i)} 수: ${sh.name(0)} ${a[i]}, ${sh.name(1)} ${b[i]}.${i ? ` ${gName(0)}${i > 1 ? `과 ${gName(1)}` : ''} 수는 같았습니다.` : ''}`, `${gName(i)}: ${sh.name(0)} ${a[i]}, ${sh.name(1)} ${b[i]}.${i ? ` Same ${gName(0)}${i > 1 ? ` and ${gName(1)}` : ''}.` : ''}`);
      sh.status(v === 2 ? tr('무승부', 'Draw') : sh.wins(v), v === 2 ? 'x' : v, why, hold.fold ? '' : tr('무게가 아니라 최고급, 중급, 싸구려 순서로 수를 견줍니다.', 'Weight does not count. Compare Top shelf, then House, then Well.'));
      return hold.ready ? sh.confirm(s.winner < 0 ? tr('다음 라운드', 'Next round') : tr('최종 결과', 'Final result'), () => { hold = null; wait = s.winner < 0 ? 0 : 50; sh.sfx('deal'); refresh(); }) : undefined;
    }
    if (s.winner >= 0) return sh.status(s.winner === 2 ? tr('무승부', 'Draw') : sh.wins(s.winner), s.winner === 2 ? 'x' : s.winner, tr(`남은 술까지 더해 ${sums()}.`, `With leftover booze: ${sums()}.`), s.why === 'shots' ? tr('기본 샷을 걸 수 없어 끝났습니다.', 'Someone could not ante.') : tr('더 맞출 술이 없어 끝났습니다.', 'No booze left to match.'));
    const prev = r && !s.w[0] && !s.w[1] ? (r.fold ? tr(`${sh.name(1 - r.win)} 접음. `, `${sh.name(1 - r.win)} folded. `) : r.win === 2 ? tr('비겼습니다. 판돈이 넘어갑니다. ', 'A tie. The pot carries over. ') : tr(`판돈 ${r.pot}잔은 ${sh.name(r.win)}에게. `, `Pot of ${r.pot}: ${sh.name(r.win)}. `)) : '';
    const help = r && r.c[0] ? tr(`지난 공개: ${sh.name(0)} ${r.c[0].join('-')}, ${sh.name(1)} ${r.c[1].join('-')}`, `Last reveal: ${sh.name(0)} ${r.c[0].join('-')}, ${sh.name(1)} ${r.c[1].join('-')}`) : tr('최고급 수, 중급 수, 싸구려 수 순서로 견줍니다.', 'Compare Top shelf, then House, then Well.');
    if (s.phase === 'show') return sh.status(tr('공개', 'Showdown'), 'x', peek && wait > ROLL + 35 ? verdict() : tr('어느 쪽이 더 좋은 술일까요?', 'Who poured the better booze?'), '');
    if (two() && !open) { sh.status(title, p, prev + tr(`${sh.name(p)} 차례. ${sh.name(q)} 쪽은 화면을 보지 마세요.`, `${sh.turnText(p)}. ${sh.name(q)}, look away.`), help); return sh.confirm(tr('내 술 보기', 'Show my booze'), () => { open = true; sh.sfx('deal'); refresh(); }); }
    const { call, max } = R.limits(s);
    if (!two() && p) return sh.status(title, 1, prev + (s.phase === 'mix' ? (s.lead ? tr(`${sh.name(1)} 쪽이 선입니다. 술을 섞는 중입니다.`, `${sh.name(1)} leads and is mixing.`) : tr(`${sh.name(1)} 쪽이 무게를 맞추는 중입니다.`, `${sh.name(1)} is matching your weight.`)) : tr('어떻게 할지 고르는 중입니다.', 'Thinking about the bet.')), help);
    if (s.phase === 'mix') {
      const g = R.weight(pick), [a, b] = R.span(s), lead = p === s.lead, ends = lead && g && s.left[q] < g - R.GAP, ok = g && R.fits(s, p, pick);
      sh.status(title, p, ends ? tr(`상대가 못 맞춥니다. 올리면 바로 끝납니다(${sums()}).`, `They cannot match it. This ends the game (${sums()}).`) : prev + (lead ? tr(`선입니다. ${b}g까지 섞으세요.`, `You lead. Mix up to ${b}g.`) : tr(`상대는 ${s.w[q]}g. ${a}~${b}g로 맞추세요.`, `They poured ${s.w[q]}g. Answer with ${a} to ${b}g.`)), help);
      return sh.confirm(g ? tr(`${g}g 올리기`, `Put ${g}g on`) : tr('저울에 올리기', 'Put it on'), ok ? () => { if (ready()) pour(pick.slice(), R.weight(pick)); } : null);
    }
    up = Math.max(1, Math.min(up, max)); sh.status(title, p, (call ? tr(`상대가 ${call}잔을 올렸습니다. `, `They raised ${call}. `) : s.acts.length ? tr('상대가 넘겼습니다. ', 'They checked. ') : '') + tr('아래에서 고르세요.', 'Choose below.'), help);
  }
  const btn = (key) => {                                          // 걸기 단추: [글, 누를 수 있는가, 색]
    const { call, max } = R.limits(s), on = able() && s.phase === 'bet';
    return { fold: [tr('접기', 'Fold'), on && call > 0, '#49283a'], call: [call ? tr(`맞추기 ${call}`, `Call ${call}`) : tr('넘기기', 'Check'), on, '#067a45'], raise: [max ? tr(`올리기 ${up}`, `Raise ${up}`) : tr('올리기', 'Raise'), on && max > 0, '#9d1753'], ...Object.fromEntries(Object.entries(STEP).map(([k, d]) => [k, [(d > 0 ? '+' : '−') + Math.abs(d), on && max > 0 && (d > 0 ? up < max : up > 1), '#36202b']])) }[key];
  };
  const BTN = [...Object.keys(STEP).map((k, i) => [k, sz(i < 2 ? i : i + 1)]), ...['fold', 'call', 'raise'].map((k, i) => [k, bt(i)])], room = (i) => { const p = me(); return s.stock[p] ? s.stock[p][i] - pick[i] : 0; };
  const mixing = () => able() && s.phase === 'mix', canAdd = (i) => mixing() && room(i) > 0 && R.weight(pick) + R.G[i] <= R.span(s)[1];
  const num = (c, t, x, y, z, col = C.cream, al = 'center') => { c.font = `${z}px "Black Han Sans", sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y); };

  function scale(c, sx, sy) {
    c.beginPath(); c.roundRect(sx - 25, sy - 15, 50, 16, 4); c.fillStyle = '#3c2a36'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2.4; c.stroke(); c.fillStyle = C.mauve; c.beginPath(); c.roundRect(sx - 22, sy - 18.5, 44, 4, 2); c.fill(); c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#12090f'; c.beginPath(); c.roundRect(sx - 18, sy - 12.5, 36, 11, 2); c.fill();
  }
  function jar(c, x, y, mix, p, secret) {                         // 눈금 잔: 싸구려부터 쌓아 최고급이 맨 위에 온다
    const a = L.jw, h = 14 * L.u + 4; c.beginPath(); c.roundRect(x - a / 2, y - h, a, h, 3); c.fillStyle = 'rgba(255,236,247,.1)'; c.fill(); let top = y - 2;
    if (mix) for (const i of [2, 1, 0]) for (let n = 0; n < mix[i]; n++) { const z = R.G[i] * L.u; top -= z; c.fillStyle = GRADE[i].main; c.fillRect(x - a / 2 + 2, top + 0.5, a - 4, z - 0.8); c.fillStyle = GRADE[i].dark; c.globalAlpha = 0.45; c.fillRect(x + a / 2 - 7, top + 0.5, 5, z - 0.8); c.globalAlpha = 1; }
    c.strokeStyle = C.ink; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.roundRect(x - a / 2, y - h, a, h, 3); c.stroke(); c.strokeStyle = 'rgba(253,243,248,.75)'; c.lineWidth = 1.1; c.stroke(); if (secret) num(c, '?', x, y - h / 2 + 1, 22, DRINK[p].light);
    if (mix) mix.forEach((n, i) => { const hit = hold && hold.at === i; c.globalAlpha = hold && hold.at !== undefined && !hit ? 0.4 : 1; const ty = y - h + 9 + i * 17; c.beginPath(); c.arc(L.x + L.tag, ty, hit ? 9 : 7, 0, 7); c.fillStyle = GRADE[i].main; c.fill(); c.strokeStyle = hit ? C.white : C.ink; c.lineWidth = hit ? 2 : 1.6; c.stroke(); num(c, n, L.x + L.tag, ty + 0.6, hit ? 13 : 10.5, C.ink); c.globalAlpha = 1; });
  }
  return {
    ...meta, spots: [...[0, 1, 2].flatMap((i) => [{ key: 'm' + i, at: minus(i), sign: [0, 0, 0, 0] }, { key: 'p' + i, at: plus(i), sign: [0, 0, 0, 0] }]), ...BTN.map(([k, at]) => ({ key: k, at, sign: [0, 0, at[2], at[3]] }))], who: () => '', refresh,
    waits: () => ready(),
    ahead: (q = 1) => (s.phase === 'show' ? undefined : s.winner === q ? true : s.winner >= 0 ? false : sh.cfg.mode === 'ai' && q === 1 && s.w[1] ? face : R.total(s, q) > R.total(s, 1 - q) + 2),
    start() { s = R.initial(sh.cfg.first); if (net()) s = { ...s, stock: [s.stock[0], null] }; pick = [0, 0, 0]; up = 1; ticket = null; wait = 0; over = false; live = true; open = false; peek = false; told = false; hold = null; refresh(); },
    stop() { live = false; hold = null; s = R.initial(); pick = [0, 0, 0]; open = false; peek = false; sh.confirm(null); },
    tap(key) {
      if (!ready()) return;
      if (/^[mp]\d$/.test(key)) { const i = +key[1]; if (s.phase !== 'mix') return; if (key[0] === 'p' && canAdd(i)) { pick[i]++; sh.sfx('pour', R.weight(pick) / 14); } else if (key[0] === 'm' && pick[i]) { pick[i]--; sh.sfx('uncard'); } else return; return refresh(); }
      const b = btn(key); if (!b[1]) return; if (STEP[key]) { up = Math.max(1, Math.min(R.limits(s).max, up + STEP[key])); sh.sfx('tick'); return refresh(); } act(key === 'fold' ? -1 : key === 'call' ? 0 : up);
    },
    describe(key) {
      if (/^[mp]\d$/.test(key)) { const i = +key[1], add = key[0] === 'p', on = add ? canAdd(i) : mixing() && pick[i] > 0; return { on, off: !on, sign: '', label: add ? tr(`${gName(i)} 한 잔 넣기, ${room(i)}개 남음`, `Add ${gName(i)}, ${room(i)} left`) : tr(`${gName(i)} 한 잔 빼기`, `Remove ${gName(i)}`) }; }
      const show = live && s.winner < 0 && s.phase === 'bet' && able(), [t, on] = btn(key); return { on, off: !on, sign: show ? t : '', label: t };
    },
    tick() {
      if (!live || sh.table.busy()) return;
      if (hold) { if (!hold.ready) { hold.ready = true; refresh(); } return; }
      if (s.winner >= 0) { if (!over && ++wait > 70) { over = true; sh.finish(s.winner, s.rounds); } return; }
      if (s.phase === 'show') { if (net() && !s.mix[1]) return hear(); if (!wait) sh.hush(1200); if (wait < ROLL && wait % 6 === 0) sh.sfx('drum', wait / ROLL); wait++; if (wait === ROLL) { peek = true; sh.sfx('card'); refresh(); } if (wait === ROLL + 36) refresh(); if (wait > ROLL + 125) { const mix = s.mix; s = R.show(s); settle(mix); } return; }
      if (net()) { if (s.turn === 1) hear(); return; }
      if (two() || s.turn === 0) return;
      wait++; const v = view(s, 1); ticket ??= sh.ask('rack', 'think', [v, sh.cfg.level], () => think(v, sh.cfg.level)); const m = ticket(); if (m !== undefined && wait > 50) { if (s.phase === 'mix') pour(m, R.weight(m)); else act(m); }
    },
    paint(c) {
      bar(c, W, H); slab(c, L.x, L.y, L.w, L.h);
      for (const p of [0, 1]) {
        const y = L.row[p], [sx, sy] = spot(p); c.beginPath(); c.roundRect(L.x + 4, y, L.w - 8, L.rh, 5); c.fillStyle = DRINK[p].deep; c.fill(); c.strokeStyle = DRINK[p].dark; c.lineWidth = 1; c.stroke();
        scale(c, sx, sy);
      }
    },
    render(c, t) {
      const A = sh.table.anims, shown = !two() || open;
      for (const p of [0, 1]) {
        const y = L.row[p], [sx, sy] = spot(p), on = live && !hold && s.winner < 0 && (s.phase === 'show' || s.turn === p), fly = A.some((a) => a.scale === p), vw = hold ? hold.w : s.w, draft = !hold && s.phase === 'mix' && s.turn === p && !s.w[p];
        if (s.phase === 'show' && !peek && wait && beat(wait) === p) { glow(c, L.x + 4, y, L.w - 8, L.rh, sy, p, 0.75); scale(c, sx, sy); }
        if (on) { c.beginPath(); c.roundRect(L.x + 4, y, L.w - 8, L.rh, 5); c.strokeStyle = MARK.gold; c.lineWidth = 1.6; c.stroke(); }
        const own = shown && p === me() && (p === 0 || two()), g = vw[p] && !fly ? vw[p] : draft && own ? R.weight(pick) : 0; num(c, g ? g + 'g' : '--', sx, sy - 6.4, 10.5, g ? DRINK[p].light : '#6d5566');
        const mix = hold ? hold.mix[p] : draft && own ? pick : s.w[p] && (own && s.mix[p] || s.phase === 'show' && peek) ? s.mix[p] : null; if (vw[p] && !fly) shaker(c, sx, sy - 17, p, w ? 1 : 0.9, hold ? (hold.fold ? 0 : 1) : s.phase === 'show' && peek ? Math.min(1, (wait - ROLL) / 12) : 0); else if (draft && !fly) { c.globalAlpha = 0.35; shaker(c, sx, sy - 17, p, w ? 1 : 0.9, 0.6); c.globalAlpha = 1; }
        jar(c, L.x + L.jar, sy, mix, p, !!vw[p] && !mix);
        if (hold) { const z = hold.gain[p]; num(c, (z < 0 ? '−' : '+') + Math.abs(z), L.x + L.bet + 4 * L.step, sy - (w ? 34 : 30), w ? 30 : 26, z < 0 ? '#a98a9b' : DRINK[p].light); num(c, tr('샷', 'shots'), L.x + L.bet + 4 * L.step, sy - (w ? 13 : 11), 11, C.mauve); }
        const n = s.bet[p] - A.reduce((z, a) => z + (a.bets === p ? a.n : 0), 0); for (let i = Math.max(0, n) - 1; i >= 0; i--) glass(c, L.x + L.bet + (i % 8 + 0.5) * L.step, sy - 2 - (i / 8 | 0) * (w ? 13.5 : 11.5), 'shot', null, p, { k: L.k, t });
        if (w) { const x = L.x + 280; num(c, sh.name(p), x, y + 12, 11, DRINK[p].light); glass(c, x - 15, y + 46, 'shot', null, p, { k: 0.62, t }); num(c, s.chips[p], x + 12, y + 37, 20); num(c, tr(`술 ${s.left[p]}g`, `${s.left[p]}g left`), x, y + 61, 11.5, C.mauve); num(c, tr(`합 ${R.total({ ...s, carry: 0 }, p)}`, `Total ${R.total({ ...s, carry: 0 }, p)}`), x, y + 76, 10, '#a98a9b'); }
        else { glass(c, L.x + 14, y + 21, 'shot', null, p, { k: 0.4, t }); num(c, s.chips[p], L.x + 23, y + 15, 14, C.cream, 'left'); num(c, tr(`술 ${s.left[p]}g`, `${s.left[p]}g left`), L.x + 52, y + 15, 11, C.mauve, 'left'); num(c, sh.name(p), L.x + L.w - 10, y + 15, 11, DRINK[p].light, 'right'); }
      }
      const pot = s.bet[0] + s.bet[1] + s.carry; if (pot) { const x = L.x + L.bet + 4 * L.step, y = (L.row[0] + L.row[1] + L.rh) / 2, text = s.carry && !s.bet[0] ? tr(`이월 판돈 ${pot}`, `Carried pot ${pot}`) : tr(`판돈 ${pot}`, `Pot ${pot}`) + (s.carry ? tr(` (이월 ${s.carry})`, ` (${s.carry} carried)`) : ''); c.font = '12px "Black Han Sans", sans-serif'; const a = c.measureText(text).width + 14, l = Math.min(x - a / 2, L.x + L.w - a - 6); c.beginPath(); c.roundRect(l, y - 8, a, 16, 8); c.fillStyle = C.cream; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke(); num(c, text, l + a / 2, y + 0.8, 12, C.ink); }
      // 아래 판: 섞을 때는 술 세 가지, 걸 때는 단추
      if (live && s.winner < 0 && s.phase === 'bet' && able()) {
        BTN.forEach(([k, [x, y, a, b]]) => { const [, on, col] = btn(k); c.globalAlpha = on ? 1 : 0.4; c.beginPath(); c.roundRect(x, y, a, b, 5); c.fillStyle = col; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = on && sh.hover === k ? MARK.gold : k === 'call' ? C.green : k === 'raise' ? C.hot : C.lilac; c.lineWidth = 1.2; c.stroke(); c.globalAlpha = 1; });
        const [x, y, a, b] = sz(2), { max } = R.limits(s); c.beginPath(); c.roundRect(x, y, a, b, 5); c.fillStyle = '#12090f'; c.fill(); c.strokeStyle = MARK.gold; c.lineWidth = 1.3; c.stroke(); num(c, max ? up : 0, x + a / 2, y + b / 2 + 1, 18); if (!w) num(c, tr(`얼마나 올릴까요? 최대 ${max}`, `How much? Max ${max}`), W / 2, L.py + 6, 10.5, C.mauve);
        return;
      }
      for (let i = 0; i < 3; i++) {
        const [x, y, a, b] = tileAt(i), p = me(), st = s.stock[p] && shown ? room(i) : null, act = mixing(); c.globalAlpha = act ? 1 : 0.5; well(c, x, y, a, b, C.plum, GRADE[i].dark); num(c, `${gName(i)} ${R.G[i]}g`, x + a / 2, y + 9, w ? 10.5 : tr(9.4, 8.6), GRADE[i].main);
        liquor(c, w ? x + a / 2 - 15 : x + 17, y + 56, i, w ? 0.92 : 0.95); num(c, st === null ? '?' : '×' + st, w ? x + a / 2 + 13 : x + 43, y + (w ? 37 : 38), w ? 13 : 14);
        for (const [r, sign, ok] of [[minus(i), '−', mixing() && pick[i] > 0], [plus(i), '+', canAdd(i)]]) { c.globalAlpha = ok ? 1 : 0.3; c.beginPath(); c.roundRect(...r, 5); c.fillStyle = ok ? GRADE[i].dark : '#36202b'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke(); c.strokeStyle = ok ? GRADE[i].main : C.lilac; c.lineWidth = 1.1; c.stroke(); num(c, sign, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1, 18, C.white); }
        c.globalAlpha = 1;
      }
    },
    ui(c) { if (hold) { if (hold.win < 2 && !sh.table.busy()) corners(c, L.x + 4, L.row[hold.win], L.w - 8, L.rh, DRINK[hold.win].light, 16); } else if (s.phase === 'show' && peek && live) { const d = R.compare(s.mix[0], s.mix[1]); if (d && wait > ROLL + 35) { const p = d > 0 ? 0 : 1; corners(c, L.x + 4, L.row[p], L.w - 8, L.rh, DRINK[p].light, 16); } } },
    debug: { get s() { return s; }, set s(v) { s = v; hold = null; over = false; ticket = null; wait = 0; peek = false; refresh(); }, R, get live() { return live; }, get open() { return open; }, get pick() { return pick; }, get face() { return face; }, get judging() { return s.phase === 'show' || hold ? 1 : undefined; } },
  };
}
