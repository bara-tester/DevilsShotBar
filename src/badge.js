// 뱃지: 컴퓨터를 이기면 난이도마다 하나. 게임마다 동, 은, 금. 병뚜껑 모양이다
// 저장: 게스트는 이 브라우저에만, 로그인하면 계정 기록(backend.js)에도 남는다. 계정마다 따로 두어 서로 섞이지 않는다
import { C, DRINK } from './table.js';
import { TAU, pawn, glass, stamp, cup, shaker, liquor, track } from './draw.js';
import { tr } from './lang.js';
/** 금 뱃지만 있는 게임. 컴퓨터와는 어려움으로만 둔다 */
export const GOLD = ['road', 'insh'], HARD = [...GOLD, 'wall'], TALE = 343;   // TALE: 스토리 진행 값의 범위(story.js의 readTale)
export const LEVELS = ['easy', 'normal', 'hard'], POINTS = { easy: 100, normal: 200, hard: 500 };
const METAL = { easy: { main: '#c9763c', light: '#f3b07c', dark: '#6b3113', face: '#8f4a20' }, normal: { main: '#b9c3d6', light: '#ffffff', dark: '#5b6478', face: '#7c879d' }, hard: { main: '#ffc933', light: '#fff3b0', dark: '#8a5200', face: '#d08a0c' } };
export const grade = (l) => ({ easy: tr('동', 'Bronze'), normal: tr('은', 'Silver'), hard: tr('금', 'Gold') })[l];
const ICON = {                                                    // 40×40 안, (0, 0)이 가운데
  twelve(c) { glass(c, -6.5, 12, 'king', 'blue', 0, { k: 0.56 }); glass(c, 7, 12, 'shot', 'tiger', 1, { k: 0.62 }); },
  card(c) { for (const [a, r, x] of [['giraffe', 0.26, 5], ['mouse', -0.16, -4]]) { c.save(); c.translate(x, 0); c.rotate(r); c.beginPath(); c.roundRect(-8.5, -12, 17, 24, 2.5); c.fillStyle = C.white; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.8; c.stroke(); stamp(c, a, 0, 0, 15.5); c.restore(); } },
  duel(c) { [['#17101a', C.white, '9', -1], [C.white, C.ink, '1', 1]].forEach(([bg, fg, d, u], p) => { c.save(); c.translate(u * 6, u * 2); c.rotate(u * 0.12); c.beginPath(); c.roundRect(-6.8, -10, 13.6, 20, 2.5); c.fillStyle = bg; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = DRINK[p].main; c.lineWidth = 1.2; c.stroke(); c.fillStyle = fg; c.font = '14px "Black Han Sans"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d, 0, 0.8); c.restore(); }); },
  fade(c) { [[-9, 0], [9, 2], [0, 3]].forEach(([x, s], i) => glass(c, x, i === 2 ? 13 : 8, 'tone' + s, null, i % 2, { k: 0.54 })); },
  cover(c) { cup(c, -8, 8, 0, 1, { k: 0.85 }); cup(c, 5, 12, 2, 0, { k: 0.6 }); },
  rack(c) { liquor(c, 7, 11, 0, 0.62); shaker(c, -6, 12, 1, 0.5); },
  rail(c) { [[-13, -12, 3], [0, -12, 6], [-13, 1, 9], [0, 1, 12]].forEach(([x, y, v]) => track(c, x, y, 13, v)); glass(c, 0, 10, 'king', 'crown', 2, { k: 0.46 }); },
  wall(c) { c.strokeStyle = C.ink; for (const [x, y, w, h, p] of [[-2.5, -15, 5, 15, 0], [-2.5, 0, 5, 15, 1], [-16, -2.500, 13.500, 5, 1]]) { c.beginPath(); c.roundRect(x, y, w, h, 1.500); c.fillStyle = DRINK[p].main; c.fill(); c.lineWidth = 1.800; c.stroke(); } glass(c, 10, 11, 'shot', 'imp', 0, { k: 0.56 }); glass(c, -9, -4, 'rocks', 'imp', 1, { k: 0.42 }); },
  insh(c) { for (const [x, y, p] of [[-11, 8, 0], [0, 2, 0], [11, -4, 0], [-9, -8, 1]]) { c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 5.6 + Math.cos(a * 10) * 0.6; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fillStyle = DRINK[p].main; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.6; c.stroke(); } glass(c, 8, 15, 'shot', null, 0, { k: 0.46 }); },
  road(c) { pawn(c, -7, 15, 0, 29); pawn(c, 8, 15, 1, 29); },
};
/** 뱃지 하나를 (x, y) 가운데, 지름 size로. on이 아니면 아직 못 받은 자리 */
export function drawBadge(c, x, y, size, game, level, on = true) {
  const m = METAL[level], cap = (r, d) => { c.beginPath(); for (let i = 0; i <= 126; i++) { const a = i / 126 * TAU, q = r + Math.cos(a * 21) * d; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); };
  c.save(); c.translate(x, y); c.scale(size / 54, size / 54); c.lineJoin = 'round';
  if (!on) { cap(24, 1.5); c.fillStyle = 'rgba(15,9,12,.55)'; c.fill(); c.strokeStyle = '#6d4c5f'; c.lineWidth = 1.6; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]); c.fillStyle = '#8d6a7e'; c.font = '22px "Black Han Sans"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1); c.restore(); return; }
  cap(24, 1.5); c.fillStyle = m.main; c.fill(); c.save(); c.clip(); c.fillStyle = m.dark; c.globalAlpha = 0.55; c.beginPath(); c.rect(-30, -30, 60, 60); c.arc(-3, -3.5, 25, 0, TAU, true); c.fill(); c.restore(); cap(24, 1.5); c.strokeStyle = C.ink; c.lineWidth = 2.6; c.stroke();
  c.beginPath(); c.arc(0, 0, 19, 0, TAU); c.fillStyle = m.face; c.fill(); c.strokeStyle = m.dark; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(0, 0, 19, 0.2, 1.4); c.strokeStyle = m.light; c.lineWidth = 1.5; c.stroke();
  c.save(); c.scale(0.98, 0.98); ICON[game](c); c.restore();
  c.beginPath(); c.arc(0, 0, 21.6, Math.PI * 1.05, Math.PI * 1.45); c.strokeStyle = m.light; c.lineCap = 'round'; c.lineWidth = 2.2; c.stroke(); c.restore();
}
/** 뱃지 그림 한 장(DOM). 화면 배율과 관계없이 또렷하게 넉넉히 그린다 */
function badge(game, level, on, px = 216) {
  const e = document.createElement('canvas'); e.width = e.height = px; e.className = 'badge'; e.setAttribute('role', 'img'); const c = e.getContext('2d'); drawBadge(c, px / 2, px / 2, px * 0.944, game.id, level, on);
  e.setAttribute('aria-label', `${game.title}, ${grade(level)}${on ? '' : tr(' (아직 없음)', ' (not yet)')}`); return e;
}

export function createBadges({ pref, games, shelf, box, note, prize, more = () => [] }) {
  let got = {}, extra = [], who = '', saved = null, tale = 0; const ids = games.map((g) => g.id), levels = (g) => (HARD.includes(g) ? ['hard'] : LEVELS), has = (g, l) => !!got[g]?.[l] && levels(g).includes(l), slot = (k = 'badges') => k + (who && ':' + who);
  const add = (v) => { for (const g of ids) for (const l of LEVELS) if (v?.[g]?.[l]) (got[g] ||= {})[l] = 1; };
  /** 다른 창에서 받은 것을 잃지 않게 저장된 것과 합친다 */
  function load() { try { add(JSON.parse(pref.get(slot(), '{}'))); } catch { /* 깨진 기록은 버린다 */ } if (pref.get(slot('taleCut'), '')) tale = Math.min(TALE - 1, +pref.get(slot('tale'), 0) | 0); else tale = Math.max(tale, Math.min(TALE - 1, +pref.get(slot('tale'), 0) | 0)); }
  const best = (g) => LEVELS.findLast((l) => has(g, l)), list = () => ids.flatMap((g) => levels(g).filter((l) => has(g, l)).map((l) => g + ':' + l));
  const api = {
    /** 계정을 바꾼다. id가 없으면 게스트 */
    use(id) { who = id || ''; got = {}; extra = []; saved = null; tale = 0; load(); },
    /** 계정 기록을 합친다. r이 null이면 아직 기록이 없는 계정 */
    link(r) { saved = (r?.badges || []).filter((b) => typeof b === 'string'); extra = saved.filter((b) => !ids.includes(b.split(':')[0])); load(); for (const b of saved) { const [g, l] = b.split(':'); if (ids.includes(g) && LEVELS.includes(l)) (got[g] ||= {})[l] = 1; } const t = Math.min(TALE - 1, r?.tale | 0); if (!pref.get(slot('taleCut'), '')) tale = Math.max(tale, t); else if (t === tale) pref.set(slot('taleCut'), ''); },
    /** 계정에 저장할 값. 이 버전이 모르는 뱃지도 지우지 않고 그대로 돌려준다 */
    record() { return { score: api.points(), badges: [...list(), ...extra], tale }; },
    /** 스토리 진행(story.js의 readTale). 커지기만 한다 */
    get tale() { load(); return tale; }, set tale(v) { load(); if (v > tale) { tale = v; pref.set(slot('tale'), String(v)); } },
    /** 게임 하나의 최고 등급(0 없음, 1 동, 2 은, 3 금). 스토리 장부의 도장 색이다 */
    top(g) { load(); return LEVELS.indexOf(best(g)) + 1; },
    /** 스토리 진행만 지운다. 계정에 남은 옛 진행은 지운 값이 저장될 때까지 읽지 않는다(taleCut) */
    resetTale() { tale = 0; pref.set(slot('tale'), '0'); pref.set(slot('taleCut'), '1'); },
    /** 랭킹 점수: 게임마다 가장 높은 난이도의 점수만 더한다 */
    points() { load(); return ids.reduce((s, g) => s + (POINTS[best(g)] || 0), 0); }, max: ids.length * POINTS.hard,
    /** 랭킹 한 줄에 붙일 뱃지: 그 사람의 기록에서 게임마다 가장 높은 등급 하나 */
    medals(l) { return games.flatMap((g) => { const b = (HARD.includes(g.id) ? ['hard'] : LEVELS).findLast((v) => l?.includes(g.id + ':' + v)); return b ? [badge(g, b, true, 96)] : []; }); },
    /** 첫 화면 왼쪽 아래: 게임마다 가장 높은 등급 하나 */
    shelf() { load(); shelf.replaceChildren(...games.filter((g) => best(g.id)).map((g) => badge(g, best(g.id), true)), ...more()); },
    fill() {
      load(); const n = ids.reduce((s, g) => s + levels(g).filter((l) => has(g, l)).length, 0), all = ids.reduce((s, g) => s + levels(g).length, 0); note.textContent = tr(`${n} / ${all}개를 모았습니다. 에타노르를 이기면 난이도에 따라 받습니다.`, `${n} of ${all} collected. Beat Eth'anor to earn one for each difficulty.`) + (!who ? tr(' 게스트 뱃지는 이 브라우저에만 남습니다.', ' Guest badges stay in this browser only.') : saved && list().every((b) => saved.includes(b)) ? tr(' 계정에 저장됩니다.', ' Saved to your account.') : tr(' 아직 계정에 저장되지 않았습니다.', ' Not saved to your account yet.'));
      const name = (l) => ({ easy: tr('쉬움', 'Easy'), normal: tr('보통', 'Normal'), hard: tr('어려움', 'Hard') })[l];
      box.replaceChildren(...games.map((g) => { const r = document.createElement('section'), h = document.createElement('h3'); h.textContent = g.title; r.append(h, ...levels(g.id).map((l, _, only) => { const f = document.createElement('figure'), t = document.createElement('figcaption'); t.textContent = name(l); if (!has(g.id, l)) f.className = 'none'; if (only.length < 2) f.style.gridColumn = 2; f.append(badge(g, l, has(g.id, l)), t); return f; })); return r; }));
    },
    /** 컴퓨터를 이겼다. 처음 받는 뱃지면 결과 창에 보이고 true */
    win(g, l) { load(); if (!levels(g.id).includes(l) || has(g.id, l)) return false; (got[g.id] ||= {})[l] = 1; pref.set(slot(), JSON.stringify(got)); const p = document.createElement('p'); p.textContent = tr(`${grade(l)} 뱃지를 받았습니다!`, `You earned a ${grade(l)} badge!`); prize.replaceChildren(badge(g, l, true), p); prize.hidden = false; return true; },
    none() { prize.hidden = true; prize.replaceChildren(); },
  };
  return api;
}
